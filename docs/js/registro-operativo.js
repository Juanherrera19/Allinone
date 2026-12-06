// Diario · Registro operativo de ATK y GEAM (archivo plano CSV).
      /* ---------- Registro operativo: archivo plano CSV de ATK y GEAM ---------- */



      // Replica la macro ExportarDatosACSV del "Plano reporte Inf Operativa": 16 columnas (T:AI de

      // DATOS), sin encabezado, separadas por coma y con fin de linea CRLF, a partir de las 7 columnas

      // del Excel diario. Con "Extemporaneo" se anteponen las 3 columnas de la hoja ETT (ExportarDatosCSV).

      // Los codigos son las tablas de la hoja LISTAS de los planos (las de GEAM incluyen las de ATK).



      // Tabla10: punto -> [codigo proceso, codigo punto salida/entrada, codigo tramo]

      const REGISTRO_PUNTOS = [

        ['MARIA CONCHITA',4,433,116], ['BARRANQUILLA',4,42,169], ['LA MAMI',4,41,111], ['BONGA',4,498,115],

        ['CARTAGENA',4,43,166], ['TERMONORTE',5,968,111], ['ARENOSA',5,653,111], ['TERMOGUAJIRA',5,917,110],

        ['CUSIANA',4,12,133], ['HOCOL',4,243,115], ['ESTACIÓN ARENOSA',5,653,111],

        ['MONOMEROS COLOMBO VENEZOLANOS S.A',5,626,111], ['ECOPETROL POZOS COLORADOS',5,600,111],

        ['ESTACIÓN GNC CONCEPCIÓN',5,603,111], ['ESTACIÓN GNC ZUCA',5,610,111], ['ESTACIÓN GNC GASXI TAYRONA',5,606,111],

        ['ESTACIÓN GNV MANANTIAL',5,501,111], ['ESTACIÓN GNC FERROCARRIL',5,605,111], ['ESTACIÓN GNV LA CASTELLANA',5,611,111],

        ['JOBO',4,45,173], ['BALLENA',4,39,110]

      ];

      // Tabla11: sector de consumo -> codigo

      const REGISTRO_SECTORES = [

        ['COMERCIAL',1], ['INDUSTRIAL',2], ['RESIDENCIAL',3], ['TRANSPORTADORA DE GAS',7], ['PETROQUIMICA',8],

        ['REFINERIA',9], ['GNV',10], ['TERMICO',11], ['EXPORTADORES',12], ['PETROLERO',21]

      ];

      // Tabla12: comprador -> codigo

      const REGISTRO_COMPRADORES = [

        ['EPM',252], ['Vanti S.A. ESP',183], ['SURTIGAS',191], ['EFIGAS',272], ['E2',232], ['GASCARIBE',202],

        ['GECELCA',237], ['PETROMIL',182], ['HOLYGAS',234668]

      ];

      // Tabla13: sector + mercado -> codigo tipo demanda esencial (1 esencial, 2 no esencial)

      const REGISTRO_ESENCIAL = [

        ['RESIDENCIAL','REG',1], ['COMERCIAL','REG',1], ['GNV','NR',1], ['Transportadores de Gas','NR',1], ['Refinería','NR',1],

        ['INDUSTRIAL','REG',2], ['INDUSTRIAL','NR',2], ['Petroquímica','NR',2], ['TERMICO','NR',2], ['Comercial','NR',2],

        ['Exportaciones','NR',2], ['Petrolero','NR',2]

      ];

      // Hoja PUNTOS SNT-FUENTE: [codigo punto SNT, descripcion, codigo tramo]. Solo se usa si aparece un

      // punto que no esta en la Tabla10, como punto de entrada (proceso 4), igual que los de la Tabla10.

      const REGISTRO_SNT = [[375,"ACORDEÓN",173],[425,"AGUAS VIVAS",173],[436,"ALBOKA",173],[378,"ARANDALA",173],[475,"ARANDALA CIÉNAGA DE ORO",173],[476,"ARANDALA PORQUERO",173],[94,"ARIANNA",173],[379,"ARRECIFE",173],[39,"BALLENA",110],[42,"BARRANQUILLA",169],[253,"BLOQUE ESPERANZA (Campo Mayor)",173],[254,"BLOQUE ESPERANZA (Prueba Extensa)",173],[429,"BLOQUE VIM 21",173],[255,"BLOQUE VIM 5",173],[498,"BONGA",115],[75,"BONGA MAMEY",115],[260,"BREMEN JOBO",163],[307,"BREVA-1",173],[493,"BRUJO",173],[28,"BUENOS AIRES",141],[233,"BULLERENGUE",166],[110,"CAÑAFLECHA",173],[263,"CAÑAHUATE",173],[300,"CAÑANDONGA",173],[77,"CARAMELO",116],[43,"CARTAGENA",166],[30,"CHICORAL",142],[130,"CHUCHUPA",110],[236,"CLARINETE",173],[437,"CLAXON",173],[435,"CORNAMUSA",173],[237,"CORRALES",153],[53,"CUPIAGUA",133],[496,"CUPIAGUA EN RECETOR",133],[12,"CUSIANA",133],[517,"ESTACIÓN BALLENA",110],[34,"FLOREÑA",148],[439,"FRESA",173],[234,"GCARIBE CAMPOS MENORES",116],[19,"GIBRALTAR",135],[473,"HOBO-HUILA",191],[243,"HOCOL",115],[489,"ISTANBUL",116],[45,"JOBO",173],[157,"KATANA",173],[40,"LA CRECIENTE",115],[303,"LA ESTANCIA",116],[41,"LA MAMI",111],[440,"LULO",173],[492,"MÁGICO",173],[173,"MAMEY",115],[46,"MAMONAL",150],[433,"MARIA CONCHITA",116],[434,"MARÍA CONCHITA PK 33+130",116],[381,"MERECUMBE",111],[89,"NELSON",173],[251,"NELSON CIÉNAGA DE ORO",173],[250,"NELSON PORQUERO",173],[249,"NÍSPERO - TROMBÓN",173],[252,"OBOE",173],[376,"OCARINA",173],[232,"PALMER",173],[301,"PANDERETA",173],[497,"PAUTO SUR",133],[519,"PLANTA APIAY",131],[523,"PLANTA CUPIAGUA",133],[524,"PLANTA CUSIANA",133],[529,"PLANTA GIBRALTAR",135],[531,"PLANTA ORIPAYA",140],[532,"PLANTA SARDINATA",140],[438,"PROMIGAS_E",116],[26,"SARDINATA",140],[441,"SAXOFÓN",173],[477,"SAXOFÓN CIÉNAGA DE ORO",191],[478,"SAXOFÓN PORQUERO",173],[495,"SINU-9",114],[244,"SPEC",166],[31,"TANE/CACOTA",143],[304,"TOPOSI",116],[261,"TORONJA",173],[479,"TORONJA CIÉNAGA DE ORO",173],[480,"TORONJA PORQUERO",173],[248,"TROMBÓN",173],[88,"TUCURINCA",111],[2,"VASCONIA",126]];

      const REGISTRO_OPERADOR = {ATK:'234312', GEAM:'234262'}; // CODIGO OPERADOR SEGAS de cada empresa (hoja ETT)

      const REGISTRO_FUENTE = {ATK:'el DIARIO ATINKANA NOMINACIÓN', GEAM:'la OPERATIVIDAD 2026'};

      const registroMemoria = {ATK:null, GEAM:null};

      const registroFuentes = {ATK:null, GEAM:null}; // Excel diario adjunto: solo en memoria (puede pesar)

      let registroEmpresa = 'ATK';

      let registroResultado = null;



      function registroNorm(value){

        return String(value ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['"]/g, '').replace(/\s+/g, ' ').trim().toUpperCase();

      }



      const registroPuntos = new Map(REGISTRO_PUNTOS.map(([nombre, proceso, codigo, tramo])=>[registroNorm(nombre), {proceso, codigo, tramo}]));

      const registroSnt = new Map(REGISTRO_SNT.map(([codigo, nombre, tramo])=>[registroNorm(nombre), {proceso:4, codigo, tramo, snt:true}]));

      const registroSectores = new Map(REGISTRO_SECTORES.map(([nombre, codigo])=>[registroNorm(nombre), codigo]));

      const registroCompradores = new Map(REGISTRO_COMPRADORES.map(([nombre, codigo])=>[registroNorm(nombre), codigo]));



      // El diario escribe el comprador de varias formas ("VANTI", "Vanti S.A. ESP", "VANTI SA ESP"): si no

      // coincide tal cual con la Tabla12, se compara sin la forma societaria del final (S.A., S.A.S., E.S.P., BIC, LTDA).

      function registroClaveEmpresa(nombre){

        let clave = registroNorm(nombre).replace(/\./g, '').replace(/[,;]/g, ' ').replace(/\s+/g, ' ').replace(/\bS A S\b/g, 'SAS').replace(/\bS A\b/g, 'SA').replace(/\bE S P\b/g, 'ESP').trim();

        let antes;

        do{ antes = clave; clave = clave.replace(/\s+(SA|SAS|ESP|BIC|LTDA)$/, ''); }while(clave !== antes);

        return clave;

      }

      const registroCompradoresClave = new Map(REGISTRO_COMPRADORES.map(([nombre, codigo])=>[registroClaveEmpresa(nombre), codigo]));

      function registroCodigoComprador(nombre){

        const exacto = registroCompradores.get(registroNorm(nombre));

        return exacto !== undefined ? exacto : registroCompradoresClave.get(registroClaveEmpresa(nombre));

      }

      const registroEsencial = new Map(REGISTRO_ESENCIAL.map(([sector, mercado, codigo])=>[registroNorm(sector) + '|' + registroNorm(mercado), codigo]));



      // El formato no acepta espacios ni caracteres especiales en el contrato (los Excel traen apostrofes).

      function registroContrato(value){

        return String(value ?? '').replace(/[\s'"]/g, '');

      }



      // Numero de Excel o texto con digitos. Vacio = null (va como 0 en el CSV, igual que en el plano).

      function registroNumero(value){

        if(typeof value === 'number') return Number.isFinite(value) ? value : null;

        const digits = String(value ?? '').replace(/\D/g, '');

        return digits ? Number(digits) : null;

      }



      // Las fechas llegan como serial de Excel; se convierten sin pasar por la zona horaria.

      function registroFechaExcel(value){

        if(typeof value === 'number' && value > 20000 && value < 80000){

          const d = XLSX.SSF.parse_date_code(value);

          return `${d.y}-${String(d.m).padStart(2,'0')}-${String(d.d).padStart(2,'0')}`;

        }

        const match = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(String(value ?? '').trim());

        return match ? `${match[1]}-${match[2].padStart(2,'0')}-${match[3].padStart(2,'0')}` : null;

      }



      function registroFechaLocal(date){

        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;

      }



      function registroFechaCorta(iso){

        const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');

        return match ? `${match[3]}/${match[2]}/${match[1]}` : '—';

      }



      function registroEstado(emp){

        if(!registroMemoria[emp]){

          try{ registroMemoria[emp] = JSON.parse(localStorage.getItem('registro_operativo_' + emp) || 'null'); }catch(e){}

          registroMemoria[emp] = registroMemoria[emp] || {};

        }

        return registroMemoria[emp];

      }



      function registroGuardar(emp){

        try{ localStorage.setItem('registro_operativo_' + emp, JSON.stringify(registroMemoria[emp])); }catch(e){}

      }



      function registroLimpiarFila(fila){

        const texto = value=>String(value ?? '').trim();

        return {contrato:texto(fila.contrato), comprador:texto(fila.comprador), punto:texto(fila.punto), mercado:texto(fila.mercado), sector:texto(fila.sector), mbtu:registroNumero(fila.mbtu)};

      }



      // Excel que les envian: en cada hoja busca la fila de encabezados con FECHA, CONTRATO,

      // COMPRADOR, MBTU, PUNTO, MERCADO y SECTOR, sin depender del nombre de la hoja ni del orden.

      // Cada hoja se lee por aparte: el plano sale de UNA sola hoja (la que se elija), porque el

      // Excel puede traer el mismo dia en dos hojas (p. ej. "JUNIO 2025" y "DIC 2026 - 2027") y

      // juntarlas duplicaba las filas y las cantidades.

      function registroLeerHoja(hoja){

        const porFecha = {};

        let columnas = null;

        XLSX.utils.sheet_to_json(hoja, {header:1, raw:true, defval:null}).forEach(fila=>{

            if(!fila) return;

            if(!columnas){

              const h = fila.map(registroNorm);

              const c = {

                fecha: h.indexOf('FECHA'),

                contrato: h.findIndex(v=>v.includes('CONTRATO')),

                comprador: h.findIndex(v=>v.includes('COMPRADOR')),

                mbtu: h.findIndex(v=>v.startsWith('MBTU')),

                punto: h.findIndex(v=>v.startsWith('PUNTO')),

                mercado: h.indexOf('MERCADO'),

                sector: h.indexOf('SECTOR')

              };

              if(Object.values(c).every(i=>i >= 0)) columnas = c;

              return;

            }

            const fecha = registroFechaExcel(fila[columnas.fecha]);

            if(!fecha) return;

            (porFecha[fecha] = porFecha[fecha] || []).push(registroLimpiarFila({

              contrato: fila[columnas.contrato], comprador: fila[columnas.comprador], punto: fila[columnas.punto],

              mercado: fila[columnas.mercado], sector: fila[columnas.sector], mbtu: fila[columnas.mbtu]

            }));

          });

        return columnas ? porFecha : null;

      }



      // Todas las hojas del libro, en su orden: las que no tienen las columnas quedan con porFecha null.

      function registroLeerFuente(wb){

        const hojas = wb.SheetNames.map(nombre=>{

          const porFecha = registroLeerHoja(wb.Sheets[nombre]);

          return {nombre, porFecha, fechas: porFecha ? Object.keys(porFecha).sort() : []};

        });

        if(!hojas.some(hoja=>hoja.porFecha)) throw new Error('no encontré una hoja con las columnas FECHA, CONTRATO, COMPRADOR, MBTU, PUNTO, MERCADO y SECTOR.');

        return hojas;

      }



      // Hoja por defecto: la que tenga la fecha del reporte; si no, la de la fecha mas reciente.

      // Si hay empate, la que este mas a la derecha en el libro (la hoja nueva suele ir al final).

      function registroHojaPorDefecto(hojas, fecha){

        const conDatos = hojas.filter(hoja=>hoja.porFecha && hoja.fechas.length);

        if(!conDatos.length) return hojas.find(hoja=>hoja.porFecha).nombre;

        const conFecha = conDatos.filter(hoja=>hoja.porFecha[fecha]);

        if(conFecha.length) return conFecha[conFecha.length - 1].nombre;

        const ultima = hoja=>hoja.fechas[hoja.fechas.length - 1];

        return conDatos.reduce((mejor, hoja)=>ultima(hoja) >= ultima(mejor) ? hoja : mejor).nombre;

      }



      function registroUsarHoja(fuente, nombre){

        const hoja = fuente.hojas.find(h=>h.nombre === nombre && h.porFecha);

        if(!hoja) return;

        fuente.hoja = hoja.nombre;

        fuente.porFecha = hoja.porFecha;

        fuente.sinFecha = null;

        fuente.resumen = hoja.fechas.length

          ? `Hoja «${hoja.nombre}»: ${hoja.fechas.length} ${hoja.fechas.length === 1 ? 'día' : 'días'}, del ${registroFechaCorta(hoja.fechas[0])} al ${registroFechaCorta(hoja.fechas[hoja.fechas.length - 1])}. Cambia la fecha del reporte para tomar otro día.`

          : `Hoja «${hoja.nombre}»: tiene las columnas pero ninguna fila con fecha.`;

      }



      // Al cambiar la fecha del reporte: si la hoja elegida no tiene ese dia y otra si, se pasa a esa

      // (el Excel de ATK trae una hoja por año). Devuelve true si cambio de hoja.

      function registroHojaParaFecha(fuente, fecha){

        if(!fuente || !fecha || fuente.porFecha[fecha]) return false;

        const nombre = registroHojaPorDefecto(fuente.hojas, fecha);

        const hoja = fuente.hojas.find(h=>h.nombre === nombre);

        if(!hoja || !hoja.porFecha || !hoja.porFecha[fecha]) return false;

        registroUsarHoja(fuente, nombre);

        return true;

      }



      // Fuente nueva a partir del libro, con la hoja por defecto ya elegida (Diario y Planos SEGAS).

      function registroNuevaFuente(nombre, wb, fecha){

        const fuente = {nombre, hojas:registroLeerFuente(wb)};

        registroUsarHoja(fuente, registroHojaPorDefecto(fuente.hojas, fecha));

        return fuente;

      }



      function registroPintarHojas(){

        registroPintarSelectorHojas(registroFuentes[registroEmpresa], 'registro-hoja-campo', 'registro-hoja');

      }



      // Selector "Hoja del Excel" (Diario y Planos SEGAS): todas las hojas; las que no sirven, deshabilitadas.

      function registroPintarSelectorHojas(fuente, campoId, selectId){

        const campo = document.getElementById(campoId);

        const select = document.getElementById(selectId);

        if(!campo || !select) return;

        campo.hidden = !fuente;

        if(!fuente){ select.innerHTML = ''; return; }

        select.innerHTML = fuente.hojas.map(hoja=>{

          const detalle = !hoja.porFecha ? 'sin las columnas del plano'

            : hoja.fechas.length ? `${registroFechaCorta(hoja.fechas[0])} a ${registroFechaCorta(hoja.fechas[hoja.fechas.length - 1])}` : 'sin filas con fecha';

          return `<option value="${htmlEscape(hoja.nombre)}"${hoja.porFecha ? '' : ' disabled'}${hoja.nombre === fuente.hoja ? ' selected' : ''}>${htmlEscape(hoja.nombre.trim())} · ${detalle}</option>`;

        }).join('');

      }



      // Firma de las filas de un dia, para saber si dos hojas traen lo mismo.

      function registroFirma(filas){

        return (filas || []).map(fila=>[registroContrato(fila.contrato), registroCodigoComprador(fila.comprador) ?? registroClaveEmpresa(fila.comprador), registroNorm(fila.punto), registroNorm(fila.mercado), registroNorm(fila.sector), fila.mbtu].join('|')).sort().join('\n');

      }



      // Base de "Cambios frente al dia anterior": el dia anterior mas cercano de la hoja elegida, y solo de

      // ella (si la hoja no tiene un dia anterior, no hay cambios que mostrar; no se mezclan hojas).

      function registroDiaAnterior(fuente, fecha){

        const hoja = fuente.hojas.find(h=>h.nombre === fuente.hoja);

        if(!hoja || !hoja.porFecha) return null;

        const previas = hoja.fechas.filter(f=>f < fecha);

        if(!previas.length) return null;

        const dia = previas[previas.length - 1];

        return {fecha:dia, filas:hoja.porFecha[dia]};

      }



      function registroBuscarPunto(nombre){

        const clave = registroNorm(nombre);

        if(registroPuntos.has(clave)) return registroPuntos.get(clave);

        // "ESTACION ARENOSA 1" (asi viene en el diario) -> el nombre mas largo de la tabla que sea su prefijo

        let mejor = null;

        registroPuntos.forEach((valor, nombreTabla)=>{

          if(clave.startsWith(nombreTabla + ' ') && (!mejor || nombreTabla.length > mejor.nombre.length)) mejor = {nombre:nombreTabla, valor};

        });

        if(mejor) return mejor.valor;

        return registroSnt.get(clave) || null;

      }



      function registroConstruir(filas){

        const registros = new Map();

        const errores = [];

        const nuevos = new Map();

        const lineas = filas.map((fila, index)=>{

          const punto = registroBuscarPunto(fila.punto);

          const mercado = registroNorm(fila.mercado);

          const sector = registroNorm(fila.sector);

          const codigoSector = registroSectores.get(sector);

          const codigoComprador = registroCodigoComprador(fila.comprador);

          const codigoEsencial = registroEsencial.get(sector + '|' + mercado);

          const faltan = [];

          if(!punto) faltan.push(`punto «${fila.punto}»`);

          if(codigoSector === undefined) faltan.push(`sector «${fila.sector}»`);

          if(codigoComprador === undefined) faltan.push(`comprador «${fila.comprador}»`);

          if(mercado !== 'REG' && mercado !== 'NR') faltan.push(`mercado «${fila.mercado}» (debe ser REG o NR)`);

          else if(codigoEsencial === undefined) faltan.push(`demanda esencial de ${fila.sector} ${fila.mercado}`);

          if(faltan.length){

            errores.push(`Fila ${index + 1} · ${registroContrato(fila.contrato) || 'sin contrato'}: falta el código de: ${faltan.join(', ')}.`);

            return null;

          }

          if(punto.snt) nuevos.set(registroNorm(fila.punto), `${fila.punto}: no está en la Tabla10 del plano; lo tomé del catálogo SNT como punto de entrada (código ${punto.codigo}, tramo ${punto.tramo}).`);

          // Proceso 4 (MS PE) reporta el punto de entrada; los demas, el de salida.

          const campos = [punto.proceso, '', '', '', punto.proceso === 4 ? 0 : punto.codigo, punto.proceso === 4 ? punto.codigo : 0, punto.tramo, 0, '', mercado === 'REG' ? 1 : 2, codigoEsencial, codigoSector];

          // CODIGO REGISTRO: un consecutivo por cada combinacion distinta de codigos, en orden de aparicion.

          const clave = campos.join('|');

          if(!registros.has(clave)) registros.set(clave, registros.size + 1);

          return {campos:[...campos, registroContrato(fila.contrato), codigoComprador], registro:registros.get(clave), mbtu:fila.mbtu || 0};

        });

        // CANTIDAD ENTREGADA: suma de todas las filas del mismo registro (como la columna AH del plano).

        const totales = new Map();

        lineas.forEach(linea=>{ if(linea) totales.set(linea.registro, (totales.get(linea.registro) || 0) + linea.mbtu); });

        lineas.forEach(linea=>{ if(linea){ linea.entregada = totales.get(linea.registro); linea.csv = [...linea.campos, linea.entregada, linea.registro]; } });

        // Dos filas con el mismo contrato, comprador y codigos salen iguales en el CSV (la cantidad de cada

        // fila no va, solo la suma del registro) y la plataforma las rechaza por duplicadas. En el Excel solo

        // pasa cuando el dia quedo pegado dos veces, asi que no se deja descargar hasta corregirlo.

        const vistas = new Map();

        const repetidas = [];

        lineas.forEach((linea, index)=>{

          if(!linea) return;

          const clave = linea.csv.join(',');

          if(!vistas.has(clave)){ vistas.set(clave, index); return; }

          linea.repetida = true;

          repetidas.push(`Fila ${index + 1} repite la fila ${vistas.get(clave) + 1} · ${registroContrato(filas[index].contrato) || 'sin contrato'} · ${filas[index].punto}.`);

        });

        return {lineas, errores, repetidas, registros:registros.size, puntosSnt:[...nuevos.values()]};

      }



      function registroTextoCsv(resultado, ext){

        return resultado.lineas.map(linea=>{

          const campos = ext ? [ext.codigo, ext.fecha, ext.operador, ...linea.csv] : linea.csv;

          return campos.map(valor=>valor === null || valor === undefined ? '' : String(valor)).join(',');

        }).join('\r\n') + '\r\n';

      }



      // Compara las filas nuevas con las anteriores para avisar cambios de punto, contratos nuevos y

      // contratos que ya no vienen. Los puntos y los compradores se comparan por sus codigos, no por como se

      // escriben ("VANTI" y "Vanti S.A. ESP" son el mismo comprador).

      function registroCambios(anteriores, nuevas){

        if(!anteriores || !anteriores.length) return [];

        const comprador = fila=>{ const c = registroCodigoComprador(fila.comprador); return c === undefined ? '?' + registroClaveEmpresa(fila.comprador) : String(c); };

        const base = fila=>[registroContrato(fila.contrato), comprador(fila), registroNorm(fila.sector), registroNorm(fila.mercado)].join('|');

        const describir = fila=>`${registroContrato(fila.contrato)} · ${fila.comprador} · ${fila.punto} · ${fila.sector}`;

        const codigos = fila=>{ const p = registroBuscarPunto(fila.punto); return p ? `${p.proceso}/${p.codigo}/${p.tramo}` : '?' + registroNorm(fila.punto); };

        const previas = anteriores.map(fila=>({fila, base:base(fila), codigos:codigos(fila)}));

        const pendientes = [];

        nuevas.forEach(fila=>{

          const i = previas.findIndex(previa=>previa.base === base(fila) && previa.codigos === codigos(fila));

          if(i >= 0) previas.splice(i, 1); else pendientes.push(fila);

        });

        const avisos = [];

        pendientes.forEach(fila=>{

          let i = previas.findIndex(previa=>previa.base === base(fila));

          if(i >= 0){

            const [previa] = previas.splice(i, 1);

            const p = registroBuscarPunto(fila.punto);

            avisos.push(`${registroContrato(fila.contrato)} cambió de punto: ${previa.fila.punto} → ${fila.punto}` + (p ? ` (código ${p.codigo}, tramo ${p.tramo}).` : '.'));

            return;

          }

          // El mismo contrato con otro comprador, mercado o sector: se dice que cambio, en vez de darlo por nuevo y por quitado.

          i = previas.findIndex(previa=>registroContrato(previa.fila.contrato) === registroContrato(fila.contrato));

          if(i < 0){ avisos.push(`Contrato nuevo: ${describir(fila)}.`); return; }

          const [previa] = previas.splice(i, 1);

          const cambios = [];

          if(comprador(previa.fila) !== comprador(fila)) cambios.push(`comprador ${previa.fila.comprador} → ${fila.comprador}`);

          if(registroNorm(previa.fila.mercado) !== registroNorm(fila.mercado)) cambios.push(`mercado ${previa.fila.mercado} → ${fila.mercado}`);

          if(registroNorm(previa.fila.sector) !== registroNorm(fila.sector)) cambios.push(`sector ${previa.fila.sector} → ${fila.sector}`);

          if(previa.codigos !== codigos(fila)) cambios.push(`punto ${previa.fila.punto} → ${fila.punto}`);

          avisos.push(`${registroContrato(fila.contrato)} cambió: ${cambios.join('; ')}.`);

        });

        previas.forEach(({fila})=>avisos.push(`Ya no viene: ${describir(fila)}.`));

        return avisos;

      }



      function registroCargarFecha(){

        const emp = registroEmpresa;

        const fuente = registroFuentes[emp];

        if(!fuente) return;

        if(!registroTomarFecha(fuente, document.getElementById('registro-fecha').value, registroEstado(emp))) return;

        registroGuardar(emp);

        registroPintarTabla();

      }



      function registroPintarTabla(){

        const filas = registroEstado(registroEmpresa).filas || [];

        const tabla = document.getElementById('registro-tabla');

        if(!filas.length){ tabla.innerHTML = ''; return; }

        tabla.innerHTML = '<thead><tr><th>#</th><th>Contrato</th><th>Comprador</th><th>Punto</th><th>Mercado</th><th>Sector</th><th class="num">MBTU</th><th class="num">Reg.</th><th class="num">Entregada</th></tr></thead><tbody>' +

          filas.map((fila, i)=>`<tr id="registro-fila-${i}"><td>${i + 1}</td><td class="contrato">${htmlEscape(registroContrato(fila.contrato))}</td><td>${htmlEscape(fila.comprador)}</td><td>${htmlEscape(fila.punto)}</td><td>${htmlEscape(fila.mercado)}</td><td>${htmlEscape(fila.sector)}</td>` +

            `<td class="num"><input type="text" inputmode="numeric" autocomplete="off" data-fila="${i}" value="${fila.mbtu === null || fila.mbtu === undefined ? '' : fila.mbtu}" aria-label="MBTU fila ${i + 1}" /></td>` +

            `<td class="num" id="registro-reg-${i}">—</td><td class="num" id="registro-ent-${i}">—</td></tr>`).join('') + '</tbody>';

      }



      function registroAviso(tipo, titulo, lista){

        return `<div class="registro-aviso ${tipo}">${htmlEscape(titulo)}${lista && lista.length ? '<ul>' + lista.map(item=>`<li>${htmlEscape(item)}</li>`).join('') + '</ul>' : ''}</div>`;

      }



      // Avisos compartidos por Diario y Planos SEGAS.

      function registroAvisoRepetidas(resultado){

        return registroAviso('error', 'Hay filas repetidas: en el CSV saldrían iguales y la plataforma las rechaza por duplicadas. Adjunta de nuevo el Excel y elige la hoja correcta, o quita la fila repetida del Excel:', resultado.repetidas);

      }



      // Plegable (cerrado por defecto): la lista puede ser larga. "abierto" conserva como lo dejo el usuario.

      function registroAvisoCambios(estado, abierto){

        const titulo = `Cambios frente al ${estado.avisosBase ? registroFechaCorta(estado.avisosBase) : 'día anterior'}` + (estado.avisosHoja ? ` en la hoja «${estado.avisosHoja.trim()}»` : '') + ` (${estado.avisos.length})`;

        return `<details class="registro-aviso info registro-cambios"${abierto ? ' open' : ''}><summary>${htmlEscape(titulo)}</summary><div class="registro-cambios-nota">Los códigos ya quedaron resueltos.</div><ul>${estado.avisos.map(item=>`<li>${htmlEscape(item)}</li>`).join('')}</ul></details>`;

      }



      // Si el aviso de cambios esta desplegado, al repintar los avisos sigue desplegado.

      function registroCambiosAbierto(contenedorId){

        const contenedor = document.getElementById(contenedorId);

        return !!(contenedor && contenedor.querySelector('details.registro-cambios[open]'));

      }



      // Al elegir otra hoja se quitan los cambios de la hoja anterior; si la nueva tiene la fecha, se recalculan con ella.

      function registroLimpiarCambios(estado){

        estado.avisos = [];

        estado.avisosBase = null;

        estado.avisosHoja = null;

      }



      // Hoja sin la fecha del reporte, el mismo dia en otra hoja con datos distintos, o tabla de otra fecha.

      function registroAvisosFuente(fuente, fecha, estado, filas){

        const avisos = [];

        if(fuente && fuente.sinFecha){

          const fechas = Object.keys(fuente.porFecha).sort();

          const otras = fuente.hojas.filter(hoja=>hoja.nombre !== fuente.hoja && hoja.porFecha && hoja.porFecha[fuente.sinFecha]).map(hoja=>`«${hoja.nombre.trim()}»`);

          avisos.push(registroAviso('info', `La hoja «${fuente.hoja.trim()}» no tiene filas del ${registroFechaCorta(fuente.sinFecha)}` + (fechas.length ? ` (la última es del ${registroFechaCorta(fechas[fechas.length - 1])})` : '') + `. La tabla sigue con los datos de ${estado.origen || 'antes'}.` + (otras.length ? ` Ese día sí está en la hoja ${otras.join(', ')}: elígela arriba.` : '')));

          return avisos;

        }

        if(fuente && fecha && fuente.porFecha[fecha]){

          // El mismo dia en otra hoja con datos distintos: se usa solo la elegida, pero hay que saberlo.

          const firma = registroFirma(fuente.porFecha[fecha]);

          const distintas = fuente.hojas.filter(hoja=>hoja.nombre !== fuente.hoja && hoja.porFecha && hoja.porFecha[fecha] && registroFirma(hoja.porFecha[fecha]) !== firma).map(hoja=>`«${hoja.nombre.trim()}» (${hoja.porFecha[fecha].length} filas)`);

          if(distintas.length) avisos.push(registroAviso('info', `Ojo: el ${registroFechaCorta(fecha)} también está en la hoja ${distintas.join(', ')} con datos distintos. Se usa solo la hoja «${fuente.hoja.trim()}»; cámbiala arriba si no es la correcta.`));

        }

        if(filas.length && fecha && estado.fechaDatos && estado.fechaDatos !== fecha){

          avisos.push(registroAviso('info', `Ojo: las cantidades de la tabla son del ${registroFechaCorta(estado.fechaDatos)} y el reporte es del ${registroFechaCorta(fecha)}. Adjunta el Excel del día o digita las cantidades.`));

        }

        return avisos;

      }



      // Pasa a la tabla las filas de la fecha elegida en la hoja elegida. Devuelve false si la hoja no tiene

      // esa fecha (la tabla sigue como estaba). Los cambios se comparan con el dia anterior de la misma hoja.

      function registroTomarFecha(fuente, fecha, estado){

        const filas = fuente.porFecha[fecha];

        if(!filas || !filas.length){ fuente.sinFecha = fecha; return false; }

        fuente.sinFecha = null;

        const anterior = registroDiaAnterior(fuente, fecha);

        estado.avisos = anterior ? registroCambios(anterior.filas, filas) : [];

        estado.avisosBase = anterior ? anterior.fecha : null;

        estado.avisosHoja = anterior ? fuente.hoja : null;

        estado.filas = filas.map(fila=>({...fila}));

        estado.origen = `${fuente.nombre} · hoja «${fuente.hoja.trim()}» · ${registroFechaCorta(fecha)}`;

        estado.fechaDatos = fecha;

        estado.editado = false;

        return true;

      }



      function registroActualizar(){

        const emp = registroEmpresa;

        const estado = registroEstado(emp);

        const filas = estado.filas || [];

        const fecha = document.getElementById('registro-fecha').value;

        const ext = document.getElementById('registro-ext').checked;

        const extCodigo = document.getElementById('registro-ext-codigo').value.trim();

        const extOperador = document.getElementById('registro-ext-operador').value.trim();

        const resultado = filas.length ? registroConstruir(filas) : null;



        filas.forEach((_, i)=>{

          const linea = resultado && resultado.lineas[i];

          const reg = document.getElementById(`registro-reg-${i}`);

          const ent = document.getElementById(`registro-ent-${i}`);

          if(reg) reg.textContent = linea ? linea.registro : '—';

          if(ent) ent.textContent = linea ? nominacionMiles(linea.entregada) : '—';

          const tr = document.getElementById(`registro-fila-${i}`);

          if(tr) tr.classList.toggle('con-error', !!resultado && (!linea || !!linea.repetida));

        });

        const total = filas.reduce((suma, fila)=>suma + (fila.mbtu || 0), 0);

        document.getElementById('registro-totales').innerHTML = filas.length

          ? `<span>Datos: <strong>${htmlEscape(estado.origen || '—')}</strong>${estado.editado ? ' (con cambios a mano)' : ''}</span><span>Filas: <strong>${filas.length}</strong></span><span>Registros: <strong>${resultado ? resultado.registros : '—'}</strong></span><span>Total: <strong>${nominacionMiles(total)}</strong> MBTU</span>`

          : '<span>Todavía no hay cantidades: adjunta el Excel del día.</span>';



        const avisos = [];

        const fuente = registroFuentes[emp];

        const ajenos = filas.filter(fila=>fila.contrato && !registroContrato(fila.contrato).toUpperCase().startsWith(emp + '-'));

        if(!filas.length) avisos.push(registroAviso('error', `Adjunta ${REGISTRO_FUENTE[emp]} para armar el plano.`));

        else if(ajenos.length === filas.length) avisos.push(registroAviso('error', `Este archivo no parece de ${emp}: sus contratos empiezan por ${registroContrato(ajenos[0].contrato).split('-')[0]}-. Adjunta ${REGISTRO_FUENTE[emp]}.`));

        if(resultado && resultado.errores.length) avisos.push(registroAviso('error', 'Estas filas no se pueden armar. Avísanos para agregar el código que falta:', resultado.errores));

        if(resultado && resultado.repetidas.length) avisos.push(registroAvisoRepetidas(resultado));

        if(!fecha) avisos.push(registroAviso('error', 'Falta la fecha del reporte.'));

        if(ext && (!extCodigo || !extOperador)) avisos.push(registroAviso('error', 'Para el extemporáneo faltan el código de registro EXT o el código operador SEGAS.'));

        avisos.push(...registroAvisosFuente(fuente, fecha, estado, filas));

        const vacias = filas.filter(fila=>fila.mbtu === null || fila.mbtu === undefined).length;

        if(vacias) avisos.push(registroAviso('info', `${vacias} ${vacias === 1 ? 'fila no tiene' : 'filas no tienen'} cantidad: van con 0.`));

        if(resultado && resultado.puntosSnt.length) avisos.push(registroAviso('info', 'Puntos nuevos resueltos con el catálogo SNT, revísalos:', resultado.puntosSnt));

        if(estado.avisos && estado.avisos.length) avisos.push(registroAvisoCambios(estado, registroCambiosAbierto('registro-avisos')));

        document.getElementById('registro-avisos').innerHTML = avisos.join('');



        const listo = !!resultado && !resultado.errores.length && !resultado.repetidas.length && ajenos.length < filas.length && !!fecha && (!ext || (extCodigo && extOperador));

        const hoy = registroFechaLocal(new Date()).replace(/-/g, '');

        // Fecha del reporte (D-1) + empresa + REGOP, por ejemplo 20261130_GEAM_REGOP.csv
        const nombre = ext ? `Exportado_${hoy}.csv` : `${(fecha || '').replace(/-/g, '')}_${emp}_REGOP.csv`;

        registroResultado = listo ? {texto: registroTextoCsv(resultado, ext ? {codigo:extCodigo, fecha:fecha.replace(/-/g, '/'), operador:extOperador} : null), nombre} : null;

        document.getElementById('registro-preview-texto').textContent = registroResultado ? registroResultado.texto : '—';

        document.getElementById('registro-archivo').textContent = listo ? nombre : 'CSV';

        document.getElementById('registro-descargar').disabled = !listo;

        document.getElementById('registro-copiar').disabled = !listo;

      }



      function registroMostrar(emp){

        registroEmpresa = emp;

        const estado = registroEstado(emp);

        document.getElementById('registro-titulo').textContent = `Registro operativo · ${emp}`;

        const fuente = registroFuentes[emp];

        document.getElementById('registro-fuente-nombre').textContent = fuente ? fuente.nombre : `Adjunta ${REGISTRO_FUENTE[emp]} — también puedes arrastrarlo aquí`;

        document.getElementById('registro-fuente-estado').textContent = fuente ? fuente.resumen : '';

        document.getElementById('registro-fuente-file').value = '';

        registroPintarHojas();

        const ext = estado.ext || {};

        // Antes ATK traia por defecto el codigo de GEAM: si quedo guardado ese, se cambia por el de ATK.

        const operador = ext.operador && !(emp === 'ATK' && ext.operador === REGISTRO_OPERADOR.GEAM) ? ext.operador : REGISTRO_OPERADOR[emp];

        document.getElementById('registro-ext-codigo').value = ext.codigo ?? '0';

        document.getElementById('registro-ext-operador').value = operador;

        registroPintarTabla();

        registroActualizar();

      }



      async function registroCargarFuente(file){

        const emp = registroEmpresa;

        const status = document.getElementById('registro-fuente-estado');

        status.style.color = '';

        status.textContent = 'Leyendo el Excel...';

        try{

          if(typeof XLSX === 'undefined') throw new Error('no se pudo cargar el lector de Excel.');

          const fuente = registroNuevaFuente(file.name, XLSX.read(await file.arrayBuffer(), {type:'array'}), document.getElementById('registro-fecha').value);

          registroFuentes[emp] = fuente;

          if(registroEmpresa !== emp) return;

          document.getElementById('registro-fuente-nombre').textContent = file.name;

          status.textContent = fuente.resumen;

          registroPintarHojas();

          registroCargarFecha();

          registroActualizar();

        }catch(e){

          status.style.color = 'var(--highlight)';

          status.textContent = 'No se pudo leer el Excel: ' + e.message;

        }

      }



      function registroIniciar(){

        document.getElementById('registro-fecha').value = registroFechaLocal(new Date(Date.now() - 864e5)); // ayer, como la macro

        const input = document.getElementById('registro-fuente-file');

        const drop = document.getElementById('registro-fuente-drop');

        input.addEventListener('change', ()=>{ if(input.files && input.files[0]) registroCargarFuente(input.files[0]); });

        drop.addEventListener('dragover', event=>{ event.preventDefault(); drop.classList.add('dragover'); });

        drop.addEventListener('dragleave', ()=>drop.classList.remove('dragover'));

        drop.addEventListener('drop', event=>{

          const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];

          if(!file) return;

          event.preventDefault();

          drop.classList.remove('dragover');

          input.value = '';

          registroCargarFuente(file);

        });

        document.getElementById('registro-fecha').addEventListener('change', ()=>{

          const fuente = registroFuentes[registroEmpresa];

          if(registroHojaParaFecha(fuente, document.getElementById('registro-fecha').value)){

            registroPintarHojas();

            document.getElementById('registro-fuente-estado').textContent = fuente.resumen;

          }

          registroCargarFecha();

          registroActualizar();

        });

        document.getElementById('registro-hoja').addEventListener('change', event=>{

          const fuente = registroFuentes[registroEmpresa];

          if(!fuente) return;

          registroUsarHoja(fuente, event.target.value);

          document.getElementById('registro-fuente-estado').textContent = fuente.resumen;

          registroLimpiarCambios(registroEstado(registroEmpresa));

          registroGuardar(registroEmpresa);

          registroCargarFecha();

          registroActualizar();

        });

        document.getElementById('registro-tabla').addEventListener('input', event=>{

          const i = Number(event.target.dataset.fila);

          const estado = registroEstado(registroEmpresa);

          if(!estado.filas || !estado.filas[i]) return;

          estado.filas[i].mbtu = registroNumero(event.target.value);

          estado.editado = true;

          estado.fechaDatos = document.getElementById('registro-fecha').value; // lo digitado es de la fecha elegida

          registroGuardar(registroEmpresa);

          registroActualizar();

        });

        document.getElementById('registro-ext').addEventListener('change', event=>{

          document.getElementById('registro-ext-campos').hidden = !event.target.checked;

          registroActualizar();

        });

        ['registro-ext-codigo', 'registro-ext-operador'].forEach(id=>document.getElementById(id).addEventListener('input', ()=>{

          const estado = registroEstado(registroEmpresa);

          estado.ext = {codigo:document.getElementById('registro-ext-codigo').value.trim(), operador:document.getElementById('registro-ext-operador').value.trim()};

          registroGuardar(registroEmpresa);

          registroActualizar();

        }));

        const ver = document.getElementById('registro-ver');

        ver.addEventListener('click', ()=>{

          const preview = document.getElementById('registro-preview');

          preview.hidden = !preview.hidden;

          ver.setAttribute('aria-expanded', String(!preview.hidden));

          ver.textContent = preview.hidden ? 'Ver CSV ▾' : 'Ocultar CSV ▴';

        });

        document.getElementById('registro-descargar').addEventListener('click', ()=>{

          if(!registroResultado) return;

          downloadBlob(new Blob([registroResultado.texto], {type:'text/csv'}), registroResultado.nombre);

          flash(document.getElementById('registro-estado'), 'Descargado: ' + registroResultado.nombre);

        });

        document.getElementById('registro-copiar').addEventListener('click', async ()=>{

          if(!registroResultado) return;

          const boton = document.getElementById('registro-copiar');

          const ok = await copyTextToClipboard(registroResultado.texto);

          flash(document.getElementById('registro-estado'), ok ? 'CSV copiado.' : 'No se pudo copiar.', ok ? 'ok' : 'error');

          if(!ok) return;

          clearTimeout(boton._copiadoTimer);

          boton.classList.add('copiado');

          boton._copiadoTimer = setTimeout(()=>boton.classList.remove('copiado'), 2500);

        });

      }

