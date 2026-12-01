// Archivos planos · Planos TGI (nominación mensual de compra y venta).
      // =========================================================================
      // HERRAMIENTA: PLANOS TGI (NOMINACION MENSUAL DE COMPRA Y VENTA)
      // =========================================================================
      
const TGI_POINTS = [{"name":"APIAY","code":"APIAY"},{"name":"APIAY PRODUCCION","code":15},{"name":"ARMENIA","code":"ARMENIA"},{"name":"BALLENA","code":19},{"name":"BARRANCABERMEJA","code":"BARRANCABERMEJA"},{"name":"BOQUERON","code":837},{"name":"BRISAS DE BOLIVAR R","code":345},{"name":"CALDAS VIEJO","code":694},{"name":"CAMPO CORRALES","code":820},{"name":"CANTAGALLO R","code":346},{"name":"CARAMELO","code":811},{"name":"CENTAUROS_I","code":"CENTAUROS_I"},{"name":"COGASEN SALDOS POSITIVOS","code":"PERFIL TEMPORAL RECIBO PARA COGASEN MANEJO SALDOS CONGELADOS"},{"name":"COGUA","code":"COGUA"},{"name":"CUPIAGUA","code":713},{"name":"CUPIAGUA LLANOS","code":"713A"},{"name":"CUSIANA INTERIOR","code":347},{"name":"CUSIANA LLANOS","code":85},{"name":"DINA","code":423},{"name":"EL PORVENIR","code":"EL PORVENIR"},{"name":"GBS_F","code":"GBS_F"},{"name":"GBS_I","code":"GBS_I"},{"name":"GCARIBE CAMPOS MENORES","code":830},{"name":"GUALANDAY","code":"GUALANDAY"},{"name":"HEGA - YONDO R","code":"HEGA - YONDO R"},{"name":"KM 8 R","code":348},{"name":"LA BELLEZA","code":"LA BELLEZA"},{"name":"MARIA CONCHITA","code":967},{"name":"MARIQUITA","code":"MARIQUITA"},{"name":"MONTAÑUELO","code":207},{"name":"NEIVA","code":"NEIVA"},{"name":"OCOA_F","code":"OCOA_F"},{"name":"PALAGUA","code":889},{"name":"PEREIRA","code":"PEREIRA"},{"name":"PLAYA ROJA","code":476},{"name":"PROMIGAS_R","code":1013},{"name":"PROMIORIENTE_R","code":979},{"name":"PUENTE SOGAMOSO R","code":350},{"name":"PUERTO WILCHES R","code":349},{"name":"PUNTO VIRTUAL TGI","code":"PUNTO VIRTUAL TGI"},{"name":"SABANA_F","code":"SABANA_F"},{"name":"SAN PABLO R","code":351},{"name":"SEBASTOPOL","code":"SEBASTOPOL"},{"name":"SERAFIN","code":686},{"name":"TOQUITOQUI","code":421},{"name":"VASCONIA","code":"VASCONIA"},{"name":"YONDO R","code":353},{"name":"YOPAL","code":322}];
const TGI_PARTIES = [{"name":"A & A ENERGY S.A.S.","code":1},{"name":"ALCANOS DE COLOMBIA S.A. ESP.","code":2},{"name":"CELSIA COLOMBIA SA ESP","code":97},{"name":"CEMEX COLOMBIA S.A","code":3},{"name":"CENIT TRANSPORTEYLOGÍSTICA DE HIDROCARBUROS S.A.S","code":4},{"name":"CEOGAS ENERGIA  SAS ESP","code":5},{"name":"CHEVRON","code":6},{"name":"CHIPALO ENERGY TRADING SAS","code":7},{"name":"CIAZ SAS ESP","code":135},{"name":"CNE OIL & GAS SAS","code":96},{"name":"COENGENERGY SAS ESP","code":9},{"name":"COGASEN SAS ESP","code":10},{"name":"COINOGAS S.A. E.S.P.","code":90},{"name":"COLINVERSIONES S.A. E.S.P.","code":11},{"name":"COMBUSTIBLES UNIGAS S.A.S","code":89},{"name":"COMBUSTIBLES Y GASES S.A.","code":12},{"name":"COMPAÑÍA DE COMBUSTIBLES DE COLOMBIA LTDA.","code":14},{"name":"DINAGAS S.A. E.S.P.","code":17},{"name":"E2 ENERGIA EFICIENTE","code":19},{"name":"ECOPETROL S.A.","code":20},{"name":"EDALGAS S.A. E.S.P.","code":21},{"name":"EFIGAS GAS NATURAL S.A. E.S.P.","code":22},{"name":"EMPRESA DE ENERGÍA DEL CASANARE","code":25},{"name":"EMPRESA INTEGRAL DE SERVICIOS OP&S CONSTRUCCIONES","code":27},{"name":"EMPRESAS PÚBLICAS DE MEDELLÍN DISTRIBUIDOR","code":28},{"name":"ENEL COLOMBIA S.A. E.S.P","code":24},{"name":"ENERGY TRANSITIONS S.A.S. ESP","code":94},{"name":"EQUION ENERGÍA","code":30},{"name":"ESPIGAS S.A. E.S.P.","code":31},{"name":"FERTILIZANTES COLOMBIANOS S.A.","code":32},{"name":"FRONTERA ENERGY COLOMBIA","code":99},{"name":"GAS NATURAL CUNDIBOYACENSE S.A. E.S.P.","code":37},{"name":"GAS NATURAL DEL CESAR","code":39},{"name":"GASES ANDINOS DE COLOMBIA S.A.S E.S.P","code":95},{"name":"GASES DE LA GUAJIRA","code":41},{"name":"GASES DE OCCIDENTE S.A.","code":42},{"name":"GASES DEL CARIBE","code":43},{"name":"GASES DEL CUSIANA","code":44},{"name":"GASES DEL LLANO","code":45},{"name":"GASES DEL ORIENTE SA ESP","code":137},{"name":"GASORIENTE S.A. E.S.P.","code":46},{"name":"GEAM ENERGY","code":107},{"name":"GECELCA SA ESP","code":48},{"name":"GIGAS ENERGY","code":93},{"name":"GNI GAS NATURAL INDUSTRIAL DE COLOMBIA S.A. ESP","code":49},{"name":"GRUPO ENERGETICO S.A. E.S.P.","code":112},{"name":"HEGA SA ESP","code":50},{"name":"HOCOL S.A.","code":52},{"name":"HOLYGAS SA ESP","code":134},{"name":"INGENIERÍA Y SERVICIOS S.A. ESP – INS S.A. ESP","code":53},{"name":"INTERNATIONAL OIL GAS S.A. E.S.P.","code":111},{"name":"ISAGEN S.A.","code":54},{"name":"KMS ENERJI SUCURSAL COLOMBIA","code":115},{"name":"KRONOS ENERGY S.A.S E.S.P","code":152},{"name":"LEWIS ENERGY COLOMBIA INC","code":56},{"name":"LUMINA ENERGY SA ESP","code":98},{"name":"MADIGAS INGENIEROS S.A. E.S.P.","code":57},{"name":"MANSAROVAR ENERGY COLOMBIA LTD.","code":58},{"name":"MARIA CONCHITA GAS SAS","code":138},{"name":"MAXENERGETICOS SAS ESP","code":101},{"name":"MC2 SOCIEDAD POR ACCIONES SIMPLIFICADA","code":59},{"name":"MERILECTRICA","code":60},{"name":"METROGAS DE COLOMBIA S.A. E.S.P.","code":61},{"name":"NIKOIL ENERGY CORP","code":63},{"name":"OPERACIÓN ENERGIA Y GAS S.A.S. ESP","code":139},{"name":"ORGANIZACION TERPEL S.A.","code":64},{"name":"PAREX RESOURCES COLOMBIA LTD SUCURSAL","code":106},{"name":"PBI S.A.S E.S.P.","code":87},{"name":"PERENCO COLOMBIA LTD.","code":65},{"name":"PETROMIL GAS SA ESP","code":68},{"name":"PLEXA S.A. E.S.P.","code":69},{"name":"PLUS  EMPRESA DE SERVICIOS PÚBLICOS DOMICILIARIOS DE GAS","code":109},{"name":"PRIME TERMOFLORES S.A.S. E.S.P.","code":136},{"name":"PROGASUR SA","code":113},{"name":"PROMESA S.A. E.S.P.","code":70},{"name":"PROMIGAS S.A. E.S.P.","code":103},{"name":"PROMIORIENTE SA ESP","code":92},{"name":"PROVISERVICIOS S.A. E.S.P.","code":71},{"name":"SERVIGAS S.A. E.S.P.","code":72},{"name":"SERVINGAS S.A. E.S.P.","code":73},{"name":"SIMER COLOMBIA S.A.S E.S.P","code":75},{"name":"SINERGAS S.A.S. E.S.P","code":76},{"name":"SURCOLOMBIANA DE GAS S.A. ESP - SURGAS","code":78},{"name":"SURTIGAS SA ESP","code":86},{"name":"TERMOBARRANQUILLA S.A. E.S.P.","code":91},{"name":"TERMOEMCALI S.A. E.S.P.","code":79},{"name":"TERMOVALLE S.A. ESP","code":81},{"name":"TERPEL ENERGIA SAS ESP","code":82},{"name":"TGI S.A ESP","code":"TGI"},{"name":"TRANSOCCIDENTE S.A. E.S.P.","code":102},{"name":"TRANSPORTADORA DE METANO E.S.P S.A","code":104},{"name":"TRANSPORTADORA ELECTRICA DEL CARIBE S.A.S ESP","code":117},{"name":"TURGAS","code":83},{"name":"UNIFUND","code":84},{"name":"VANTI SA ESP","code":40},{"name":"VANTI SOLUCIONES SAS","code":116},{"name":"VERA GAS S.A.S. E.S.P","code":110},{"name":"VP GAS SAS E.S.P.","code":118},{"name":"VP INGENERGIA S.A.S. E.S.P","code":108},{"name":"WATTLE PETROLEUM COMPANY","code":100},{"name":"YARA COLOMBIA S.A.S.","code":88},{"name":"YAVEGAS S.A E.S.P","code":105}];
const TGI_TEMPLATE_ROWS = [
  {
    "tipo": "Compra",
    "punto": "CUSIANA INTERIOR",
    "comprador": "GEAM ENERGY",
    "vendedor": "KRONOS ENERGY S.A.S E.S.P",
    "qty": 2699,
    "unit": "MBTU"
  },
  {
    "tipo": "Compra",
    "punto": "CUSIANA INTERIOR",
    "comprador": "GEAM ENERGY",
    "vendedor": "GASES DE LA GUAJIRA",
    "qty": 944,
    "unit": "MBTU"
  },
  {
    "tipo": "Compra",
    "punto": "CUSIANA INTERIOR",
    "comprador": "GEAM ENERGY",
    "vendedor": "ENEL COLOMBIA S.A. E.S.P",
    "qty": 139,
    "unit": "MBTU"
  },
  {
    "tipo": "Compra",
    "punto": "CUSIANA INTERIOR",
    "comprador": "GEAM ENERGY",
    "vendedor": "GASES DEL CARIBE",
    "qty": 2446,
    "unit": "MBTU"
  },
  {
    "tipo": "Compra",
    "punto": "CUSIANA INTERIOR",
    "comprador": "GEAM ENERGY",
    "vendedor": "ECOPETROL S.A.",
    "qty": 944,
    "unit": "MBTU"
  },
  {
    "tipo": "Venta",
    "punto": "CUSIANA INTERIOR",
    "comprador": "EFIGAS GAS NATURAL S.A. E.S.P.",
    "vendedor": "GEAM ENERGY",
    "qty": 7172,
    "unit": "MBTU"
  },
  {
    "tipo": "Compra",
    "punto": "MARIA CONCHITA",
    "comprador": "GEAM ENERGY",
    "vendedor": "KMS ENERJI SUCURSAL COLOMBIA",
    "qty": 1200,
    "unit": "MBTU"
  },
  {
    "tipo": "Venta",
    "punto": "MARIA CONCHITA",
    "comprador": "EMPRESAS PÚBLICAS DE MEDELLÍN DISTRIBUIDOR",
    "vendedor": "GEAM ENERGY",
    "qty": 1200,
    "unit": "MBTU"
  },
  {
    "tipo": "Compra",
    "punto": "BALLENA",
    "comprador": "GEAM ENERGY",
    "vendedor": "HOCOL S.A.",
    "qty": 1466,
    "unit": "MBTU"
  },
  {
    "tipo": "Venta",
    "punto": "BALLENA",
    "comprador": "VANTI SA ESP",
    "vendedor": "GEAM ENERGY",
    "qty": 0,
    "unit": "MBTU"
  },
  {
    "tipo": "Venta",
    "punto": "BALLENA",
    "comprador": "EFIGAS GAS NATURAL S.A. E.S.P.",
    "vendedor": "GEAM ENERGY",
    "qty": 1466,
    "unit": "MBTU"
  }
];


      const TGI_POINTS_MAP = new Map(TGI_POINTS.map(p => [String(p.name).trim().toUpperCase(), p.code]));
      const TGI_PARTIES_MAP = new Map(TGI_PARTIES.map(p => [String(p.name).trim().toUpperCase(), p.code]));

      let tgiRows = []; // Inicia vacío tal como se solicitó
      let tgiResultadoCsv = null;

      function tgiIniciar(){
        const now = new Date();
        const selMes = document.getElementById('tgi-mes');
        const inputAno = document.getElementById('tgi-ano');
        if(selMes) selMes.value = String(now.getMonth() + 1);
        if(inputAno) inputAno.value = String(now.getFullYear());
        tgiPintarTabla();
        tgiActualizarCalculos();
      }

      function tgiCargarPlantilla(){
        tgiRows = JSON.parse(JSON.stringify(TGI_TEMPLATE_ROWS));
        tgiPintarTabla();
        tgiActualizarCalculos();
        flash(document.getElementById('tgi-status-hint'), 'Plantilla base cargada (11 transacciones).', 'ok');
      }

      function tgiLimpiarTabla(){
        tgiRows = [];
        tgiResultadoCsv = null;
        tgiPintarTabla();
        tgiActualizarCalculos();
        const prevBox = document.getElementById('tgi-preview-box');
        if(prevBox) prevBox.hidden = true;
        const btnVer = document.getElementById('btn-tgi-ver-csv');
        if(btnVer) btnVer.textContent = 'Ver CSV ▾';
        document.getElementById('btn-tgi-copiar-csv').disabled = true;
        document.getElementById('btn-tgi-descargar-csv').disabled = true;
        flash(document.getElementById('tgi-status-hint'), 'Tabla de transacciones vaciada.', 'info');
      }

      function tgiAgregarFila(){
        tgiRows.push({
          tipo: 'Compra',
          punto: TGI_POINTS[0] ? TGI_POINTS[0].name : '',
          comprador: 'GEAM ENERGY',
          vendedor: '',
          qty: 0,
          unit: 'MBTU'
        });
        tgiPintarTabla();
        tgiActualizarCalculos();
      }

      function tgiEliminarFila(index){
        tgiRows.splice(index, 1);
        tgiPintarTabla();
        tgiActualizarCalculos();
      }

      function tgiValidarFila(row){
        if(!row.tipo) return { valido: false, msj: 'Falta tipo' };
        if(!row.punto) return { valido: false, msj: 'Falta punto' };
        if(!row.comprador) return { valido: false, msj: 'Falta comprador' };
        if(!row.vendedor) return { valido: false, msj: 'Falta vendedor' };
        if(row.tipo === 'Compra' && row.comprador.trim().toUpperCase() !== 'GEAM ENERGY'){
          return { valido: false, msj: 'En Compra el comprador debe ser GEAM ENERGY' };
        }
        if(row.tipo === 'Venta' && row.vendedor.trim().toUpperCase() !== 'GEAM ENERGY'){
          return { valido: false, msj: 'En Venta el vendedor debe ser GEAM ENERGY' };
        }
        return { valido: true, msj: 'OK' };
      }

      function tgiPintarTabla(){
        const tbody = document.getElementById('tgi-tabla-body');
        const emptyMsg = document.getElementById('tgi-empty-msg');
        if(!tbody) return;

        if(!tgiRows.length){
          tbody.innerHTML = '';
          if(emptyMsg) emptyMsg.hidden = false;
          return;
        }

        if(emptyMsg) emptyMsg.hidden = true;

        const optionsPuntos = TGI_POINTS.map(p => '<option value="' + htmlEscape(p.name) + '">' + htmlEscape(p.name) + '</option>').join('');
        const optionsParties = TGI_PARTIES.map(p => '<option value="' + htmlEscape(p.name) + '">' + htmlEscape(p.name) + '</option>').join('');

        tbody.innerHTML = tgiRows.map((row, i) => {
          const codPunto = TGI_POINTS_MAP.get(String(row.punto || '').trim().toUpperCase()) ?? '—';
          const codComp = TGI_PARTIES_MAP.get(String(row.comprador || '').trim().toUpperCase()) ?? '—';
          const codVend = TGI_PARTIES_MAP.get(String(row.vendedor || '').trim().toUpperCase()) ?? '—';
          const val = tgiValidarFila(row);
          const trClass = val.valido ? '' : 'con-error';

          return '<tr class="' + trClass + '" id="tgi-fila-' + i + '">' +
            '<td style="text-align:center;font-weight:600;color:#64748b">' + (i + 1) + '</td>' +
            '<td>' +
              '<select onchange="tgiCambiarTipo(' + i + ', this.value)" style="width:100%;padding:5px 8px;border:1px solid #cbd5e1;border-radius:4px;font-weight:600;background:#fff">' +
                '<option value="Compra"' + (row.tipo === 'Compra' ? ' selected' : '') + '>Compra</option>' +
                '<option value="Venta"' + (row.tipo === 'Venta' ? ' selected' : '') + '>Venta</option>' +
              '</select>' +
            '</td>' +
            '<td>' +
              '<select onchange="tgiCambiarPunto(' + i + ', this.value)" style="width:100%;max-width:200px;padding:5px 8px;border:1px solid #cbd5e1;border-radius:4px;background:#fff">' +
                TGI_POINTS.map(p => '<option value="' + htmlEscape(p.name) + '"' + (p.name === row.punto ? ' selected' : '') + '>' + htmlEscape(p.name) + '</option>').join('') +
              '</select>' +
            '</td>' +
            '<td style="text-align:center"><span style="display:inline-block;padding:2px 8px;border-radius:12px;background:#f1f5f9;font-weight:700;font-size:12px;color:#0b2340">' + htmlEscape(codPunto) + '</span></td>' +
            '<td>' +
              '<select onchange="tgiCambiarComprador(' + i + ', this.value)" style="width:100%;max-width:210px;padding:5px 8px;border:1px solid #cbd5e1;border-radius:4px;background:#fff">' +
                TGI_PARTIES.map(p => '<option value="' + htmlEscape(p.name) + '"' + (p.name === row.comprador ? ' selected' : '') + '>' + htmlEscape(p.name) + '</option>').join('') +
              '</select>' +
            '</td>' +
            '<td style="text-align:center"><span style="display:inline-block;padding:2px 8px;border-radius:12px;background:#f1f5f9;font-weight:700;font-size:12px;color:#0b2340">' + htmlEscape(codComp) + '</span></td>' +
            '<td>' +
              '<select onchange="tgiCambiarVendedor(' + i + ', this.value)" style="width:100%;max-width:210px;padding:5px 8px;border:1px solid #cbd5e1;border-radius:4px;background:#fff">' +
                TGI_PARTIES.map(p => '<option value="' + htmlEscape(p.name) + '"' + (p.name === row.vendedor ? ' selected' : '') + '>' + htmlEscape(p.name) + '</option>').join('') +
              '</select>' +
            '</td>' +
            '<td style="text-align:center"><span style="display:inline-block;padding:2px 8px;border-radius:12px;background:#f1f5f9;font-weight:700;font-size:12px;color:#0b2340">' + htmlEscape(codVend) + '</span></td>' +
            '<td style="text-align:right">' +
              '<input type="number" step="any" min="0" value="' + (row.qty ?? 0) + '" oninput="tgiCambiarQty(' + i + ', this.value)" style="width:100px;padding:5px 8px;text-align:right;border:1px solid #cbd5e1;border-radius:4px" />' +
            '</td>' +
            '<td style="text-align:center;font-weight:600;color:#64748b">' + htmlEscape(row.unit || 'MBTU') + '</td>' +
            '<td style="text-align:center">' +
              (val.valido
                ? '<span style="color:#16a34a;font-weight:700;font-size:12px" title="Válido">✓ OK</span>'
                : '<span style="color:#dc2626;font-weight:700;font-size:11px" title="' + htmlEscape(val.msj) + '">⚠️ Error</span>') +
            '</td>' +
            '<td style="text-align:center">' +
              '<button type="button" onclick="tgiEliminarFila(' + i + ')" style="background:none;border:none;cursor:pointer;color:#94a3b8;font-size:15px;padding:4px" title="Eliminar fila">🗑️</button>' +
            '</td>' +
          '</tr>';
        }).join('');
      }

      function tgiCambiarTipo(index, tipo){
        if(!tgiRows[index]) return;
        tgiRows[index].tipo = tipo;
        if(tipo === 'Compra'){
          tgiRows[index].comprador = 'GEAM ENERGY';
        } else if(tipo === 'Venta'){
          tgiRows[index].vendedor = 'GEAM ENERGY';
        }
        tgiPintarTabla();
        tgiActualizarCalculos();
      }

      function tgiCambiarPunto(index, punto){
        if(!tgiRows[index]) return;
        tgiRows[index].punto = punto;
        tgiPintarTabla();
        tgiActualizarCalculos();
      }

      function tgiCambiarComprador(index, comprador){
        if(!tgiRows[index]) return;
        tgiRows[index].comprador = comprador;
        tgiPintarTabla();
        tgiActualizarCalculos();
      }

      function tgiCambiarVendedor(index, vendedor){
        if(!tgiRows[index]) return;
        tgiRows[index].vendedor = vendedor;
        tgiPintarTabla();
        tgiActualizarCalculos();
      }

      function tgiCambiarQty(index, qty){
        if(!tgiRows[index]) return;
        tgiRows[index].qty = parseFloat(qty) || 0;
        tgiActualizarCalculos();
      }

      function tgiActualizarCalculos(){
        const selMes = document.getElementById('tgi-mes');
        const inputAno = document.getElementById('tgi-ano');
        if(!selMes || !inputAno) return;

        const mes = parseInt(selMes.value, 10);
        const ano = parseInt(inputAno.value, 10);
        const diasDelMes = new Date(ano, mes, 0).getDate();

        const numReg = tgiRows.length;
        const celdasTnc = numReg * diasDelMes;

        let volCompra = 0;
        let volVenta = 0;
        tgiRows.forEach(r => {
          const q = Number(r.qty) || 0;
          if(r.tipo === 'Compra') volCompra += q;
          else if(r.tipo === 'Venta') volVenta += q;
        });

        const elDias = document.getElementById('tgi-dias-mes');
        const elNumReg = document.getElementById('tgi-num-registros');
        const elCeldas = document.getElementById('tgi-celdas-tnc');
        const elVolComp = document.getElementById('tgi-vol-compra');
        const elVolVent = document.getElementById('tgi-vol-venta');

        if(elDias) elDias.textContent = diasDelMes;
        if(elNumReg) elNumReg.textContent = numReg;
        if(elCeldas) elCeldas.textContent = celdasTnc;
        if(elVolComp) elVolComp.textContent = nominacionMiles(volCompra) + ' MBTU';
        if(elVolVent) elVolVent.textContent = nominacionMiles(volVenta) + ' MBTU';

        // Deshabilitar botones de exportar si cambia la tabla o período
        tgiResultadoCsv = null;
        const btnCop = document.getElementById('btn-tgi-copiar-csv');
        const btnDesc = document.getElementById('btn-tgi-descargar-csv');
        if(btnCop) btnCop.disabled = true;
        if(btnDesc) btnDesc.disabled = true;

        const resumen = document.getElementById('tgi-plano-resumen');
        if(resumen){
          resumen.innerHTML = numReg
            ? ('Hay <strong>' + numReg + '</strong> transacciones listas para generar <strong>' + celdasTnc + '</strong> líneas del mes (' + diasDelMes + ' días). Haz clic en <strong>"Crear Nominación"</strong>.')
            : 'La tabla está vacía. Agrega transacciones o carga la plantilla para comenzar.';
        }
      }

      function tgiCrearNominacion(){
        if(!tgiRows.length){
          alert('No hay transacciones en la tabla para generar la nominación.');
          return;
        }

        // Validar transacciones
        const errores = [];
        tgiRows.forEach((row, i) => {
          const val = tgiValidarFila(row);
          if(!val.valido) errores.push('Fila ' + (i + 1) + ': ' + val.msj);
        });

        const avisosEl = document.getElementById('tgi-avisos');
        if(errores.length){
          if(avisosEl) avisosEl.innerHTML = '<div class="registro-aviso error">Corrige los siguientes errores antes de generar el plano:<ul>' + errores.map(e => '<li>' + htmlEscape(e) + '</li>').join('') + '</ul></div>';
          return;
        } else {
          if(avisosEl) avisosEl.innerHTML = '';
        }

        const selMes = document.getElementById('tgi-mes');
        const inputAno = document.getElementById('tgi-ano');
        const mes = parseInt(selMes.value, 10);
        const ano = parseInt(inputAno.value, 10);
        const diasDelMes = new Date(ano, mes, 0).getDate();

        const lineasCsv = [];
        // Header
        const header = 'ENTRY;Supply point code;Supply point;Start Date;End Date;Type of transaction code;Type of transaction;Seller code;Seller Name;Buyer code;Buyer name;Quantity;Unit';
        lineasCsv.push(header);

        // Iterar cada transacción y luego cada día del mes (exacto como la macro de Excel)
        tgiRows.forEach(row => {
          const puntoCode = TGI_POINTS_MAP.get(String(row.punto || '').trim().toUpperCase()) ?? '';
          const compCode = TGI_PARTIES_MAP.get(String(row.comprador || '').trim().toUpperCase()) ?? '';
          const vendCode = TGI_PARTIES_MAP.get(String(row.vendedor || '').trim().toUpperCase()) ?? '';
          const transCode = (row.tipo === 'Compra' ? 'TRNTP_PURCH' : 'TRNTP_SELL');

          for(let dia = 1; dia <= diasDelMes; dia++){
            const dd = String(dia).padStart(2, '0');
            const mm = String(mes).padStart(2, '0');
            const fechaStr = dd + '/' + mm + '/' + ano;

            const campos = [
              'ENTRY',
              puntoCode,
              row.punto,
              fechaStr,
              fechaStr,
              transCode,
              row.tipo,
              vendCode,
              row.vendedor,
              compCode,
              row.comprador,
              row.qty,
              'Mbtu'
            ];
            lineasCsv.push(campos.join(';'));
          }
        });

        const textoFinal = lineasCsv.join('\r\n') + '\r\n';
        const totalLineasGeneradas = lineasCsv.length - 1;

        tgiResultadoCsv = {
          texto: textoFinal,
          total: totalLineasGeneradas,
          nombre: 'TGI_Complete.csv'
        };

        const prevText = document.getElementById('tgi-preview-text');
        if(prevText){
          // Mostrar las primeras 30 líneas en el preview
          const previewLineas = lineasCsv.slice(0, 31).join('\n');
          prevText.textContent = previewLineas + (lineasCsv.length > 31 ? ('\n... (' + (lineasCsv.length - 31) + ' líneas adicionales en el archivo completo)') : '');
        }

        const prevBox = document.getElementById('tgi-preview-box');
        if(prevBox) prevBox.hidden = false;
        const btnVer = document.getElementById('btn-tgi-ver-csv');
        if(btnVer) btnVer.textContent = 'Ocultar CSV ▴';

        document.getElementById('btn-tgi-copiar-csv').disabled = false;
        document.getElementById('btn-tgi-descargar-csv').disabled = false;

        const resumen = document.getElementById('tgi-plano-resumen');
        if(resumen){
          resumen.innerHTML = '<span style="color:#0f766e;font-weight:700">✓ Nominación generada con éxito:</span> <strong>' + totalLineasGeneradas + '</strong> registros creados (' + tgiRows.length + ' transacciones × ' + diasDelMes + ' días). Listo para descargar.';
        }

        flash(document.getElementById('tgi-status-hint'), 'Nominación completa generada: ' + totalLineasGeneradas + ' registros.', 'ok');
      }

      function tgiTogglePreview(){
        const prevBox = document.getElementById('tgi-preview-box');
        const btnVer = document.getElementById('btn-tgi-ver-csv');
        if(!prevBox) return;
        prevBox.hidden = !prevBox.hidden;
        if(btnVer) btnVer.textContent = prevBox.hidden ? 'Ver CSV ▾' : 'Ocultar CSV ▴';
      }

      function tgiCopiarCsv(){
        if(!tgiResultadoCsv) return;
        copyTextToClipboard(tgiResultadoCsv.texto).then(ok => {
          const btn = document.getElementById('btn-tgi-copiar-csv');
          flash(document.getElementById('tgi-status-hint'), ok ? 'Plano CSV copiado al portapapeles.' : 'No se pudo copiar.', ok ? 'ok' : 'error');
          if(ok && btn){
            clearTimeout(btn._copiadoTimer);
            btn.classList.add('copiado');
            btn._copiadoTimer = setTimeout(() => btn.classList.remove('copiado'), 2500);
          }
        });
      }

      function tgiDescargarCsv(){
        if(!tgiResultadoCsv) return;
        downloadBlob(new Blob([tgiResultadoCsv.texto], {type: 'text/csv;charset=utf-8;'}), tgiResultadoCsv.nombre);
        flash(document.getElementById('tgi-status-hint'), 'Descargado: ' + tgiResultadoCsv.nombre, 'ok');
      }

