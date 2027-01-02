// ============================================================================
// FACTURAS COMPRA · Comparación PDF ↔ Excel, revisión y resultados
// Nada se escribe en los Excel originales: la herramienta propone los cambios,
// el usuario aprueba uno por uno y al final descarga lo aprobado.
// ============================================================================

const estado = {
  pdfs: [],          // {nombre, bytes}
  fc: null,          // {nombreArchivo, hoja, filas:[...]} FACT COMPRA
  pr: null,          // {nombreArchivo, hoja, filas:[...]} FACTURAS PR PAGOS
  docs: [],          // documentos leídos de los PDF
  hallazgos: [],
  anio: null
};
const REGISTRO_KEY = 'facturasCompra.registro.v1';

// ---------------------------------------------------------------- utilidades
const $ = id => document.getElementById(id);
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function dinero(v) {
  const n = Number(v);
  if (v === '' || v === null || v === undefined || !isFinite(n)) return esc(v ?? '');
  return n.toLocaleString('es-CO', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 5 });
}
function fechaTxt(f) { if (!f) return ''; const [y, m, d] = f.split('-'); return `${d}/${m}/${y}`; }
function aIso(v) {
  if (v instanceof Date && !isNaN(v)) return `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, '0')}-${String(v.getDate()).padStart(2, '0')}`;
  if (typeof v === 'number' && v > 20000 && v < 80000) { const d = XLSX.SSF.parse_date_code(v); return `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`; }
  const f = fechasDeTexto(String(v || ''));
  return f.length ? f[0].f : null;
}
function num(v) { const n = typeof v === 'number' ? v : leerImporte(String(v ?? '')); return n === null || !isFinite(n) ? null : n; }
function nombreCarpeta(s) { return String(s || 'SIN EMPRESA').replace(/[<>:"/\\|?*]/g, '').trim().replace(/\.+$/, '').replace(/\s+/g, '_'); }
function nombreArchivo(s) { return String(s).replace(/[<>:"/\\|?*]/g, '-').trim(); }
function avisar(msg) { $('progresoTexto').textContent = msg; }
function mismoProveedor(a, b) {
  const pa = proveedorPorNombre(a), pb = proveedorPorNombre(b);
  if (pa && pb) return pa.clave === pb.clave;
  return String(a || '').trim().toUpperCase() === String(b || '').trim().toUpperCase();
}

// ---------------------------------------------------------------- carga de archivos
async function agregarPdfs(files) {
  for (const f of files) {
    const nombre = f.webkitRelativePath || f.name;
    if (/\.zip$/i.test(f.name)) {
      const zip = await JSZip.loadAsync(await f.arrayBuffer());
      const entradas = Object.values(zip.files).filter(e => !e.dir && /\.pdf$/i.test(e.name));
      for (const e of entradas) estado.pdfs.push({ nombre: e.name, bytes: new Uint8Array(await e.async('arraybuffer')) });
    } else if (/\.pdf$/i.test(f.name)) {
      estado.pdfs.push({ nombre, bytes: new Uint8Array(await f.arrayBuffer()) });
    }
  }
  $('pdfsInfo').textContent = estado.pdfs.length ? `${estado.pdfs.length} PDF cargados` : 'Ningún PDF cargado';
  revisarListo();
}

function buscarEncabezado(aoa, requeridos) {
  for (let r = 0; r < Math.min(aoa.length, 30); r++) {
    const fila = (aoa[r] || []).map(x => String(x ?? '').trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
    if (requeridos.every(q => fila.some(c => c === q || c.startsWith(q)))) return { r, fila };
  }
  return null;
}

async function leerExcel(file, tipo) {
  const wb = XLSX.read(new Uint8Array(await file.arrayBuffer()), { type: 'array', cellDates: true });
  const req = tipo === 'fc' ? ['FACTURA', 'FECHA FACTURA', 'CLIENTE', 'VALOR TOTAL'] : ['FACTURA', 'FECHA VENCIMIENTO', 'PROVEEDOR', 'VALOR TOTAL'];
  let mejor = null;
  for (const hoja of wb.SheetNames) {
    const aoa = XLSX.utils.sheet_to_json(wb.Sheets[hoja], { header: 1, raw: true, defval: null, blankrows: true });
    const enc = buscarEncabezado(aoa, req);
    if (!enc) continue;
    const n = aoa.length - enc.r;
    if (!mejor || n > mejor.n) mejor = { hoja, aoa, enc, n };
  }
  if (!mejor) throw new Error(`No encontré la tabla en ${file.name}. Debe tener las columnas ${req.join(', ')}.`);
  const { aoa, enc } = mejor;
  const col = q => enc.fila.findIndex(c => c === q || c.startsWith(q));
  const filas = [];
  if (tipo === 'fc') {
    const iNit = col('NITCLIENTE');
    const c = { fac: col('FACTURA'), fecha: col('FECHA FACTURA'), cli: col('CLIENTE'), conc: iNit >= 0 ? iNit + 1 : col('CLIENTE') + 2, pto: col('PTO ENTREGA'), cant: col('CANTIDAD'), vu: col('VALOR UNITARIO'), vt: col('VALOR TOTAL'), trm: col('TRM FACTURA'), obs: col('OBSERVACIONES'), contrato: col('CONTRATO'), nota: col('NOTA') };
    for (let r = enc.r + 1; r < aoa.length; r++) {
      const x = aoa[r] || [];
      const fac = String(x[c.fac] ?? '').trim();
      if (!fac) continue;
      filas.push({ fila: r + 1, fac, fecha: aIso(x[c.fecha]), cli: String(x[c.cli] ?? '').trim(), conc: x[c.conc] ?? '', pto: x[c.pto] ?? '', cant: x[c.cant], vu: x[c.vu], vt: x[c.vt], trm: x[c.trm], obs: x[c.obs] ?? '', contrato: x[c.contrato] ?? '', nota: x[c.nota] ?? '', clave: claveFactura(fac) });
    }
  } else {
    const c = { fac: col('FACTURA'), fecha: col('FECHA FACTURACION'), venc: col('FECHA VENCIMIENTO'), prov: col('PROVEEDOR'), obs: col('OBSERVACION'), vt: col('VALOR TOTAL'), contrato: col('CONTRATO') };
    for (let r = enc.r + 1; r < aoa.length; r++) {
      const x = aoa[r] || [];
      const fac = String(x[c.fac] ?? '').trim();
      if (!fac) continue;
      filas.push({ fila: r + 1, fac, fecha: aIso(x[c.fecha]), venc: aIso(x[c.venc]), prov: String(x[c.prov] ?? '').trim(), obs: x[c.obs] ?? '', vt: x[c.vt], contrato: x[c.contrato] ?? '', clave: claveFactura(fac) });
    }
  }
  return { nombreArchivo: file.name, hoja: mejor.hoja, filas };
}

async function cargarExcel(file, tipo) {
  try {
    const datos = await leerExcel(file, tipo);
    estado[tipo] = datos;
    $(tipo + 'Info').textContent = `${file.name} · hoja «${datos.hoja}» · ${datos.filas.length} filas con factura`;
    $(tipo + 'Info').className = 'text-xs text-emerald-700 mt-2';
  } catch (e) {
    estado[tipo] = null;
    $(tipo + 'Info').textContent = e.message;
    $(tipo + 'Info').className = 'text-xs text-red-700 mt-2';
  }
  revisarListo();
}

function revisarListo() {
  $('btnAnalizar').disabled = !(estado.pdfs.length && estado.fc);
}

// ---------------------------------------------------------------- índices del Excel
function indexar() {
  const fc = new Map();
  estado.fc.filas.forEach(r => { if (!fc.has(r.clave)) fc.set(r.clave, []); fc.get(r.clave).push(r); });
  const pr = new Map();
  (estado.pr ? estado.pr.filas : []).forEach(r => { if (!pr.has(r.clave)) pr.set(r.clave, []); pr.get(r.clave).push(r); });
  return { fc, pr };
}
function totalFilas(filas) { return filas.reduce((s, r) => s + (num(r.vt) || 0), 0); }

// Dígitos parecidos: mismo largo y a lo sumo un dígito distinto (error típico del OCR: 17051 por 17951)
function digitosParecidos(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++;
  return d <= 1;
}
function proveedoresIguales(a, b) {
  return a === b || (['MKMS', 'OPERADORA'].includes(a) && ['MKMS', 'OPERADORA'].includes(b));
}
// Si el número de la página no está en el Excel (o no se leyó), se busca la factura del Excel del mismo
// proveedor cuyo número aparezca en la página, o cuyo total y fecha coincidan con la página.
function resolverPagina(p, idx, facturasAnio) {
  if (!p.proveedor) return;
  if (p.numero && idx.fc.has(claveFactura(p.numero))) return;
  const digitosLeidos = p.numero ? (p.numero.match(/\d+/g) || []).pop() : null;
  let mejor = null;
  facturasAnio.forEach(f => {
    const prov = proveedorPorNombre(f.r0.cli);
    if (!prov || !proveedoresIguales(prov.clave, p.proveedor.clave)) return;
    const digitos = (f.r0.fac.match(/\d+/g) || []).pop();
    if (!digitos || digitos.length < 3) return;
    const enTexto = new RegExp('(?<!\\d)' + digitos + '(?!\\d)').test(p.compacto);
    const parecido = digitosParecidos(digitosLeidos, digitos);
    const valor = valorEnPagina(f.tot, p.importes);
    const fecha = p.fechaFactura && f.r0.fecha === p.fechaFactura;
    let ok;
    if (p.numero) ok = (enTexto || parecido) && valor;              // número leído mal: debe parecerse y cuadrar el valor
    else ok = (enTexto && (valor || fecha)) || (valor && fecha);     // sin número: número en el texto o valor + fecha
    if (!ok) return;
    const puntos = (enTexto ? 3 : 0) + (parecido ? 1 : 0) + (valor ? 2 : 0) + (fecha ? 1 : 0);
    if (!mejor || puntos > mejor.puntos) mejor = { puntos, fac: f.r0.fac };
  });
  if (mejor) {
    p.numero = mejor.fac;
    p.tipo = /^NC/i.test(mejor.fac) ? 'nota credito' : 'factura';
  }
}
// Filas del número que correspondan al año de la factura (el mismo número puede repetirse en otro año)
function filasDelAnio(filas, anioRef, campo) {
  const delAnio = filas.filter(r => (campo(r) || '').startsWith(anioRef));
  return delAnio.length ? delAnio : filas;
}

// ---------------------------------------------------------------- hallazgos
let contador = 0;
function nuevoHallazgo(h) { h.id = ++contador; h.estado = 'pendiente'; estado.hallazgos.push(h); return h; }

function filaFcNueva(doc, prov, historial) {
  // Concepto y contrato: el registro más reciente de la empresa cuyo concepto aparece en el PDF; si no hay, el último
  const deLaEmpresa = historial.filter(r => mismoProveedor(r.cli, prov.nombre));
  const textoDoc = doc.paginas.map(p => p.compacto || '').join('');
  const ult = [...deLaEmpresa].reverse().find(r => { const c = compacto([String(r.conc || '')]); return c.length >= 6 && textoDoc.includes(c); }) || deLaEmpresa.slice(-1)[0];
  const total = totalPropuesto(doc);
  const base = {
    FACTURA: doc.numero, 'FECHA FACTURA': doc.fechaFactura || '', CLIENTE: prov.nombre.trim(), CONCEPTO: ult ? ult.conc : prov.concepto,
    'PTO ENTREGA': 'NA', CANTIDAD: 1, 'VALOR UNITARIO': total, 'VALOR TOTAL': total, 'TRM FACTURA': 'NA', OBSERVACIONES: 'NA', CONTRATO: ult ? (ult.contrato || 'NA') : 'NA', NOTA: 'NA'
  };
  if (doc.tipo === 'nota credito') { base['VALOR UNITARIO'] = -Math.abs(total || 0); base['VALOR TOTAL'] = -Math.abs(total || 0); }
  if (prov.clave === 'SERVITRANS' && doc.renglones.length > 1) {
    return doc.renglones.map(v => ({ ...base, CONCEPTO: 'TRANSPORTE TERRESTRE', 'VALOR UNITARIO': v, 'VALOR TOTAL': v, CONTRATO: 'NA' }));
  }
  return [base];
}
function totalPropuesto(doc) {
  // 1. La cifra de la página que coincide con el valor en letras (las letras no traen bien los centavos)
  if (doc.letras) {
    const c = doc.importes.filter(v => Math.abs(Math.floor(v) - doc.letras) <= 1);
    if (c.length) return c[0];
  }
  if (doc.renglones.length) {
    const s = Math.round(doc.renglones.reduce((a, b) => a + b, 0) * 100) / 100;
    if (valorEnPagina(s, doc.totales.length ? doc.totales : doc.importes)) return s;
  }
  return doc.totales[0] ?? (doc.importes.length ? Math.max(...doc.importes) : 0);
}
function detalleLeido(doc) {
  const t = totalPropuesto(doc);
  const partes = [`Fecha ${fechaTxt(doc.fechaFactura) || '¿?'}`, `vence ${fechaTxt(doc.fechaVence) || '¿?'}`];
  if (doc.subtotal != null && Math.abs(doc.subtotal - t) > 1) partes.push(`subtotal ${dinero(doc.subtotal)}`);
  if (doc.iva != null && doc.iva < t) partes.push(`IVA ${dinero(doc.iva)}`);
  partes.push(`total ${dinero(t)}${doc.letras && Math.abs(Math.floor(t) - doc.letras) <= 1 ? ' (coincide con el valor en letras)' : doc.letras ? ` (el valor en letras dice ${dinero(doc.letras)})` : ''}`);
  if (doc.renglones.length > 1) partes.push(`${doc.renglones.length} renglones`);
  return partes.join(' · ') + '.';
}
function filaPrNueva(doc, prov, filasFc, historialPr) {
  const ult = historialPr.filter(r => mismoProveedor(r.prov, prov.nombre)).slice(-1)[0];
  const total = filasFc && filasFc.length ? totalFilas(filasFc) : (doc.tipo === 'nota credito' ? -Math.abs(totalPropuesto(doc)) : totalPropuesto(doc));
  return [{
    FACTURA: filasFc && filasFc.length ? filasFc[0].fac : doc.numero,
    'FECHA FACTURACIÓN': (filasFc && filasFc[0] && filasFc[0].fecha) || doc.fechaFactura || '',
    'FECHA VENCIMIENTO': doc.fechaVence || (doc.tipo === 'nota credito' ? (doc.fechaFactura || '') : ''),
    PROVEEDOR: prov.nombre.trim(),
    OBSERVACION: filasFc && filasFc[0] ? filasFc[0].conc : (doc.tipo === 'cuenta de cobro' ? 'CUENTA DE COBRO' : prov.concepto),
    'VALOR TOTAL': total,
    CONTRATO: filasFc && filasFc[0] && filasFc[0].contrato ? filasFc[0].contrato : (ult ? ult.contrato : 'NA')
  }];
}

function analizarTodo() {
  estado.hallazgos = []; contador = 0;
  const idx = indexar();
  const anio = estado.anio;
  const filasAnio = estado.fc.filas.filter(r => r.fecha && r.fecha.startsWith(String(anio)));
  const prAnio = estado.pr ? estado.pr.filas.filter(r => (r.fecha || r.venc || '').startsWith(String(anio))) : [];
  const mesesConPdf = new Set();

  // 0. Número de cada página: el leído, o el del Excel si el OCR lo leyó mal o no lo leyó
  const facturasAnio = [];
  const gruposAnio = new Map();
  filasAnio.forEach(r => { if (!gruposAnio.has(r.clave)) gruposAnio.set(r.clave, []); gruposAnio.get(r.clave).push(r); });
  gruposAnio.forEach(f => facturasAnio.push({ r0: f[0], tot: Math.round(totalFilas(f) * 100) / 100 }));
  estado.paginas.forEach(p => {
    if (p.error) return;
    p.numero = p.numeroLeido; p.tipo = p.tipoLeido;
    if (p.tipo !== 'certificacion') resolverPagina(p, idx, facturasAnio);
  });
  estado.docs = agruparDocumentos(estado.paginas);

  // 1. Cada documento del PDF contra los Excel
  const vistos = new Map();
  // Si una factura viene dos veces (escaneada y digital), manda la digital: sus cifras son exactas
  [...estado.docs].sort((a, b) => (a.ocr ? 1 : 0) - (b.ocr ? 1 : 0)).forEach(doc => {
    if (doc.tipo === 'bloqueado') {
      nuevoHallazgo({ tipo: 'PDF con clave', proveedor: '', factura: doc.archivo, titulo: `No se pudo abrir ${doc.archivo}`, detalle: 'El PDF tiene contraseña o está dañado. Ábrelo aparte y revisa la factura a mano.', doc, sinCambio: true });
      return;
    }
    if (doc.tipo === 'certificacion' || doc.tipo === 'desconocido') return;
    if (!doc.numero || !doc.proveedor) return;
    const clave = claveFactura(doc.numero);
    if (vistos.has(clave)) { doc.copiaDe = vistos.get(clave); return; }
    vistos.set(clave, doc);
    const esCC = /^CC-/.test(doc.numero);
    if (esCC) doc.tipo = 'cuenta de cobro';
    const prov = doc.proveedor;
    const anioRef = (doc.fechaFactura || String(anio)).slice(0, 4);
    const filasFc = filasDelAnio(idx.fc.get(clave) || [], anioRef, r => r.fecha);
    const filasPr = filasDelAnio(idx.pr.get(clave) || [], anioRef, r => r.fecha || r.venc);
    const f = (filasFc[0] && filasFc[0].fecha) || doc.fechaFactura;
    if (f && f.startsWith(String(anio))) mesesConPdf.add(f.slice(0, 7));
    doc.filasFc = filasFc;
    doc.filasPr = filasPr;
    const reemplazada = filasFc.some(r => /REEMPLAZAD|ANULAD/i.test(String(r.obs) + ' ' + String(r.nota)));

    if (!esCC && !filasFc.length) {
      nuevoHallazgo({
        tipo: 'Falta en FACT COMPRA', proveedor: prov.nombre, factura: doc.numero, doc,
        titulo: `${doc.numero} (${prov.nombre.trim()}) no está en FACT COMPRA`,
        detalle: detalleLeido(doc) + ' Revisa cada dato contra el PDF antes de aprobar; el concepto, la cantidad y la TRM se toman del último registro de la empresa.',
        cambio: { archivo: 'FC', accion: 'agregar', filas: filaFcNueva(doc, prov, filasAnio) }
      });
    }
    if (filasFc.length) {
      const tot = totalFilas(filasFc);
      if (doc.importes.length && !valorEnPagina(tot, doc.importes) && !filasFc.every(r => valorEnPagina(r.vt, doc.importes))) {
        nuevoHallazgo({
          tipo: 'Valor a revisar', proveedor: prov.nombre, factura: doc.numero, doc,
          titulo: `${doc.numero}: el total del Excel (${dinero(tot)}) no aparece en el PDF`,
          detalle: `Totales leídos en el PDF: ${doc.totales.slice(0, 4).map(dinero).join(' · ') || 'ninguno'}. Puede ser un error de digitación o una lectura mala del escaneo: compáralo con la imagen.`,
          sinCambio: true
        });
      }
      if (filasFc[0].fecha && doc.fechas.length && !doc.fechas.includes(filasFc[0].fecha)) {
        const nueva = doc.fechaFactura;
        nuevoHallazgo({
          tipo: 'Fecha a revisar', proveedor: prov.nombre, factura: doc.numero, doc,
          titulo: `${doc.numero}: la fecha del Excel (${fechaTxt(filasFc[0].fecha)}) no aparece en el PDF`,
          detalle: `Fecha leída en el PDF: ${fechaTxt(nueva) || '¿?'}.`,
          cambio: nueva ? { archivo: 'FC', accion: 'corregir', cambios: filasFc.map(r => ({ fila: r.fila, factura: r.fac, columna: 'FECHA FACTURA', actual: fechaTxt(r.fecha), nuevo: fechaTxt(nueva) })) } : null,
          sinCambio: !nueva
        });
      }
      if (filasFc.some(r => !mismoProveedor(r.cli, prov.nombre))) {
        nuevoHallazgo({
          tipo: 'Proveedor a revisar', proveedor: prov.nombre, factura: doc.numero, doc,
          titulo: `${doc.numero}: el PDF lo emite ${prov.nombre.trim()} y el Excel dice ${filasFc[0].cli}`,
          detalle: 'Cambia el nombre del proveedor en las filas de esta factura.',
          cambio: { archivo: 'FC', accion: 'corregir', cambios: filasFc.filter(r => !mismoProveedor(r.cli, prov.nombre)).map(r => ({ fila: r.fila, factura: r.fac, columna: 'CLIENTE', actual: r.cli, nuevo: prov.nombre.trim() })) }
        });
      }
    }
    // FACTURAS PR PAGOS
    if (estado.pr && prov.enPrPagos !== false) {
      if (!filasPr.length && reemplazada) {
        // FACT COMPRA la marca como reemplazada o anulada: no se propone en PR PAGOS
      } else if (!filasPr.length) {
        nuevoHallazgo({
          tipo: 'Falta en PR PAGOS', proveedor: prov.nombre, factura: doc.numero, doc,
          titulo: `${doc.numero} (${prov.nombre.trim()}) no está en FACTURAS PR PAGOS`,
          detalle: 'Una sola fila por factura, con el mismo valor de FACT COMPRA.',
          cambio: { archivo: 'PR', accion: 'agregar', filas: filaPrNueva(doc, prov, filasFc, prAnio) }
        });
      } else {
        const r = filasPr[0];
        const esperado = filasFc.length ? totalFilas(filasFc) : (esCC ? totalPropuesto(doc) : null);
        if (esperado !== null && Math.abs((num(r.vt) || 0) - esperado) > 1.01 && !(esCC && valorEnPagina(r.vt, doc.importes))) {
          nuevoHallazgo({
            tipo: 'Valor a revisar', proveedor: prov.nombre, factura: r.fac, doc,
            titulo: `${r.fac}: PR PAGOS dice ${dinero(r.vt)} y ${filasFc.length ? 'FACT COMPRA' : 'el PDF'} ${dinero(esperado)}`,
            detalle: 'Los dos archivos deben tener el mismo valor.',
            cambio: { archivo: 'PR', accion: 'corregir', cambios: [{ fila: r.fila, factura: r.fac, columna: 'VALOR TOTAL', actual: dinero(r.vt), nuevo: esperado }] }
          });
        }
        if (doc.fechaVence && r.venc && r.venc !== doc.fechaVence && !doc.fechas.includes(r.venc)) {
          nuevoHallazgo({
            tipo: 'Fecha a revisar', proveedor: prov.nombre, factura: r.fac, doc,
            titulo: `${r.fac}: PR PAGOS vence el ${fechaTxt(r.venc)} y el PDF dice ${fechaTxt(doc.fechaVence)}`,
            detalle: 'Fecha de vencimiento leída en el PDF.',
            cambio: { archivo: 'PR', accion: 'corregir', cambios: [{ fila: r.fila, factura: r.fac, columna: 'FECHA VENCIMIENTO', actual: fechaTxt(r.venc), nuevo: fechaTxt(doc.fechaVence) }] }
          });
        }
        if (!mismoProveedor(r.prov, prov.nombre)) {
          nuevoHallazgo({
            tipo: 'Proveedor a revisar', proveedor: prov.nombre, factura: r.fac, doc,
            titulo: `${r.fac}: PR PAGOS dice ${r.prov} y el PDF lo emite ${prov.nombre.trim()}`,
            detalle: '',
            cambio: { archivo: 'PR', accion: 'corregir', cambios: [{ fila: r.fila, factura: r.fac, columna: 'PROVEEDOR', actual: r.prov, nuevo: prov.nombre.trim() }] }
          });
        }
      }
    }
  });

  // 2. Revisión del Excel (patrones y coherencia), solo el año elegido
  const porClave = new Map();
  filasAnio.forEach(r => { if (!porClave.has(r.clave)) porClave.set(r.clave, []); porClave.get(r.clave).push(r); });

  porClave.forEach((filas, clave) => {
    const r0 = filas[0];
    const tiene = vistos.has(clave);
    if (!tiene && mesesConPdf.has((r0.fecha || '').slice(0, 7))) {
      nuevoHallazgo({ tipo: 'Sin PDF', proveedor: r0.cli, factura: r0.fac, titulo: `${r0.fac} (${r0.cli}) está en FACT COMPRA pero no encontré su PDF`, detalle: `Fila ${r0.fila} · ${fechaTxt(r0.fecha)} · ${dinero(totalFilas(filas))}. Si la factura existe, agrégala a las carpetas; si fue anulada, revisa si hay que quitarla.`, sinCambio: true });
    }
    // Bloques separados con el mismo número = posible duplicado
    const bloques = filas.reduce((n, r, i) => n + (i === 0 || r.fila !== filas[i - 1].fila + 1 ? 1 : 0), 0);
    if (bloques > 1) nuevoHallazgo({ tipo: 'Posible duplicado', proveedor: r0.cli, factura: r0.fac, titulo: `${r0.fac} aparece ${bloques} veces en FACT COMPRA`, detalle: `Filas ${filas.map(r => r.fila).join(', ')}.`, sinCambio: true });
    const esNC = /^NC/i.test(r0.fac);
    filas.forEach(r => {
      const vt = num(r.vt), vu = num(r.vu), cant = num(r.cant);
      if (vt === null) {
        nuevoHallazgo({ tipo: 'Renglón incompleto', proveedor: r.cli, factura: r.fac, titulo: `${r.fac}, fila ${r.fila}: el renglón no tiene valor`, detalle: 'Complétalo con el PDF o quítalo.', sinCambio: true });
        return;
      }
      if (esNC && vt > 0) nuevoHallazgo({ tipo: 'Signo a revisar', proveedor: r.cli, factura: r.fac, titulo: `${r.fac}, fila ${r.fila}: es nota crédito y el valor es positivo`, detalle: 'Las notas crédito se registran en negativo.', cambio: { archivo: 'FC', accion: 'corregir', cambios: [{ fila: r.fila, factura: r.fac, columna: 'VALOR TOTAL', actual: dinero(vt), nuevo: -vt }, { fila: r.fila, factura: r.fac, columna: 'VALOR UNITARIO', actual: dinero(vu), nuevo: -Math.abs(vu ?? vt) }] } });
      const enUsd = vu !== null && Math.abs(vu) < 100; // Ecopetrol y otros: unitario en dólares o por mil
      if (cant && vu !== null && !enUsd && Math.abs(cant * vu - vt) > Math.max(2, Math.abs(vt) * 0.0005) && Math.abs(Math.round(vt / cant) - vu) > 1) {
        const nuevo = Math.round(vt / cant * 100) / 100;
        nuevoHallazgo({ tipo: 'Unitario a revisar', proveedor: r.cli, factura: r.fac, titulo: `${r.fac}, fila ${r.fila}: ${dinero(cant)} × ${dinero(vu)} no da ${dinero(vt)}`, detalle: `Con el total y la cantidad, el unitario sería ${dinero(nuevo)}. Confírmalo en el PDF.`, doc: vistos.get(clave), cambio: { archivo: 'FC', accion: 'corregir', cambios: [{ fila: r.fila, factura: r.fac, columna: 'VALOR UNITARIO', actual: dinero(vu), nuevo }] } });
      }
    });
    if (/[.]|\s\d|^[A-Z]+\s+\d/.test(r0.fac.replace(/\s(GH|MP)$/, ''))) {
      const nuevo = r0.fac.replace(/^([A-Z]+)[.\s]+(\d)/, '$1-$2');
      if (nuevo !== r0.fac) nuevoHallazgo({ tipo: 'Formato del número', proveedor: r0.cli, factura: r0.fac, titulo: `«${r0.fac}» no sigue el formato de los demás`, detalle: `Propuesto: «${nuevo}».`, cambio: { archivo: 'FC', accion: 'corregir', cambios: filas.map(r => ({ fila: r.fila, factura: r.fac, columna: 'FACTURA', actual: r.fac, nuevo })) } });
    }
  });

  // Mismo proveedor, mismo valor y otro número (p. ej. factura anulada y vuelta a emitir)
  const lista = Array.from(porClave.values()).map(f => ({ r0: f[0], tot: Math.round(totalFilas(f) * 100) / 100 }));
  for (let i = 0; i < lista.length; i++) for (let j = i + 1; j < lista.length; j++) {
    const a = lista[i], b = lista[j];
    if (Math.abs(a.tot) > 1000 && a.tot === b.tot && mismoProveedor(a.r0.cli, b.r0.cli) && a.r0.fecha && b.r0.fecha && Math.abs(new Date(a.r0.fecha) - new Date(b.r0.fecha)) < 45 * 864e5) {
      nuevoHallazgo({ tipo: 'Posible duplicado', proveedor: a.r0.cli, factura: `${a.r0.fac} / ${b.r0.fac}`, titulo: `${a.r0.fac} y ${b.r0.fac} (${a.r0.cli}) tienen el mismo valor: ${dinero(a.tot)}`, detalle: `Fechas ${fechaTxt(a.r0.fecha)} y ${fechaTxt(b.r0.fecha)}. Si una fue anulada y se volvió a emitir, hay que quitar la anulada o registrar su nota crédito.`, sinCambio: true });
    }
  }

  // Fechas con otro año dentro del bloque del año elegido
  const filasTodas = estado.fc.filas;
  const ini = filasTodas.findIndex(r => r.fecha && r.fecha.startsWith(String(anio)));
  let fin = -1; filasTodas.forEach((r, i) => { if (r.fecha && r.fecha.startsWith(String(anio))) fin = i; });
  if (ini >= 0) for (let i = ini; i <= fin; i++) {
    const r = filasTodas[i];
    if (!r.fecha || r.fecha.startsWith(String(anio))) continue;
    const vecinas = filasTodas.slice(Math.max(ini, i - 5), Math.min(fin, i + 5) + 1).filter(x => x.fecha && x.fecha.startsWith(String(anio)));
    if (vecinas.length >= 5) {
      const nueva = String(anio) + r.fecha.slice(4);
      nuevoHallazgo({ tipo: 'Fecha a revisar', proveedor: r.cli, factura: r.fac, titulo: `${r.fac}, fila ${r.fila}: la fecha es ${fechaTxt(r.fecha)} y las filas vecinas son de ${anio}`, detalle: `Propuesto: ${fechaTxt(nueva)}. Confírmalo con el PDF.`, doc: vistos.get(r.clave), cambio: { archivo: 'FC', accion: 'corregir', cambios: [{ fila: r.fila, factura: r.fac, columna: 'FECHA FACTURA', actual: fechaTxt(r.fecha), nuevo: fechaTxt(nueva) }] } });
    }
  }

  // 3. PR PAGOS: empresas que no van y facturas que no están en FACT COMPRA
  if (estado.pr) {
    prAnio.forEach(r => {
      const p = proveedorPorNombre(r.prov);
      if (p && p.enPrPagos === false) nuevoHallazgo({ tipo: 'No va en PR PAGOS', proveedor: r.prov, factura: r.fac, titulo: `${r.fac} (${r.prov}) no se registra en PR PAGOS`, detalle: `Fila ${r.fila}.`, cambio: { archivo: 'PR', accion: 'quitar', cambios: [{ fila: r.fila, factura: r.fac, columna: '(toda la fila)', actual: dinero(r.vt), nuevo: 'QUITAR' }] } });
      else if (!/^CC-/.test(r.fac) && !idx.fc.has(r.clave) && (r.fecha || '').startsWith(String(anio))) nuevoHallazgo({ tipo: 'Solo en PR PAGOS', proveedor: r.prov, factura: r.fac, titulo: `${r.fac} (${r.prov}) está en PR PAGOS pero no en FACT COMPRA`, detalle: `Fila ${r.fila} · ${dinero(r.vt)}.`, sinCambio: true });
      if (/^NC/i.test(r.fac) && num(r.vt) > 0) nuevoHallazgo({ tipo: 'Signo a revisar', proveedor: r.prov, factura: r.fac, titulo: `${r.fac} en PR PAGOS: nota crédito con valor positivo`, detalle: '', cambio: { archivo: 'PR', accion: 'corregir', cambios: [{ fila: r.fila, factura: r.fac, columna: 'VALOR TOTAL', actual: dinero(r.vt), nuevo: -num(r.vt) }] } });
    });
  }
  pintarTodo();
}

// ---------------------------------------------------------------- pantalla
const ORDEN_TIPOS = ['PDF con clave', 'Falta en FACT COMPRA', 'Falta en PR PAGOS', 'Valor a revisar', 'Unitario a revisar', 'Fecha a revisar', 'Proveedor a revisar', 'Signo a revisar', 'Posible duplicado', 'Renglón incompleto', 'Formato del número', 'No va en PR PAGOS', 'Solo en PR PAGOS', 'Sin PDF'];

function pintarTodo() {
  $('seccionResultados').classList.remove('hidden');
  const reconocidas = estado.docs.filter(d => d.numero && !d.copiaDe).length;
  const copias = estado.docs.filter(d => d.copiaDe).length;
  const sinIdentificar = estado.docs.filter(d => d.tipo === 'desconocido').length;
  const pend = estado.hallazgos.filter(h => h.estado === 'pendiente').length;
  $('resumen').innerHTML = [
    ['Páginas leídas', estado.docs.reduce((s, d) => s + d.paginas.length, 0)],
    ['Facturas reconocidas', reconocidas],
    ['Copias repetidas', copias],
    ['Sin identificar', sinIdentificar],
    ['Hallazgos', estado.hallazgos.length],
    ['Pendientes', pend]
  ].map(([t, v]) => `<div class="bg-white border border-slate-200 rounded-xl p-3"><div class="text-[11px] text-slate-500">${t}</div><div class="text-xl font-bold text-slate-800">${v}</div></div>`).join('');
  const tipos = ORDEN_TIPOS.filter(t => estado.hallazgos.some(h => h.tipo === t));
  const sel = $('filtroTipo'); const actual = sel.value;
  sel.innerHTML = '<option value="">Todos los tipos</option>' + tipos.map(t => `<option ${t === actual ? 'selected' : ''}>${esc(t)}</option>`).join('');
  pintarHallazgos();
  pintarDesconocidos();
  pintarRegistro();
}

function pintarHallazgos() {
  const ft = $('filtroTipo').value, fe = $('filtroEstado').value, fb = $('filtroTexto').value.trim().toUpperCase();
  const lista = estado.hallazgos
    .filter(h => (!ft || h.tipo === ft) && (!fe || h.estado === fe) && (!fb || (h.titulo + h.proveedor + h.factura).toUpperCase().includes(fb)))
    .sort((a, b) => ORDEN_TIPOS.indexOf(a.tipo) - ORDEN_TIPOS.indexOf(b.tipo) || a.id - b.id);
  $('contadorHallazgos').textContent = `${lista.length} de ${estado.hallazgos.length}`;
  $('listaHallazgos').innerHTML = lista.length ? lista.map(tarjeta).join('') : '<p class="text-sm text-slate-500 p-4">No hay hallazgos con este filtro.</p>';
  if (window.lucide) lucide.createIcons();
}

const COLOR_ESTADO = { pendiente: 'border-amber-300 bg-amber-50/40', aprobado: 'border-emerald-300 bg-emerald-50/40', rechazado: 'border-slate-200 bg-slate-50 opacity-70', revisado: 'border-slate-200 bg-slate-50 opacity-70' };
function tarjeta(h) {
  const c = h.cambio;
  let tabla = '';
  if (c && c.accion === 'agregar') {
    const cols = Object.keys(c.filas[0]);
    tabla = `<div class="overflow-x-auto mt-2"><table class="text-[11px] min-w-full border border-slate-200"><thead class="bg-slate-100"><tr>${cols.map(k => `<th class="px-1.5 py-1 text-left font-semibold whitespace-nowrap">${esc(k)}</th>`).join('')}</tr></thead><tbody>${c.filas.map((f, i) => `<tr class="border-t border-slate-100">${cols.map(k => `<td class="px-1 py-0.5"><input data-h="${h.id}" data-i="${i}" data-k="${esc(k)}" value="${esc(/FECHA/.test(k) && /^\d{4}-/.test(f[k]) ? fechaTxt(f[k]) : f[k])}" ${h.estado !== 'pendiente' ? 'disabled' : ''} class="campo w-full min-w-[90px] border border-slate-200 rounded px-1 py-0.5 bg-white"></td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="text-[11px] text-slate-500 mt-1">Archivo: <strong>${c.archivo === 'FC' ? 'FACT COMPRA' : 'FACTURAS PR PAGOS'}</strong> · las columnas con fórmula (periodo, NIT, año, mes…) se llenan solas al pegar en la tabla.</p>`;
  } else if (c) {
    tabla = `<div class="overflow-x-auto mt-2"><table class="text-[11px] min-w-full border border-slate-200"><thead class="bg-slate-100"><tr><th class="px-1.5 py-1 text-left">Archivo</th><th class="px-1.5 py-1 text-left">Fila</th><th class="px-1.5 py-1 text-left">Factura</th><th class="px-1.5 py-1 text-left">Columna</th><th class="px-1.5 py-1 text-left">Dice</th><th class="px-1.5 py-1 text-left">Quedaría</th></tr></thead><tbody>${c.cambios.map((x, i) => `<tr class="border-t border-slate-100"><td class="px-1.5">${c.archivo === 'FC' ? 'FACT COMPRA' : 'PR PAGOS'}</td><td class="px-1.5">${x.fila}</td><td class="px-1.5">${esc(x.factura)}</td><td class="px-1.5">${esc(x.columna)}</td><td class="px-1.5 text-red-700">${esc(x.actual)}</td><td class="px-1 py-0.5"><input data-h="${h.id}" data-i="${i}" data-k="nuevo" value="${esc(x.nuevo)}" ${h.estado !== 'pendiente' || c.accion === 'quitar' ? 'disabled' : ''} class="campo w-full min-w-[110px] border border-slate-200 rounded px-1 py-0.5 bg-white text-emerald-800"></td></tr>`).join('')}</tbody></table></div>`;
  }
  const botones = h.estado === 'pendiente'
    ? (h.sinCambio || !c
      ? `<button onclick="decidir(${h.id},'revisado')" class="px-3 py-1.5 rounded-lg bg-slate-700 text-white text-xs font-semibold">Marcar como revisado</button>`
      : `<button onclick="decidir(${h.id},'aprobado')" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold">Aprobar</button>
         <button onclick="decidir(${h.id},'rechazado')" class="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 text-xs font-semibold">No aplicar</button>`)
    : `<span class="text-xs font-semibold ${h.estado === 'aprobado' ? 'text-emerald-700' : 'text-slate-500'}">${h.estado === 'aprobado' ? 'Aprobado' : h.estado === 'rechazado' ? 'No se aplica' : 'Revisado'}</span>
       <button onclick="decidir(${h.id},'pendiente')" class="px-2 py-1 rounded-lg text-xs text-slate-600 underline">Deshacer</button>`;
  const ver = h.doc && h.doc.paginas && h.doc.paginas[0] && h.doc.paginas[0].arch ? `<button onclick="verPdf(${h.id})" class="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1"><i data-lucide="eye" class="w-3.5 h-3.5"></i>Ver PDF</button>` : '';
  const origen = h.doc && h.doc.paginas ? `<p class="text-[11px] text-slate-500">PDF: ${esc(h.doc.archivo)}, página ${h.doc.paginas.map(p => p.pagina).join(', ')}${h.doc.ocr ? ' · leído con OCR (escaneo): confirma las cifras en la imagen' : ''}</p>` : '';
  return `<div id="h${h.id}" class="border rounded-xl p-3 ${COLOR_ESTADO[h.estado]}">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div class="min-w-0"><span class="inline-block text-[10px] font-bold uppercase tracking-wide bg-white border border-slate-200 text-slate-600 rounded px-1.5 py-0.5 mr-1">${esc(h.tipo)}</span><span class="text-sm font-semibold text-slate-800">${esc(h.titulo)}</span>
      ${h.detalle ? `<p class="text-xs text-slate-600 mt-1">${esc(h.detalle)}</p>` : ''}${origen}</div>
      <div class="flex flex-wrap gap-1.5 items-center">${ver}${botones}</div>
    </div>${tabla}</div>`;
}

document.addEventListener('input', e => {
  const t = e.target;
  if (!t.classList || !t.classList.contains('campo')) return;
  const h = estado.hallazgos.find(x => x.id === +t.dataset.h);
  if (!h || !h.cambio) return;
  const k = t.dataset.k, i = +t.dataset.i;
  if (h.cambio.accion === 'agregar') h.cambio.filas[i][k] = t.value;
  else h.cambio.cambios[i].nuevo = t.value;
});

function decidir(id, nuevoEstado) {
  const h = estado.hallazgos.find(x => x.id === id);
  if (!h) return;
  h.estado = nuevoEstado;
  if (nuevoEstado === 'aprobado' || nuevoEstado === 'rechazado') anotarRegistro(h);
  if (nuevoEstado === 'pendiente') quitarDelRegistro(h);
  pintarTodo();
  const sig = estado.hallazgos.find(x => x.estado === 'pendiente' && x.id > id);
  if (sig && nuevoEstado !== 'pendiente') setTimeout(() => { const el = $('h' + sig.id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 50);
}
function irSiguientePendiente() {
  const sig = estado.hallazgos.find(x => x.estado === 'pendiente');
  if (!sig) return alert('No quedan hallazgos pendientes.');
  $('filtroEstado').value = ''; $('filtroTipo').value = ''; pintarHallazgos();
  const el = $('h' + sig.id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function pintarDesconocidos() {
  const d = estado.docs.filter(x => x.tipo === 'desconocido');
  $('desconocidosBox').classList.toggle('hidden', !d.length);
  $('listaDesconocidos').innerHTML = d.map(x => `<li>${esc(x.archivo)}, página ${x.paginas.map(p => p.pagina).join(', ')}${x.proveedor ? ` · parece de ${esc(x.proveedor.nombre.trim())}` : ''}</li>`).join('');
}

// ---------------------------------------------------------------- vista del PDF
async function verPdf(id) {
  const h = estado.hallazgos.find(x => x.id === id);
  if (!h || !h.doc) return;
  $('modalTitulo').textContent = `${h.doc.archivo} · página ${h.doc.paginas.map(p => p.pagina).join(', ')}`;
  const cont = $('modalPaginas'); cont.innerHTML = '<p class="text-sm text-slate-500 p-4">Dibujando…</p>';
  $('modalPdf').classList.remove('hidden');
  cont.innerHTML = '';
  for (const p of h.doc.paginas) {
    const page = await p.arch.doc.getPage(p.pagina);
    const canvas = await dibujarPagina(page, 1.6);
    canvas.className = 'w-full h-auto border border-slate-200 rounded mb-3 bg-white';
    cont.appendChild(canvas);
  }
}
function cerrarModal() { $('modalPdf').classList.add('hidden'); $('modalPaginas').innerHTML = ''; }

// ---------------------------------------------------------------- registro de cambios (se guarda en este navegador)
function leerRegistro() { try { return JSON.parse(localStorage.getItem(REGISTRO_KEY) || '[]'); } catch (e) { return []; } }
function guardarRegistro(r) { localStorage.setItem(REGISTRO_KEY, JSON.stringify(r)); }
function claveRegistro(h) { return `${h.tipo}|${h.factura}|${h.titulo}`; }
function anotarRegistro(h) {
  const r = leerRegistro().filter(x => x.clave !== claveRegistro(h));
  r.push({ clave: claveRegistro(h), fecha: new Date().toISOString(), decision: h.estado, tipo: h.tipo, factura: h.factura, proveedor: h.proveedor, titulo: h.titulo, archivoPdf: h.doc ? `${h.doc.archivo} p.${h.doc.paginas.map(p => p.pagina).join(',')}` : '', cambio: h.cambio || null });
  guardarRegistro(r);
}
function quitarDelRegistro(h) { guardarRegistro(leerRegistro().filter(x => x.clave !== claveRegistro(h))); }
function pintarRegistro() {
  const r = leerRegistro();
  $('registroInfo').textContent = r.length ? `${r.length} decisiones guardadas en este navegador (${r.filter(x => x.decision === 'aprobado').length} aprobadas).` : 'Todavía no hay decisiones guardadas.';
}
function borrarRegistro() {
  if (!confirm('¿Borrar el registro de decisiones guardado en este navegador? Descárgalo antes si lo necesitas.')) return;
  guardarRegistro([]); pintarRegistro();
}

// ---------------------------------------------------------------- descargas
function descargar(nombre, blob) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function valorCelda(k, v) {
  if (/FECHA/.test(k)) { const f = aIso(v); if (f) { const [y, m, d] = f.split('-').map(Number); return new Date(y, m - 1, d); } }
  if (['CANTIDAD', 'VALOR UNITARIO', 'VALOR TOTAL', 'TRM FACTURA'].includes(k)) { const n = num(v); return n === null ? v : n; }
  return v;
}
function descargarCambios() {
  const aprob = estado.hallazgos.filter(h => h.estado === 'aprobado' && h.cambio);
  if (!aprob.length) return alert('Todavía no has aprobado ningún cambio.');
  const wb = XLSX.utils.book_new();
  const hoja = (nombre, filas) => { if (filas.length) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(filas, { cellDates: true }), nombre); };
  const agregar = a => aprob.filter(h => h.cambio.archivo === a && h.cambio.accion === 'agregar').flatMap(h => h.cambio.filas.map(f => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, valorCelda(k, v)]))));
  const corregir = a => aprob.filter(h => h.cambio.archivo === a && h.cambio.accion !== 'agregar').flatMap(h => h.cambio.cambios.map(x => ({ FILA: x.fila, FACTURA: x.factura, COLUMNA: x.columna, 'DICE HOY': x.actual, 'QUEDA': x.nuevo, MOTIVO: h.titulo })));
  hoja('FACT COMPRA agregar', agregar('FC'));
  hoja('FACT COMPRA corregir', corregir('FC'));
  hoja('PR PAGOS agregar', agregar('PR'));
  hoja('PR PAGOS corregir', corregir('PR'));
  hoja('Registro', aprob.map(h => ({ TIPO: h.tipo, FACTURA: h.factura, PROVEEDOR: h.proveedor, HALLAZGO: h.titulo, 'PDF ORIGEN': h.doc ? `${h.doc.archivo} p.${h.doc.paginas.map(p => p.pagina).join(',')}` : '' })));
  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array', cellDates: true });
  descargar(`CAMBIOS APROBADOS FACTURAS COMPRA ${new Date().toISOString().slice(0, 10)}.xlsx`, new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
}
function descargarRegistro() {
  const r = leerRegistro();
  if (!r.length) return alert('El registro está vacío.');
  const lineas = ['# Registro de cambios · FACTURAS COMPRA', '', '| Fecha | Decisión | Tipo | Factura | Proveedor | Hallazgo | PDF | Cambio |', '|---|---|---|---|---|---|---|---|'];
  r.forEach(x => {
    const cambio = !x.cambio ? '' : x.cambio.accion === 'agregar'
      ? `Agregar en ${x.cambio.archivo === 'FC' ? 'FACT COMPRA' : 'PR PAGOS'}: ${x.cambio.filas.length} fila(s)`
      : x.cambio.cambios.map(c => `${x.cambio.archivo === 'FC' ? 'FC' : 'PR'} fila ${c.fila} ${c.columna}: ${c.actual} → ${c.nuevo}`).join('; ');
    lineas.push(`| ${x.fecha.slice(0, 16).replace('T', ' ')} | ${x.decision} | ${x.tipo} | ${x.factura} | ${String(x.proveedor || '').trim()} | ${String(x.titulo).replace(/\|/g, '/')} | ${x.archivoPdf} | ${cambio.replace(/\|/g, '/')} |`);
  });
  descargar('REGISTRO DE CAMBIOS - FACTURAS COMPRA.md', new Blob([lineas.join('\n')], { type: 'text/markdown' }));
}

// ZIP con un PDF por factura: <n>. <MES>/<EMPRESA>/<número>.pdf
async function descargarZip() {
  const zip = new JSZip();
  const usados = new Set();
  const poner = (ruta, bytes) => { let r = ruta, i = 2; while (usados.has(r)) r = ruta.replace(/\.pdf$/i, ` (${i++}).pdf`); usados.add(r); zip.file(r, bytes); };
  const docsPdf = new Map();
  const cargarLib = async arch => { if (!docsPdf.has(arch)) docsPdf.set(arch, await PDFLib.PDFDocument.load(arch.bytes, { ignoreEncryption: true })); return docsPdf.get(arch); };
  const extraer = async doc => {
    const src = await cargarLib(doc.paginas[0].arch);
    const nuevo = await PDFLib.PDFDocument.create();
    const pags = await nuevo.copyPages(src, doc.paginas.map(p => p.pagina - 1));
    pags.forEach(p => nuevo.addPage(p));
    return nuevo.save();
  };
  const certMes = new Set();
  const mesDelArchivo = new Map(); // último mes usado en cada PDF: sirve para certificaciones y cuentas de cobro sin fecha clara
  let n = 0;
  for (const doc of estado.docs) {
    avisar(`Armando el ZIP: documento ${++n} de ${estado.docs.length}`);
    if (doc.tipo === 'bloqueado') { const a = estado.pdfs.find(p => p.nombre === doc.archivo); if (a) poner(`CON CLAVE/${nombreArchivo(a.nombre.split('/').pop())}`, a.bytes); continue; }
    if (doc.copiaDe) continue;
    const fecha = (doc.filasFc && doc.filasFc[0] && doc.filasFc[0].fecha) || (doc.filasPr && doc.filasPr[0] && doc.filasPr[0].fecha) ||
      (doc.tipo === 'certificacion' ? null : doc.fechaFactura);
    let mes = fecha ? +fecha.slice(5, 7) : 0;
    if (!mes) mes = mesDelArchivo.get(doc.archivo) || (doc.fechaFactura ? +doc.fechaFactura.slice(5, 7) : 0);
    if (mes && doc.tipo !== 'certificacion') mesDelArchivo.set(doc.archivo, mes);
    const carpetaMes = mes ? `${mes}. ${MESES[mes - 1]}` : 'SIN FECHA';
    try {
      if (doc.tipo === 'certificacion') {
        const clave = carpetaMes;
        if (certMes.has(clave)) continue; certMes.add(clave);
        poner(`${carpetaMes}/${nombreCarpeta('GAS HUB S.A.S E.S.P')}/CERTIFICACION MANDATO.pdf`, await extraer(doc));
      } else if (doc.numero && doc.proveedor) {
        const empresa = (doc.filasFc && doc.filasFc[0] && doc.filasFc[0].cli) || doc.proveedor.nombre;
        // El número con el formato normal (CNEG-2425 aunque el Excel diga «CNEG.2425»)
        const nombre = doc.numero;
        poner(`${carpetaMes}/${nombreCarpeta(empresa)}/${nombreArchivo(nombre)}.pdf`, await extraer(doc));
      } else {
        poner(`SIN IDENTIFICAR/${nombreArchivo(doc.archivo.split('/').pop().replace(/\.pdf$/i, ''))} p${doc.paginas[0].pagina}.pdf`, await extraer(doc));
      }
    } catch (e) { console.warn('No se pudo separar', doc.archivo, e); }
  }
  avisar('Comprimiendo el ZIP…');
  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  descargar('FACTURAS COMPRA.zip', blob);
  avisar('ZIP listo.');
}

// ---------------------------------------------------------------- flujo principal
async function analizar() {
  const btn = $('btnAnalizar');
  btn.disabled = true;
  $('progreso').classList.remove('hidden');
  try {
    if (!estado.paginas || estado.docsDe !== estado.pdfs.length) {
      const paginas = await leerPdfs(estado.pdfs, avisar);
      estado.paginas = paginas.map(p => p.error ? p : analizarPagina(p));
      estado.paginas.forEach(p => { p.numeroLeido = p.numero; p.tipoLeido = p.tipo; });
      estado.docsDe = estado.pdfs.length;
    }
    const anios = new Map();
    estado.paginas.forEach(d => { const f = d.fechaFactura; if (f) anios.set(f.slice(0, 4), (anios.get(f.slice(0, 4)) || 0) + 1); });
    const elegido = $('anio').value;
    estado.anio = elegido ? +elegido : +(Array.from(anios.entries()).sort((a, b) => b[1] - a[1])[0] || [new Date().getFullYear()])[0];
    $('anio').value = String(estado.anio);
    avisar('Comparando con los Excel…');
    analizarTodo();
    avisar(`Listo: ${estado.hallazgos.length} hallazgos para revisar del año ${estado.anio}.`);
  } catch (e) {
    console.error(e);
    avisar('Error: ' + e.message);
  } finally {
    btn.disabled = false;
  }
}

function limpiarPdfs() { estado.pdfs = []; estado.docs = []; estado.paginas = null; estado.docsDe = 0; $('pdfsInfo').textContent = 'Ningún PDF cargado'; revisarListo(); }

document.addEventListener('DOMContentLoaded', () => {
  const y = new Date().getFullYear();
  $('anio').innerHTML = '<option value="">Automático</option>' + Array.from({ length: 8 }, (_, i) => y - i + 1).map(a => `<option>${a}</option>`).join('');
  $('inputPdfs').addEventListener('change', e => agregarPdfs(e.target.files));
  $('inputCarpeta').addEventListener('change', e => agregarPdfs(e.target.files));
  $('inputFc').addEventListener('change', e => e.target.files[0] && cargarExcel(e.target.files[0], 'fc'));
  $('inputPr').addEventListener('change', e => e.target.files[0] && cargarExcel(e.target.files[0], 'pr'));
  ['filtroTipo', 'filtroEstado'].forEach(id => $(id).addEventListener('change', pintarHallazgos));
  $('filtroTexto').addEventListener('input', pintarHallazgos);
  const zona = $('zonaPdfs');
  zona.addEventListener('dragover', e => { e.preventDefault(); zona.classList.add('border-blue-500'); });
  zona.addEventListener('dragleave', () => zona.classList.remove('border-blue-500'));
  zona.addEventListener('drop', e => { e.preventDefault(); zona.classList.remove('border-blue-500'); agregarPdfs(e.dataTransfer.files); });
  pintarRegistro();
  if (window.lucide) lucide.createIcons();
});
