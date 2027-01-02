// ============================================================================
// FACTURAS COMPRA · Lectura de los PDF
// Texto de cada página (PDF.js) y, si la página es un escaneo, OCR con Tesseract.js.
// Después se reconoce el proveedor, el número, las fechas y los valores.
// ============================================================================

const OCR_MIN_CHARS = 60;     // Menos texto que esto = página escaneada
const OCR_ESCALA = 3;         // ≈ 216 DPI
const OCR_LECTORES = 3;       // Páginas leídas con OCR al mismo tiempo

// ---------- Texto de la página ----------
async function lineasDeTexto(page) {
  const tc = await page.getTextContent();
  const items = tc.items.filter(it => it.str && it.str.trim());
  items.sort((a, b) => {
    const dy = b.transform[5] - a.transform[5];
    return Math.abs(dy) > 3.5 ? dy : a.transform[4] - b.transform[4];
  });
  const lineas = [];
  let cur = [], lastY = null;
  items.forEach(it => {
    const y = it.transform[5];
    if (lastY === null || Math.abs(lastY - y) <= 3.5) cur.push(it.str.trim());
    else { if (cur.length) lineas.push(cur.join(' ')); cur = [it.str.trim()]; }
    lastY = y;
  });
  if (cur.length) lineas.push(cur.join(' '));
  return lineas;
}

async function dibujarPagina(page, escala) {
  const vp = page.getViewport({ scale: escala });
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(vp.width);
  canvas.height = Math.ceil(vp.height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport: vp }).promise;
  return canvas;
}

async function lineasConOcr(page, worker) {
  const canvas = await dibujarPagina(page, OCR_ESCALA);
  const { data } = await worker.recognize(canvas, {}, { blocks: true, text: true });
  canvas.width = canvas.height = 0;
  const palabras = [];
  (data.blocks || []).forEach(b => (b.paragraphs || []).forEach(p => (p.lines || []).forEach(l => (l.words || []).forEach(w => palabras.push(w)))));
  if (!palabras.length) return String(data.text || '').split('\n').filter(s => s.trim());
  // Renglones por altura
  const orden = palabras.map(w => ({ t: String(w.text || '').replace(/^[|\[\]]+|[|\[\]]+$/g, ''), x: w.bbox.x0, y: (w.bbox.y0 + w.bbox.y1) / 2 }))
    .filter(w => w.t).sort((a, b) => a.y - b.y);
  const lineas = [];
  let cur = [], suma = 0;
  orden.forEach(w => {
    if (cur.length && Math.abs(w.y - suma / cur.length) > 4 * OCR_ESCALA) { lineas.push(cur); cur = []; suma = 0; }
    cur.push(w); suma += w.y;
  });
  if (cur.length) lineas.push(cur);
  return lineas.map(l => l.sort((a, b) => a.x - b.x).map(w => w.t).join(' '));
}

// Lee todas las páginas de varios PDF. Devuelve [{archivo, pagina, lineas, ocr}]
async function leerPdfs(archivos, avisar) {
  const paginas = [];
  const pendientesOcr = [];
  for (const arch of archivos) {
    let doc;
    try {
      doc = await pdfjsLib.getDocument({ data: arch.bytes.slice(0) }).promise;
    } catch (e) {
      paginas.push({ archivo: arch.nombre, pagina: 0, lineas: [], ocr: false, error: /password/i.test(e && e.name + e.message) ? 'El PDF tiene contraseña' : 'No se pudo abrir el PDF' });
      continue;
    }
    arch.doc = doc;
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const lineas = await lineasDeTexto(page);
      const p = { archivo: arch.nombre, pagina: i, lineas, ocr: false, arch };
      paginas.push(p);
      if (lineas.join('').replace(/\s/g, '').length < OCR_MIN_CHARS) pendientesOcr.push(p);
      avisar(`Leyendo ${arch.nombre}, página ${i} de ${doc.numPages}`);
    }
  }
  if (pendientesOcr.length) {
    if (!window.Tesseract) throw new Error('Hay páginas escaneadas y no se pudo cargar el lector OCR (Tesseract.js). Revisa la conexión a internet.');
    const n = Math.max(1, Math.min(OCR_LECTORES, pendientesOcr.length, (navigator.hardwareConcurrency || 2) - 1));
    const lectores = await Promise.all(Array.from({ length: n }, () => Tesseract.createWorker('spa')));
    let sig = 0, hechas = 0;
    await Promise.all(lectores.map(async w => {
      while (sig < pendientesOcr.length) {
        const p = pendientesOcr[sig++];
        const page = await p.arch.doc.getPage(p.pagina);
        p.lineas = await lineasConOcr(page, w);
        p.ocr = true;
        hechas++;
        avisar(`Leyendo escaneos con OCR: ${hechas} de ${pendientesOcr.length} páginas`);
      }
    }));
    await Promise.all(lectores.map(w => w.terminate().catch(() => {})));
  }
  return paginas;
}

// ---------- Valores ----------
// Convierte "1.234.567,89", "1,234,567.89", "$ 1.234.567" o "1234567" en número
function leerImporte(s) {
  let t = String(s).replace(/[$\sCOP]/g, '');
  if (!/\d/.test(t)) return null;
  const ultimo = Math.max(t.lastIndexOf('.'), t.lastIndexOf(','));
  let entero = t, dec = '';
  if (ultimo >= 0 && /^\d{1,2}$/.test(t.slice(ultimo + 1)) && t.slice(0, ultimo).replace(/[.,]/g, '').length > 0) {
    entero = t.slice(0, ultimo); dec = t.slice(ultimo + 1);
  }
  entero = entero.replace(/[.,]/g, '');
  if (!/^\d+$/.test(entero)) return null;
  return Number(entero + (dec ? '.' + dec : ''));
}

// Todos los importes de la página (solo cifras con separadores de miles o de 5 dígitos o más)
// Se descartan cuentas bancarias, NIT y otros códigos: cifras sin separadores que empiezan en 0
// o que van después de «No.», «Cuenta», «NIT», «#».
const RE_ANTES_DE_CODIGO = /(?:\bN[oº°]\.?|#|CUENTA(?:\s*CORRIENTE|\s*DE\s*AHORROS)?|CTA\.?|NIT|C\.?C\.?|TEL\.?|CEL\.?)\s*:?\s*$/i;
function importesDeTexto(texto) {
  const out = [];
  const re = /\$?\s?-?\d{1,3}(?:[.,]\s?\d{3})+(?:[.,]\d{1,2})?|\d{5,}(?:[.,]\d{1,2})?/g;
  let m;
  while ((m = re.exec(texto))) {
    const bruto = m[0].replace(/[\s$-]/g, '');
    if (/^\d+$/.test(bruto) && (bruto[0] === '0' || RE_ANTES_DE_CODIGO.test(texto.slice(Math.max(0, m.index - 25), m.index)))) continue;
    const v = leerImporte(m[0].replace(/\s/g, ''));
    if (v !== null && v >= 100) out.push(v);
  }
  return out;
}

// ¿El valor aparece en la página? Se acepta ±1 peso por redondeo.
function valorEnPagina(valor, importes) {
  const v = Math.abs(Number(valor));
  if (!isFinite(v) || v === 0) return false;
  return importes.some(x => Math.abs(x - v) <= 1.01);
}

// Total de la factura: cifras en los renglones de total
const RE_TOTAL = /TOTAL\s*A\s*PAGAR|NETO\s*A\s*PAGAR|TOTAL\s*FACTURA|TOTAL\s*BRUTO|VALOR\s*TOTAL|TOTAL\s*COP|TOTAL\s*:|^TOTAL\b|SUBTOTAL/i;
function totalesCandidatos(lineas) {
  const c = [];
  lineas.forEach((l, i) => {
    if (RE_TOTAL.test(l)) {
      const vals = importesDeTexto(l).concat(importesDeTexto(lineas[i + 1] || ''));
      vals.forEach(v => c.push(v));
    }
  });
  const cuenta = new Map();
  c.forEach(v => cuenta.set(v, (cuenta.get(v) || 0) + 1));
  return Array.from(cuenta.entries()).sort((a, b) => b[1] - a[1] || b[0] - a[0]).map(e => e[0]);
}

// ---------- Valor en letras ----------
// En un escaneo las palabras se leen mejor que las cifras: sirve para confirmar el total.
const PALABRAS_NUMERO = {
  un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9,
  diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19,
  veinte: 20, veintiun: 21, veintiuno: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25,
  veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29,
  treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90,
  cien: 100, ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500,
  seiscientos: 600, setecientos: 700, ochocientos: 800, novecientos: 900
};
function palabrasANumero(palabras) {
  let millones = 0, miles = 0, actual = 0, hay = false;
  for (const w of palabras) {
    if (Object.prototype.hasOwnProperty.call(PALABRAS_NUMERO, w)) { actual += PALABRAS_NUMERO[w]; hay = true; }
    else if (w === 'mil') { miles += (actual || 1); actual = 0; hay = true; }
    else if (w === 'millon' || w === 'millones') { millones += (miles * 1000 + actual) || 1; miles = 0; actual = 0; hay = true; }
  }
  return hay ? millones * 1e6 + miles * 1000 + actual : null;
}
// Parte entera del total escrito en letras («Valor en letras: …», «Son: …»). null si no hay.
function valorEnLetras(texto) {
  const m = String(texto).match(/(?:VALOR\s*(?:EN\s*)?LETRAS|\bSON)\s*:?([\s\S]{10,400})/i);
  if (!m) return null;
  const palabras = m[1].normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z]+/).filter(Boolean);
  const fin = palabras.findIndex(w => /^pesos?$|^m\/?cte$|^moneda$/.test(w));
  if (fin <= 0) return null;
  const v = palabrasANumero(palabras.slice(0, fin));
  return v && v >= 1000 ? v : null;
}
// Primer importe del renglón que tenga la etiqueta (o del siguiente renglón)
function importeConEtiqueta(lineas, re) {
  for (let i = 0; i < lineas.length; i++) {
    const m = lineas[i].match(re);
    if (!m) continue;
    const v = importesDeTexto(lineas[i].slice(m.index + m[0].length));
    if (v.length) return v[0];
    const sig = importesDeTexto(lineas[i + 1] || '');
    if (sig.length) return sig[0];
  }
  return null;
}

// ---------- Fechas ----------
const MES3 = { ENE: 1, JAN: 1, FEB: 2, MAR: 3, ABR: 4, APR: 4, MAY: 5, JUN: 6, JUL: 7, AGO: 8, AUG: 8, SEP: 9, SET: 9, OCT: 10, NOV: 11, DIC: 12, DEC: 12 };
const MES_LARGO = { ENERO: 1, FEBRERO: 2, MARZO: 3, ABRIL: 4, MAYO: 5, JUNIO: 6, JULIO: 7, AGOSTO: 8, SEPTIEMBRE: 9, SETIEMBRE: 9, OCTUBRE: 10, NOVIEMBRE: 11, DICIEMBRE: 12 };
function iso(y, m, d) {
  if (y < 100) y += 2000;
  if (m < 1 || m > 12 || d < 1 || d > 31 || y < 2015 || y > 2040) return null;
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}
function fechasDeTexto(texto) {
  const t = String(texto).toUpperCase();
  const out = [];
  const add = (f, pos) => { if (f) out.push({ f, pos }); };
  let m;
  const r1 = /(?<!\d)(\d{1,2})\s?[\/\.\-]\s?(\d{1,2})\s?[\/\.\-]\s?(20\d\d|\d\d)(?!\d)/g;
  while ((m = r1.exec(t))) add(iso(+m[3], +m[2], +m[1]), m.index);
  const r2 = /(?<!\d)(20\d\d)\s?[\/\.\-]\s?(\d{1,2})\s?[\/\.\-]\s?(\d{1,2})(?!\d)/g;
  while ((m = r2.exec(t))) add(iso(+m[1], +m[2], +m[3]), m.index);
  const r3 = /(?<!\d)(\d{1,2})\s?[\/\-\s]\s?([A-Z]{3})\s?[\/\-\s]\s?(20\d\d|\d\d)(?!\d)/g;
  while ((m = r3.exec(t))) if (MES3[m[2]]) add(iso(+m[3], MES3[m[2]], +m[1]), m.index);
  const r4 = /(\d{1,2})\s*DE\s*([A-Z]+)\s*(?:DE|DEL)?\s*(20\d\d)/g;
  while ((m = r4.exec(t))) if (MES_LARGO[m[2]]) add(iso(+m[3], MES_LARGO[m[2]], +m[1]), m.index);
  return out;
}
const RE_ETQ_FACTURA = /EXPEDICI|EMISI|FECHA\s*(Y\s*HORA\s*)?FACTURA|GENERACI|FECHA\s*DE\s*FACTURA/i;
const RE_ETQ_VENCE = /VENCIM|VENCE|L[IÍ]MITE\s*DE\s*PAGO/i; // «Saldo vencido» no es la fecha de vencimiento
// Fecha que sigue a la etiqueta. Si el renglón trae las dos etiquetas («Fecha factura  Fecha vencimiento»),
// el vencimiento es la segunda fecha; si solo se leyó una, el vencimiento queda sin leer.
function fechaJunto(lineas, reEtiqueta, esVence) {
  for (let i = 0; i < lineas.length; i++) {
    if (reEtiqueta.test(lineas[i])) {
      const f = fechasDeTexto(lineas[i] + ' ' + (lineas[i + 1] || '') + ' ' + (lineas[i + 2] || ''));
      if (!f.length) continue;
      if (esVence && RE_ETQ_FACTURA.test(lineas[i])) return f[1] ? f[1].f : null;
      return f[0].f;
    }
  }
  return null;
}

// ---------- Análisis de una página ----------
function compacto(lineas) { return lineas.join(' ').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ''); }

function analizarPagina(p) {
  const texto = p.lineas.join('\n');
  const c = compacto(p.lineas);
  const r = { ...p, texto, compacto: c, proveedor: null, numero: null, tipo: 'factura' };
  if (/CERTIFICACION.{0,40}MANDATO/.test(c)) { r.tipo = 'certificacion'; r.proveedor = PROVEEDORES.find(x => x.clave === 'GASHUB'); }
  else r.proveedor = reconocerProveedor(c);
  if (r.proveedor && r.tipo === 'factura') {
    for (let i = 0; i < r.proveedor.numero.length; i++) {
      const m = c.match(r.proveedor.numero[i]);
      if (m) { r.numero = r.proveedor.formato(m, i); break; }
    }
  }
  if (r.numero && /^NC-/.test(r.numero)) r.tipo = 'nota credito';
  r.importes = importesDeTexto(texto);
  r.fechas = fechasDeTexto(texto).map(x => x.f);
  r.fechaFactura = fechaJunto(p.lineas, RE_ETQ_FACTURA) || r.fechas[0] || null;
  r.fechaVence = fechaJunto(p.lineas, RE_ETQ_VENCE, true);
  r.totales = totalesCandidatos(p.lineas);
  r.letras = valorEnLetras(texto);
  r.subtotal = importeConEtiqueta(p.lineas, /SUB\s*-?\s*TOTAL/i);
  r.iva = importeConEtiqueta(p.lineas, /(?<![A-Z])IVA(?![A-Z])(?!\s*-?\s*No)/i);
  // Renglones de viajes (Servitranscaribe): el último valor del renglón es el Vr. Bruto
  r.renglones = [];
  if (r.proveedor && r.proveedor.clave === 'SERVITRANS') {
    p.lineas.forEach(l => {
      if (/TRANSP\w*\s*TERRESTRE|TRANSPORTE\s*DE\s*CARGA|DISPONIBILIDAD/i.test(l)) {
        const v = importesDeTexto(l);
        if (v.length) r.renglones.push(v[v.length - 1]);
      }
    });
  }
  return r;
}

// Une las páginas de una misma factura: la página sin número que sigue a una factura del mismo PDF es su anexo
function agruparDocumentos(paginas) {
  const docs = [];
  let ultimo = null;
  paginas.forEach(p => {
    if (p.error) { docs.push({ tipo: 'bloqueado', archivo: p.archivo, paginas: [p], numero: null }); ultimo = null; return; }
    if (p.tipo === 'certificacion') {
      if (ultimo && ultimo.tipo === 'certificacion' && ultimo.archivo === p.archivo) { ultimo.paginas.push(p); return; }
      ultimo = { tipo: 'certificacion', archivo: p.archivo, paginas: [p], proveedor: p.proveedor, numero: null };
      docs.push(ultimo); return;
    }
    if (!p.numero) {
      if (ultimo && ultimo.archivo === p.archivo && (!p.proveedor || !ultimo.proveedor || p.proveedor === ultimo.proveedor)) { ultimo.paginas.push(p); return; }
      ultimo = { tipo: 'desconocido', archivo: p.archivo, paginas: [p], proveedor: p.proveedor, numero: null };
      docs.push(ultimo); return;
    }
    if (ultimo && ultimo.numero === p.numero && ultimo.archivo === p.archivo) { ultimo.paginas.push(p); return; }
    ultimo = { tipo: p.tipo, archivo: p.archivo, paginas: [p], proveedor: p.proveedor, numero: p.numero };
    docs.push(ultimo);
  });
  docs.forEach(d => {
    const p0 = d.paginas[0];
    d.importes = d.paginas.flatMap(p => p.importes || []);
    d.fechas = d.paginas.flatMap(p => p.fechas || []);
    d.fechaFactura = p0.fechaFactura || null;
    d.fechaVence = d.paginas.map(p => p.fechaVence).find(Boolean) || null;
    d.totales = d.paginas.flatMap(p => p.totales || []);
    d.renglones = d.paginas.flatMap(p => p.renglones || []);
    d.letras = d.paginas.map(p => p.letras).find(Boolean) || null;
    d.subtotal = d.paginas.map(p => p.subtotal).find(v => v != null) ?? null;
    d.iva = d.paginas.map(p => p.iva).find(v => v != null) ?? null;
    d.ocr = d.paginas.some(p => p.ocr);
  });
  return docs;
}
