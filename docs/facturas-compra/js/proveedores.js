// ============================================================================
// FACTURAS COMPRA · Patrones de cada proveedor
// Lo que se aprendió al conciliar las facturas de compra de 2026:
// cómo se reconoce cada empresa en el PDF, cómo viene el número de la factura
// y cómo se escribe ese número en los Excel (FACT COMPRA y PR PAGOS).
// ============================================================================

// nombre: como está en la columna CLIENTE de FACT COMPRA y PROVEEDOR de PR PAGOS.
// reconocer: texto que identifica a la empresa en el PDF (se busca sin espacios).
// numero: expresiones que capturan el número en el PDF (texto sin espacios y en mayúsculas).
// formato: cómo se escribe el número en el Excel a partir de lo capturado.
// enPrPagos: false = la empresa no se registra en FACTURAS PR PAGOS.
// concepto: concepto más usado, para proponer filas nuevas.
const PROVEEDORES = [
  {
    clave: 'CNE', nombre: 'CNE OIL & GAS S.A.S', reconocer: /CNEOIL|CANACOL|900713658/,
    numero: [/CNEG[\-\.]?(\d{4})/], formato: m => `CNEG-${m[1]}`,
    concepto: 'SUMINISTRO GAS NATURAL'
  },
  {
    clave: 'HOCOL', nombre: 'HOCOL S.A ', reconocer: /HOCOL/,
    numero: [/VENTAN[O°º]?\.?(\d{5})(?!\d)/, /FACTURAELECTRONICADEVENTA\D{0,40}?(\d{5})(?!\d)/], formato: m => `FC-${m[1]}`,
    concepto: 'CH - SUMINISTRO DE GAS FIRME AL 95% CF95'
  },
  {
    clave: 'KRONOS', nombre: 'KRONOS ENERGY S.A. E.S.P', reconocer: /KRONOS/,
    numero: [/FACTURADEVENTA:?KE[\-]?(\d{4})/, /(?<![A-Z])KE[\-]?(\d{4})(?!\d)/], formato: m => `KE-${m[1]}`,
    concepto: 'SUMINISTRO GAS NATURAL'
  },
  {
    clave: 'ECOPETROL', nombre: 'ECOPETROL S.A', reconocer: /ECOPETROL/,
    numero: [/(?<!\d)(97\d{7})(?!\d)/], formato: m => `RS-${m[1]}`,
    concepto: 'GAS CUSIANA 50'
  },
  {
    clave: 'GUAJIRA', nombre: 'GASES DE LA GUAJIRA S.A E.S.P', reconocer: /GUAJIRA|FRGG/,
    numero: [/FRGG[\-]?(\d{7})(?!\d)/], formato: m => `FRGG-${m[1]}`,
    concepto: 'SUMINISTRO GAS NATURAL'
  },
  {
    clave: 'GASCARIBE', nombre: 'GASES DEL CARIBE S.A E.S.P', reconocer: /GASESDELCARIBE|GASCARIBE|GCFR/,
    numero: [/GCFR[\-]?(\d{8})(?!\d)/], formato: m => `GCFR-${m[1]}`,
    concepto: 'SUMINISTRO GAS NATURAL'
  },
  {
    clave: 'SURTIGAS', nombre: 'SURTIGAS - SURTIDORA DE GAS DEL CARIBE S.A.E.S.P', reconocer: /SURTIGAS|SURTIDORA/,
    numero: [/NOTA(?:CREDITO)?N?[O°º]?\.?(\d{5})(?!\d)/, /STG[\-]?(\d{8})(?!\d)/, /FACTURA\D{0,30}?(\d{8})(?!\d)/],
    formato: (m, i) => i === 0 ? `NC-${m[1]}` : `STG-${m[1]}`,
    concepto: 'CONSUMO DE GAS NATURAL'
  },
  {
    clave: 'ENEL', nombre: 'ENEL COLOMBIA S.A E.S.P', reconocer: /ENELCOLOMBIA|860063875|CODENSA/,
    numero: [/FG[\-]?(\d{4})(?!\d)/], formato: m => `FG-${m[1]}`,
    concepto: 'VENTA DE GAS NATURAL'
  },
  {
    clave: 'PROMIGAS', nombre: 'PROMIGAS', reconocer: /PROMIGAS/,
    numero: [/(?<!\d)11[\-]?(\d{4})(?!\d)/], formato: m => `11-${m[1]}`,
    concepto: 'TRANSPORTE DE GAS NATURAL'
  },
  {
    clave: 'CLEANERGY', nombre: 'CLEANERGY RESOURCES S.A.S', reconocer: /CLEANERGY|CLEANENERGY/,
    numero: [/CLE[\-]?(\d{4})(?!\d)/], formato: m => `CLE-${m[1]}`,
    concepto: 'SUMINISTRO DE GAS - INGRESOS PARA TERCEROS'
  },
  {
    // MKMS y Operadora NG usan la misma numeración FE. Desde FE-811 (julio 2026) el PDF lo emite Operadora NG.
    clave: 'OPERADORA', nombre: 'OPERADORA NG ENERGY SUCURSAL COLOMBIA', reconocer: /OPERADORANG/,
    numero: [/(?<![A-Z])FE[\-:]?(\d{3,4})(?!\d)/], formato: m => `FE-${m[1]}`,
    concepto: 'SUMINISTRO GAS NATURAL'
  },
  {
    clave: 'MKMS', nombre: 'MKMS ENERJI SUCURSAL COLOMBIA', reconocer: /MKMS|ENERJI/,
    numero: [/(?<![A-Z])FE[\-:]?(\d{3,4})(?!\d)/], formato: m => `FE-${m[1]}`,
    concepto: 'SUMINISTRO GAS NATURAL'
  },
  {
    clave: 'OLEUM', nombre: 'DESARROLLADORA OLEUM SUCURSAL COLOMBIA', reconocer: /OLEUM/,
    numero: [/FVDO[\-]?([\dO]{1,3})(?![\dO])/], formato: m => `FVDO-${m[1].replace(/O/g, '0')}`,
    concepto: 'SUMINISTRO GAS NATURAL'
  },
  {
    clave: 'MAUREL', nombre: 'MAUREL & PROM COLOMBIA', reconocer: /MAUREL/,
    numero: [/NOTACREDITO[\s\S]{0,200}?(?<![A-Z])NC(\d{1,3})(?!\d)/, /FMPC[\-]?(\d{1,3})(?!\d)/],
    formato: (m, i) => i === 0 ? `NC-${m[1]} MP` : `FMPC-${m[1]}`,
    concepto: 'SUMINISTRO GAS NATURAL'
  },
  {
    clave: 'GASHUB', nombre: 'GAS HUB S.A.S E.S.P', reconocer: /GASHUB|901687946/,
    numero: [/COBRON[O°º]?\.?0?(\d{2,3})-?(20\d\d)/, /FV-?2-(\d{3})(?!\d)/, /FV-?(\d{3})(?!\d)/],
    formato: (m, i) => i === 0 ? `CC-${m[1].padStart(3, '0')}-${m[2]}` : `FV-${m[1]} GH`,
    concepto: 'SUMINISTRO GAS NATURAL'
  },
  {
    clave: 'SERVITRANS', nombre: 'SERVITRANSCARIBE S.A.S', reconocer: /SERVITRANSCARIBE|900896925/, enPrPagos: false,
    numero: [/NO\.?(FTRA|SMT)(\d{3,4})(?!\d)/, /(FTRA|SMT)(\d{4})(?!\d)/], formato: m => `${m[1]}-${m[2]}`,
    concepto: 'TRANSPORTE TERRESTRE'
  },
  {
    clave: 'TRANSR', nombre: 'TRANS R LOGISTICA S.A.S', reconocer: /TRANSR|901254436/, enPrPagos: false,
    numero: [/(?<![A-Z])T-?(\d{3})(?!\d)/], formato: m => `T-${m[1]}`,
    concepto: 'SERVICIO DE TRANSPORTE'
  },
  {
    clave: 'VANTI', nombre: 'VANTI S.A ESP', reconocer: /VANTI/,
    numero: [/F15S[\-]?(\d{6})(?!\d)/], formato: m => `F15S-${m[1]}`,
    concepto: 'VENTA DE GAS NATURAL'
  },
  {
    clave: 'ETN', nombre: 'ENERGY TRANSITIONS S.A.S.', reconocer: /ENERGYTRANSITION/,
    numero: [/ETN[\-]?(\d{3})(?!\d)/], formato: m => `ETN-${m[1]}`,
    concepto: 'SUMINISTRO GAS NATURAL'
  }
];

// Empresas que NO se registran en FACTURAS PR PAGOS
const EXCLUIDAS_PR_PAGOS = PROVEEDORES.filter(p => p.enPrPagos === false).map(p => p.nombre);

// Busca el proveedor en el texto de la página (sin espacios y en mayúsculas).
// El orden importa: Hocol antes que Ecopetrol (logo «Grupo Ecopetrol»), Guajira antes que Gases del Caribe,
// Surtigas antes que Promigas, Cleanergy y MKMS antes que Maurel (ingresos para terceros).
function reconocerProveedor(textoCompacto) {
  for (const p of PROVEEDORES) if (p.reconocer.test(textoCompacto)) return p;
  return null;
}

// Proveedor por el nombre de la columna CLIENTE / PROVEEDOR del Excel
function proveedorPorNombre(nombre) {
  const n = String(nombre || '').toUpperCase().replace(/\s+/g, '');
  if (!n) return null;
  if (n.includes('GUAJIRA')) return PROVEEDORES.find(p => p.clave === 'GUAJIRA');
  if (n.includes('CARIBES.A') || n.startsWith('GASESDELCARIBE')) return PROVEEDORES.find(p => p.clave === 'GASCARIBE');
  return PROVEEDORES.find(p => n.startsWith(p.nombre.toUpperCase().replace(/\s+/g, '').slice(0, 8))) || null;
}

// Número de factura normalizado para comparar ("CNEG.2427", "FV 190 GH" y "FV-190 GH" son el mismo)
function claveFactura(numero) {
  return String(numero || '').toUpperCase().replace(/\bGH\b|\bMP\b/g, '').replace(/[^A-Z0-9]/g, '');
}

const MESES = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
