// Gestor Universal de Facturas y Notas de Crédito - Versión 100% Cliente (GitHub Pages)

// Estado Global
let currentDocuments = [];
let currentTableRows = [];
let processedNCTableRows = [];
let currentFilteredRows = [];
let currentAuditLog = [];
let isNCApplied = false;
let currentMode = 'pdf';
let currentQuickTypeFilter = 'ALL';

let selectedPdfFile = null;
let selectedZipFile = null;
let selectedMultipleFiles = [];
let selectedExcelFile = null;
let parsedExcelWorkbook = null;

let selectedYears = new Set();
let selectedMonths = new Set();
let selectedClients = new Set();
let selectedContracts = new Set();
let selectedConcepts = new Set();

let availableYears = [];
let availableMonths = [];
let availableClients = [];
let availableContracts = [];
let availableConcepts = [];

// Estado y funciones de ordenamiento interactivo
let currentSortColumn = 'FECHA FACTURA'; // Por defecto FECHA FACTURA
let currentSortDirection = 'asc';        // Por defecto: Más antigua a más reciente
const naturalCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

function parseDateSortKeyJs(val) {
  if (!val || val === 'NA' || val === 'None') return 99999999;
  const s = String(val).trim();
  const mDmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (mDmy) {
    return parseInt(mDmy[3], 10) * 10000 + parseInt(mDmy[2], 10) * 100 + parseInt(mDmy[1], 10);
  }
  const mYmd = s.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
  if (mYmd) {
    return parseInt(mYmd[1], 10) * 10000 + parseInt(mYmd[2], 10) * 100 + parseInt(mYmd[3], 10);
  }
  return 99999999;
}

function sortRowsJs(rows, col = currentSortColumn, dir = currentSortDirection) {
  if (!rows || rows.length === 0) return [];
  return [...rows].sort((a, b) => {
    if (col === 'FECHA FACTURA') {
      const dateA = parseDateSortKeyJs(a['FECHA FACTURA']);
      const dateB = parseDateSortKeyJs(b['FECHA FACTURA']);
      if (dateA !== dateB) {
        return dir === 'asc' ? (dateA - dateB) : (dateB - dateA);
      }
      const compDoc = naturalCollator.compare(String(a['FACTURA'] || '').trim(), String(b['FACTURA'] || '').trim());
      if (compDoc !== 0) return compDoc;
      const idxA = parseInt(a['item_index'] || a['itemIdx'] || 0, 10) || 0;
      const idxB = parseInt(b['item_index'] || b['itemIdx'] || 0, 10) || 0;
      return idxA - idxB;
    } else if (col === 'FACTURA') {
      const compDoc = naturalCollator.compare(String(a['FACTURA'] || '').trim(), String(b['FACTURA'] || '').trim());
      if (compDoc !== 0) {
        return dir === 'asc' ? compDoc : -compDoc;
      }
      const dateA = parseDateSortKeyJs(a['FECHA FACTURA']);
      const dateB = parseDateSortKeyJs(b['FECHA FACTURA']);
      if (dateA !== dateB) return dateA - dateB;
      const idxA = parseInt(a['item_index'] || a['itemIdx'] || 0, 10) || 0;
      const idxB = parseInt(b['item_index'] || b['itemIdx'] || 0, 10) || 0;
      return idxA - idxB;
    }
    return 0;
  });
}

function toggleSort(column) {
  if (currentSortColumn === column) {
    currentSortDirection = (currentSortDirection === 'asc') ? 'desc' : 'asc';
  } else {
    currentSortColumn = column;
    currentSortDirection = 'asc';
  }
  updateSortIndicators();
  applyFilters();
}

function updateSortIndicators() {
  const iconFactura = document.getElementById('sortIconFactura');
  const iconFecha = document.getElementById('sortIconFecha');

  if (iconFactura) {
    if (currentSortColumn === 'FACTURA') {
      iconFactura.textContent = currentSortDirection === 'asc' ? '▲ (A-Z)' : '▼ (Z-A)';
      iconFactura.className = 'text-blue-600 text-xs ml-1 font-bold';
    } else {
      iconFactura.textContent = '↕';
      iconFactura.className = 'text-slate-400 group-hover:text-blue-600 text-xs ml-1 font-mono';
    }
  }

  if (iconFecha) {
    if (currentSortColumn === 'FECHA FACTURA') {
      iconFecha.textContent = currentSortDirection === 'asc' ? '▲' : '▼';
      iconFecha.className = 'text-blue-600 text-xs ml-1 font-bold';
    } else {
      iconFecha.textContent = '↕';
      iconFecha.className = 'text-slate-400 group-hover:text-blue-600 text-xs ml-1 font-mono';
    }
  }
}

let clientPieChartInstance = null;
let generatedZipBlob = null;
let documentBlobs = {};

const ALL_FILTER_DROPDOWNS = ['Anios', 'Meses', 'Clientes', 'Contratos', 'Conceptos'];
const DROPDOWN_DISPLAY_NAMES = {
  Anios: 'Años',
  Meses: 'Meses',
  Clientes: 'Clientes',
  Contratos: 'Contratos',
  Conceptos: 'Conceptos'
};

const OFFICIAL_16_COLUMNS = [
  'FACTURA', 'FECHA FACTURA', 'PERIODO', 'CLIENTE', 'NITCLIENTE',
  'CONCEPTO', 'PTO ENTREGA', 'CANTIDAD', 'VALOR UNITARIO', 'VALOR TOTAL',
  'TRM FACTURA', 'TIPO', 'OBSERVACIONES', 'CONTRATO', 'NOTA CREDITO', 'NOTA'
];

const KNOWN_CLIENTS = {
  '890.101.691-2': 'GASES DEL CARIBE S.A E.S.P',
  '800.202.395-3': 'EFIGAS GAS NATURAL S.A. E.S.P',
  '890.904.996-1': 'EMPRESAS PUBLICAS DE MEDELLIN E.S.P',
  '802.025.052-0': 'E2 ENERGIA EFICIENTE S.A E.S.P',
  '890.400.869-9': 'SURTIDORA DE GAS DEL CARIBE S.A.E.S.P',
  '900.067.387-8': 'HOLYGAS SAS ESP',
  '900.334.431-1': 'TERMONORTE S.A.S E.S.P',
  '800.007.813-5': 'VANTI S.A ESP',
  '900.164.755-0': 'ZONA FRANCA ARGOS S.A.S',
  '800.149.537-6': 'PROMOTORA DE ENERGIA ELECTRICA DE CARTAGENA S.A.S E.S.P'
};

// NIT de GEAM (emisor de las facturas): nunca es el NIT del cliente
const OWN_NIT_PREFIX = '901.007.478';

const KNOWN_DELIVERY_POINTS = [
  'CUSIANA', 'LA MAMI', 'MARIA CONCHITA', 'JOBO', 'CARTAGENA', 'SINU 9', 'BALLENA', 'MAMONAL', 'TERMONORTE'
];

const MONTHS = [
  'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'
];

document.addEventListener('DOMContentLoaded', () => {
  lucide.createIcons();
  setupDragAndDrop();
});

// Cambiar de Pestaña de Modalidad
function switchMode(mode) {
  currentMode = mode;
  const tabPdf = document.getElementById('tabModePdf');
  const tabZip = document.getElementById('tabModeZip');
  const tabExcel = document.getElementById('tabModeExcel');

  const secPdf = document.getElementById('sectionPdfUpload');
  const secZip = document.getElementById('sectionZipUpload');
  const secExcel = document.getElementById('sectionExcelUpload');

  const btnZip = document.getElementById('btnDownloadZip');

  const activeClasses = "flex-1 py-3 px-4 font-medium text-xs sm:text-sm flex items-center justify-center space-x-2 border-b-2 border-blue-600 bg-white text-blue-700 transition";
  const inactiveClasses = "flex-1 py-3 px-4 font-medium text-xs sm:text-sm flex items-center justify-center space-x-2 border-b-2 border-transparent text-slate-600 hover:text-slate-900 transition";

  if (mode === 'pdf') {
    tabPdf.className = activeClasses;
    tabZip.className = inactiveClasses;
    tabExcel.className = inactiveClasses;
    secPdf.classList.remove('hidden');
    secZip.classList.add('hidden');
    secExcel.classList.add('hidden');
    if (btnZip) btnZip.classList.remove('hidden');
  } else if (mode === 'zip') {
    tabPdf.className = inactiveClasses;
    tabZip.className = activeClasses;
    tabExcel.className = inactiveClasses;
    secPdf.classList.add('hidden');
    secZip.classList.remove('hidden');
    secExcel.classList.add('hidden');
    if (btnZip) btnZip.classList.add('hidden');
  } else {
    tabPdf.className = inactiveClasses;
    tabZip.className = inactiveClasses;
    tabExcel.className = activeClasses;
    secPdf.classList.add('hidden');
    secZip.classList.add('hidden');
    secExcel.classList.remove('hidden');
    if (btnZip) btnZip.classList.add('hidden');
  }
}

// Configurar Drag & Drop
function setupDragAndDrop() {
  const dropPdf = document.getElementById('dropZonePdf');
  const inputPdf = document.getElementById('inputPdfFile');
  if (dropPdf && inputPdf) {
    dropPdf.addEventListener('click', () => inputPdf.click());
    inputPdf.addEventListener('change', (e) => handlePdfSelected(e.target.files[0]));
    setupZoneEvents(dropPdf, (files) => handlePdfSelected(files[0]));
  }

  const dropZip = document.getElementById('dropZoneZip');
  const inputZip = document.getElementById('inputZipFile');
  if (dropZip && inputZip) {
    dropZip.addEventListener('click', () => inputZip.click());
    inputZip.addEventListener('change', (e) => handleZipSelected(e.target.files));
    setupZoneEvents(dropZip, (files) => handleZipSelected(files));
  }

  const dropExcel = document.getElementById('dropZoneExcel');
  const inputExcel = document.getElementById('inputExcelFile');
  if (dropExcel && inputExcel) {
    dropExcel.addEventListener('click', () => inputExcel.click());
    inputExcel.addEventListener('change', (e) => handleExcelSelected(e.target.files[0]));
    setupZoneEvents(dropExcel, (files) => handleExcelSelected(files[0]));
  }
}

function setupZoneEvents(zone, onDropFiles) {
  ['dragenter', 'dragover'].forEach(name => {
    zone.addEventListener(name, (e) => {
      e.preventDefault();
      e.stopPropagation();
      zone.classList.add('border-blue-500', 'bg-blue-50/50');
    });
  });

  ['dragleave', 'drop'].forEach(name => {
    zone.addEventListener(name, (e) => {
      e.preventDefault();
      e.stopPropagation();
      zone.classList.remove('border-blue-500', 'bg-blue-50/50');
    });
  });

  zone.addEventListener('drop', (e) => {
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onDropFiles(e.dataTransfer.files);
    }
  });
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function handlePdfSelected(file) {
  if (!file) return;
  selectedPdfFile = file;
  document.getElementById('pdfFileName').textContent = file.name;
  document.getElementById('pdfFileSize').textContent = `(${formatBytes(file.size)})`;
  document.getElementById('pdfSelectedInfo').classList.remove('hidden');
  document.getElementById('btnProcessPdf').removeAttribute('disabled');
}

function handleZipSelected(files) {
  if (!files || files.length === 0) return;
  if (files.length === 1 && files[0].name.toLowerCase().endsWith('.zip')) {
    selectedZipFile = files[0];
    selectedMultipleFiles = [];
    document.getElementById('zipFileName').textContent = files[0].name;
    document.getElementById('zipFileSize').textContent = `(${formatBytes(files[0].size)})`;
  } else {
    selectedZipFile = null;
    selectedMultipleFiles = Array.from(files).filter(f => f.name.toLowerCase().endsWith('.pdf'));
    document.getElementById('zipFileName').textContent = `${selectedMultipleFiles.length} archivos PDF seleccionados`;
    const totalSize = selectedMultipleFiles.reduce((acc, f) => acc + f.size, 0);
    document.getElementById('zipFileSize').textContent = `(${formatBytes(totalSize)})`;
  }
  document.getElementById('zipSelectedInfo').classList.remove('hidden');
  document.getElementById('btnProcessZip').removeAttribute('disabled');
}

async function handleExcelSelected(file) {
  if (!file) return;
  selectedExcelFile = file;
  document.getElementById('excelFileName').textContent = file.name;
  document.getElementById('excelFileSize').textContent = `(${formatBytes(file.size)})`;
  document.getElementById('excelSelectedInfo').classList.remove('hidden');

  try {
    const data = await file.arrayBuffer();
    parsedExcelWorkbook = XLSX.read(data, { type: 'array', cellDates: true, raw: true });
    const sheetNames = parsedExcelWorkbook.SheetNames;

    const selectEl = document.getElementById('selectExcelSheet');
    selectEl.innerHTML = '';
    sheetNames.forEach(name => {
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      if (name.trim() === '2026') opt.selected = true;
      selectEl.appendChild(opt);
    });

    document.getElementById('excelSheetSelectorContainer').classList.remove('hidden');
    document.getElementById('btnProcessExcel').removeAttribute('disabled');
    showToast(`Excel cargado. ${sheetNames.length} hojas encontradas.`, 'info');
  } catch (err) {
    showToast('Error al leer el archivo Excel: ' + err.message, 'error');
  }
}

// PARSEADOR NUMÉRICO INTELIGENTE (Idéntico a smart_parse_number de Python)
function smartParseNumberJs(val) {
  if (val === null || val === undefined || val === '' || val === 'NA' || val === 'None') return 0.0;
  if (typeof val === 'number') return isNaN(val) ? 0.0 : val;

  let s = String(val).trim().replace('$', '').replace(/\s+/g, '');
  const isNeg = s.startsWith('-') || s.includes('-$') || (s.startsWith('(') && s.endsWith(')'));
  s = s.replace(/[\-\$\(\)]/g, '');

  const lastDot = s.lastIndexOf('.');
  const lastComma = s.lastIndexOf(',');

  if (lastDot !== -1 && lastComma !== -1) {
    if (lastDot > lastComma) {
      // Formato inglés: '368,480,960.00'
      s = s.replace(/,/g, '');
    } else {
      // Formato español/COP: '1.209.875.694,82'
      s = s.replace(/\./g, '').replace(/,/g, '.');
    }
  } else if (lastComma !== -1) {
    // Solo tiene coma decimal: '76469,00'
    s = s.replace(/,/g, '.');
  } else if (lastDot !== -1) {
    // Solo tiene punto
    const dotCount = (s.match(/\./g) || []).length;
    if (dotCount > 1) {
      s = s.replace(/\./g, '');
    }
  }

  s = s.replace(/[^0-9\.]/g, '');
  const n = parseFloat(s);
  if (isNaN(n)) return 0.0;
  return isNeg ? -n : n;
}

function parseCop(valStr) {
  return smartParseNumberJs(valStr);
}

function formatCurrencyCopJs(amount, isNegative = false) {
  if (amount === null || amount === undefined || amount === 'NA') return 'NA';
  const val = (typeof amount === 'number') ? amount : smartParseNumberJs(amount);
  const neg = isNegative || (val < 0);
  const absVal = Math.abs(val);
  const parts = absVal.toFixed(2).split('.');
  const integerPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const decimalPart = parts[1];
  const sign = neg ? '-$ ' : ' $ ';
  return `${sign}${integerPart},${decimalPart} `;
}

function formatQuantityCopJs(val) {
  if (val === null || val === undefined || val === 'NA') return '1,00';
  const num = (typeof val === 'number') ? val : smartParseNumberJs(val);
  const parts = num.toFixed(2).split('.');
  const integerPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${integerPart},${parts[1]}`;
}

function cleanConceptoJs(desc) {
  if (!desc || desc === 'NA') return 'NA';
  let s = String(desc).replace(/\s+/g, ' ').trim();
  const MONTHS_PATTERN = "ENERO|FEBRERO|MARZO|ABRIL|MAYO|JUNIO|JULIO|AGOSTO|SEPTIEMBRE|OCTUBRE|NOVIEMBRE|DICIEMBRE";
  s = s.split(new RegExp(`\\s+MES\\s+DE\\s+(?:${MONTHS_PATTERN})`, 'i'))[0];
  s = s.split(new RegExp(`\\s+(?:${MONTHS_PATTERN})\\s+(?:20\\d\\d|\\d{4})`, 'i'))[0];
  s = s.split(/\s+PUNTO\s+DE\s+ENTREGA/i)[0];
  s = s.split(/\s+TRM/i)[0];
  s = s.replace(/[\.\,\-]+$/, '').trim();
  return s || 'NA';
}

function formatExcelDateJs(val) {
  if (!val || val === 'NA') return 'NA';
  if (val instanceof Date) {
    if (isNaN(val.getTime())) return 'NA';
    const d = String(val.getDate()).padStart(2, '0');
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const y = val.getFullYear();
    return `${d}/${m}/${y}`;
  }
  if (typeof val === 'number' && val > 1000 && val < 100000) {
    const date = new Date(Math.round((val - 25569) * 86400 * 1000));
    const d = String(date.getUTCDate()).padStart(2, '0');
    const m = String(date.getUTCMonth() + 1).padStart(2, '0');
    const y = date.getUTCFullYear();
    return `${d}/${m}/${y}`;
  }
  const s = String(val).trim();
  const mIso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (mIso) {
    return `${mIso[3].padStart(2, '0')}/${mIso[2].padStart(2, '0')}/${mIso[1]}`;
  }
  const mSlash = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (mSlash) {
    return `${mSlash[1].padStart(2, '0')}/${mSlash[2].padStart(2, '0')}/${mSlash[3]}`;
  }
  return s;
}

function normalizeInvoiceCode(s) {
  if (!s || s === 'NA') return '';
  let cleaned = String(s).trim().toUpperCase();
  cleaned = cleaned.replace(/^(NO\.|NO|FC\.|FV-|FV\s*)\s*/, '');
  cleaned = cleaned.replace(/\s*-\s*/g, '-');
  cleaned = cleaned.replace(/([A-Z]+)\s+(\d+)/g, '$1-$2');
  return cleaned.trim();
}

function invoiceCodesMatch(c1, c2) {
  const norm1 = normalizeInvoiceCode(c1);
  const norm2 = normalizeInvoiceCode(c2);
  if (!norm1 || !norm2) return false;
  if (norm1 === norm2) return true;
  if (/^\d+$/.test(norm1) && norm2.endsWith('-' + norm1)) return true;
  if (/^\d+$/.test(norm2) && norm1.endsWith('-' + norm2)) return true;
  return false;
}

// Vincular correspondencia bidireccional entre Facturas y Notas de Crédito
function linkCreditNotesToInvoicesClient(allRows) {
  const ncMap = {};
  allRows.forEach(r => {
    const isNC = (r['TIPO'] === 'NOTA DE CREDITO' || r['is_nc']);
    if (isNC && r['NOTA'] && r['NOTA'] !== 'NA') {
      const cleanRef = normalizeInvoiceCode(r['NOTA']);
      if (cleanRef) {
        ncMap[cleanRef] = r['FACTURA'];
      }
    }
  });

  allRows.forEach(r => {
    const isNC = (r['TIPO'] === 'NOTA DE CREDITO' || r['is_nc']);
    if (!isNC) {
      const cleanFv = normalizeInvoiceCode(r['FACTURA'] || '');
      let matchedNc = ncMap[cleanFv];
      if (!matchedNc) {
        for (const [refKey, ncCode] of Object.entries(ncMap)) {
          if (invoiceCodesMatch(cleanFv, refKey)) {
            matchedNc = ncCode;
            break;
          }
        }
      }
      if (matchedNc) {
        r['NOTA CREDITO'] = matchedNc;
        r['has_credit_note'] = true;
      } else {
        r['NOTA CREDITO'] = 'NA';
        r['has_credit_note'] = false;
      }
    } else {
      r['NOTA CREDITO'] = 'NA';
      r['has_credit_note'] = false;
    }
  });

  return allRows;
}

// Lógica de Notas de Crédito (Anulaciones y Descuentos Proporcionales)
function applyNCLogicClient(inputRows) {
  const auditLog = [];
  const ncGroups = {};

  inputRows.forEach(r => {
    const isNC = (r['TIPO'] === 'NOTA DE CREDITO' || r['is_nc']);
    if (isNC) {
      const code = (r['FACTURA'] || '').trim();
      if (!code) return;
      if (!ncGroups[code]) {
        ncGroups[code] = {
          NOTA: (r['NOTA'] || 'NA').trim(),
          lines: []
        };
      }
      ncGroups[code].lines.push(r);
    }
  });

  const facturasAnuladas = new Set();
  const facturasDescuento = {};

  for (const [ncCode, d] of Object.entries(ncGroups)) {
    const refFv = d.NOTA;
    const ncVal = d.lines.reduce((acc, l) => acc + Math.abs(smartParseNumberJs(l['VALOR TOTAL'])), 0);

    if (!refFv || refFv === 'NA') {
      auditLog.push({
        ACCION: "NC SIN FACTURA REFERENCIADA",
        FACTURA: "NA",
        "NOTA CREDITO": ncCode,
        "VALOR NC": formatCurrencyCopJs(ncVal),
        "VALOR ANTERIOR": "NA",
        "NUEVO TOTAL": "NA",
        "NUEVO UNITARIO": "NA",
        DETALLE: `La nota de crédito ${ncCode} no indica factura de referencia.`
      });
      continue;
    }

    const matchingFvs = inputRows.filter(f => {
      const isFv = (f['TIPO'] === 'FACTURA' && !f['is_nc']);
      return isFv && invoiceCodesMatch(f['FACTURA'] || '', refFv);
    });

    if (matchingFvs.length === 0) {
      auditLog.push({
        ACCION: "NC SIN FACTURA VINCULADA EN LOTE",
        FACTURA: refFv,
        "NOTA CREDITO": ncCode,
        "VALOR NC": formatCurrencyCopJs(ncVal),
        "VALOR ANTERIOR": "NA",
        "NUEVO TOTAL": "NA",
        "NUEVO UNITARIO": "NA",
        DETALLE: `La nota de crédito ${ncCode} referencia la factura ${refFv}, pero no se encontró en este lote.`
      });
      continue;
    }

    const totalFv = matchingFvs.reduce((acc, f) => acc + Math.abs(smartParseNumberJs(f['VALOR TOTAL'])), 0);
    const actualFvCode = matchingFvs[0]['FACTURA'];

    if (Math.abs(totalFv - ncVal) < 2.0 || ncVal >= totalFv) {
      // Caso 1: Anulación total
      matchingFvs.forEach(f => facturasAnuladas.add(f['FACTURA']));
      auditLog.push({
        ACCION: "ANULACION TOTAL",
        FACTURA: actualFvCode,
        "NOTA CREDITO": ncCode,
        "VALOR NC": formatCurrencyCopJs(ncVal),
        "VALOR ANTERIOR": formatCurrencyCopJs(totalFv),
        "NUEVO TOTAL": "$ 0,00",
        "NUEVO UNITARIO": "$ 0,00",
        DETALLE: `Factura ${actualFvCode} anulada completamente por ${ncCode}. Se remueve de la lista procesada junto con la nota crédito.`
      });
    } else {
      // Caso 2: Descuento
      const newTot = totalFv - ncVal;
      facturasDescuento[actualFvCode] = {
        ncCode: ncCode,
        ncVal: ncVal,
        fvTot: totalFv
      };

      const newUnitStr = (matchingFvs.length === 1) 
        ? formatCurrencyCopJs(newTot / (smartParseNumberJs(matchingFvs[0]['CANTIDAD']) || 1))
        : "Recalculado por línea";

      auditLog.push({
        ACCION: "DESCUENTO APLICADO",
        FACTURA: actualFvCode,
        "NOTA CREDITO": ncCode,
        "VALOR NC": formatCurrencyCopJs(ncVal),
        "VALOR ANTERIOR": formatCurrencyCopJs(totalFv),
        "NUEVO TOTAL": formatCurrencyCopJs(newTot),
        "NUEVO UNITARIO": newUnitStr,
        DETALLE: `Factura ${actualFvCode} tuvo descuento de ${formatCurrencyCopJs(ncVal).trim()} por ${ncCode}. Nuevo valor total: ${formatCurrencyCopJs(newTot).trim()}`
      });
    }
  }

  const processedRows = [];
  inputRows.forEach(r => {
    const isNC = (r['TIPO'] === 'NOTA DE CREDITO' || r['is_nc']);
    if (isNC) return;

    const fvCode = r['FACTURA'] || '';
    if (facturasAnuladas.has(fvCode)) return;

    if (facturasDescuento[fvCode]) {
      const desc = facturasDescuento[fvCode];
      const origTot = Math.abs(smartParseNumberJs(r['VALOR TOTAL']));
      const ratio = desc.fvTot > 0 ? (origTot / desc.fvTot) : 0;
      const lineDiscount = desc.ncVal * ratio;
      const newLineTot = Math.max(0, origTot - lineDiscount);

      const cant = smartParseNumberJs(r['CANTIDAD']);
      const newUnit = cant > 0 ? (newLineTot / cant) : newLineTot;

      const rProc = { ...r };
      rProc['VALOR TOTAL'] = formatCurrencyCopJs(newLineTot);
      rProc['VALOR UNITARIO'] = formatCurrencyCopJs(newUnit);
      rProc['OBSERVACIONES'] = `Ajuste por ${desc.ncCode} (-${formatCurrencyCopJs(lineDiscount).trim()}). ` + (r['OBSERVACIONES'] !== 'NA' ? r['OBSERVACIONES'] : '');
      rProc['has_discount_applied'] = true;
      processedRows.push(rProc);
    } else {
      processedRows.push({ ...r });
    }
  });

  return { processedRows, auditLog };
}

// PROCESAMIENTO MODALIDAD 3: Excel (.xlsx) con valores raw exactos
async function startProcessingExcel() {
  if (!parsedExcelWorkbook) return;
  showProgress("Analizando hoja seleccionada y extrayendo 16 columnas oficiales...", 30);

  const sheetName = document.getElementById('selectExcelSheet').value;
  const sheet = parsedExcelWorkbook.Sheets[sheetName];
  if (!sheet) {
    showToast('Hoja no encontrada', 'error');
    hideProgress();
    return;
  }

  setTimeout(() => {
    try {
      // Usar raw: true para preservar floats y enteros exactamente como vienen de Excel
      const rawMatrix = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: true, defval: '' });
      if (rawMatrix.length === 0) throw new Error("La hoja seleccionada está vacía.");

      // 1. Localizar cabecera
      let headerRowIdx = -1;
      let colMap = {};

      for (let r = 0; r < Math.min(rawMatrix.length, 100); r++) {
        const row = rawMatrix[r];
        const mapped = {};
        row.forEach((cellVal, colIdx) => {
          if (cellVal === null || cellVal === undefined) return;
          const clean = String(cellVal).trim().toUpperCase();
          if (clean === 'FACTURA' || clean === 'FACTURA ' || clean.startsWith('FACTURA')) mapped['FACTURA'] = colIdx;
          else if (clean.includes('FECHA')) mapped['FECHA FACTURA'] = colIdx;
          else if (clean.includes('PERIODO')) mapped['PERIODO'] = colIdx;
          else if (clean === 'CLIENTE' || clean === 'CLIENTE ') mapped['CLIENTE'] = colIdx;
          else if (clean.includes('NIT')) mapped['NITCLIENTE'] = colIdx;
          else if (clean.includes('CONCEPTO')) mapped['CONCEPTO'] = colIdx;
          else if (clean.includes('ENTREGA')) mapped['PTO ENTREGA'] = colIdx;
          else if (clean.includes('CANTIDAD')) mapped['CANTIDAD'] = colIdx;
          else if (clean.includes('UNITARIO')) mapped['VALOR UNITARIO'] = colIdx;
          else if (clean.includes('TOTAL')) mapped['VALOR TOTAL'] = colIdx;
          else if (clean === 'TRM FACTURA' || clean.includes('TRM FACTURA')) mapped['TRM FACTURA'] = colIdx;
          else if (clean === 'TIPO') mapped['TIPO'] = colIdx;
          else if (clean.includes('OBSERV')) mapped['OBSERVACIONES'] = colIdx;
          else if (clean.includes('CONTRATO')) mapped['CONTRATO'] = colIdx;
          else if (clean === 'NOTA CREDITO' || clean.includes('NOTA CREDITO')) mapped['NOTA CREDITO'] = colIdx;
          else if (clean === 'NOTA' || clean === 'NOTA ') mapped['NOTA'] = colIdx;
        });

        if (mapped['FACTURA'] !== undefined && (mapped['CLIENTE'] !== undefined || mapped['VALOR TOTAL'] !== undefined)) {
          headerRowIdx = r;
          colMap = mapped;
          break;
        }
      }

      if (headerRowIdx === -1) {
        throw new Error("No se encontró la fila cabecera con la columna 'FACTURA'.");
      }

      showProgress("Extrayendo y normalizando líneas contables...", 65);

      const extractedRows = [];
      const syntheticDocs = [];
      const seenFvs = new Set();

      for (let r = headerRowIdx + 1; r < rawMatrix.length; r++) {
        const row = rawMatrix[r];
        if (!row || row.length === 0) continue;

        const fVal = row[colMap['FACTURA']];
        if (fVal === null || fVal === undefined || String(fVal).trim() === '') continue;

        const fStr = String(fVal).trim();
        const fUpper = fStr.toUpperCase();
        if (['TOTAL GENERAL', 'ETIQUETAS DE FILA', 'RESUMEN', 'PROVEEDOR'].includes(fUpper)) break;

        const getCellRaw = (key) => (colMap[key] !== undefined && row[colMap[key]] !== undefined) ? row[colMap[key]] : '';
        const getCellStr = (key) => String(getCellRaw(key) || '').trim();

        const tipoRaw = getCellStr('TIPO').toUpperCase();
        const isNC = tipoRaw.includes('NOTA') || tipoRaw.includes('CREDITO') || fStr.startsWith('NC-');
        const tipoClean = isNC ? 'NOTA DE CREDITO' : 'FACTURA';

        let totalNum = smartParseNumberJs(getCellRaw('VALOR TOTAL'));
        if (isNC && totalNum > 0) totalNum = -totalNum;

        const cantNum = smartParseNumberJs(getCellRaw('CANTIDAD'));
        const unitNum = smartParseNumberJs(getCellRaw('VALOR UNITARIO'));

        const trmRaw = getCellRaw('TRM FACTURA');
        const trmNum = smartParseNumberJs(trmRaw);
        const trmStr = trmNum > 0 ? formatCurrencyCopJs(trmNum) : 'NA';

        const rowItem = {
          doc_id: `row_${extractedRows.length + 1}`,
          filename: `${fStr}.xlsx`,
          FACTURA: fStr,
          'FECHA FACTURA': formatExcelDateJs(getCellRaw('FECHA FACTURA')),
          PERIODO: getCellStr('PERIODO') || 'NA',
          CLIENTE: getCellStr('CLIENTE') || 'NA',
          NITCLIENTE: getCellStr('NITCLIENTE') || 'NA',
          CONCEPTO: cleanConceptoJs(getCellStr('CONCEPTO')),
          'PTO ENTREGA': getCellStr('PTO ENTREGA') || 'NA',
          CANTIDAD: formatQuantityCopJs(cantNum),
          'VALOR UNITARIO': formatCurrencyCopJs(unitNum),
          'VALOR TOTAL': formatCurrencyCopJs(totalNum),
          'TRM FACTURA': trmStr,
          TIPO: tipoClean,
          OBSERVACIONES: getCellStr('OBSERVACIONES') || 'NA',
          CONTRATO: getCellStr('CONTRATO') || 'NA',
          'NOTA CREDITO': getCellStr('NOTA CREDITO') || 'NA',
          NOTA: getCellStr('NOTA') || 'NA',
          is_nc: isNC,
          has_credit_note: false
        };

        extractedRows.push(rowItem);

        if (!seenFvs.has(fStr)) {
          seenFvs.add(fStr);
          syntheticDocs.push({
            id: rowItem.doc_id,
            filename: rowItem.filename,
            info: rowItem
          });
        }
      }

      currentDocuments = syntheticDocs;
      currentTableRows = sortRowsJs(linkCreditNotesToInvoicesClient(extractedRows), 'FECHA FACTURA', 'asc');

      showProgress("Cargando dashboard analítico...", 95);

      setTimeout(() => {
        hideProgress();
        displayResults();
        showToast(`¡Excel procesado con éxito! ${currentDocuments.length} documentos únicos, ${currentTableRows.length} líneas.`, 'success');
      }, 200);

    } catch (err) {
      hideProgress();
      showToast('Error al procesar Excel: ' + err.message, 'error');
    }
  }, 100);
}

// EXTRACCIÓN Y RECONSTRUCCIÓN DE LÍNEAS DE TEXTO DESDE PDF.JS
async function extractLinesFromPage(page) {
  const tc = await page.getTextContent();
  const items = tc.items.filter(it => it.str && it.str.trim().length > 0);
  items.sort((a, b) => {
    const yA = a.transform ? a.transform[5] : 0;
    const yB = b.transform ? b.transform[5] : 0;
    const xA = a.transform ? a.transform[4] : 0;
    const xB = b.transform ? b.transform[4] : 0;
    if (Math.abs(yA - yB) > 3.5) return yB - yA;
    return xA - xB;
  });

  const lines = [];
  let curLine = [];
  let lastY = null;
  items.forEach(it => {
    const y = it.transform ? it.transform[5] : 0;
    if (lastY === null || Math.abs(lastY - y) <= 3.5) {
      curLine.push(it.str.trim());
    } else {
      if (curLine.length > 0) lines.push(curLine.join(' '));
      curLine = [it.str.trim()];
    }
    lastY = y;
  });
  if (curLine.length > 0) lines.push(curLine.join(' '));
  return lines;
}

// ============================================================================
// OCR PARA PDFs SIN TEXTO
// Algunos PDF (por ejemplo, los que se imprimen desde iSiigo en el navegador)
// traen cada letra dibujada como figura y no tienen texto que PDF.js pueda leer.
// En esas páginas se dibuja la página en un canvas y se lee con Tesseract.js.
// ============================================================================
const OCR_MIN_TEXT_CHARS = 40;   // Menos caracteres que esto = página sin texto útil
const OCR_RENDER_SCALE = 4;      // 4x ≈ 288 DPI: con menos se confunden cifras en negrilla y letras pequeñas
const OCR_MAX_WORKERS = 3;       // Páginas leídas al mismo tiempo (una por núcleo libre del procesador)
let ocrWorkerPromise = null;
let ocrWorkerPool = [];
let lastPdfDiagnostics = [];     // Líneas leídas por página, para revisar en la consola

function getOcrWorker() {
  if (!window.Tesseract) {
    throw new Error('Este PDF no tiene texto y no se pudo cargar el lector OCR (Tesseract.js). Revisa la conexión a internet.');
  }
  if (!ocrWorkerPromise) {
    ocrWorkerPromise = Tesseract.createWorker('spa').catch(err => {
      ocrWorkerPromise = null;
      throw err;
    });
  }
  return ocrWorkerPromise;
}

async function terminateOcrWorker() {
  const pending = ocrWorkerPool.slice();
  ocrWorkerPool = [];
  if (ocrWorkerPromise) pending.push(ocrWorkerPromise);
  ocrWorkerPromise = null;
  for (const w of pending) {
    try {
      await (await w).terminate();
    } catch (e) { /* el worker ya no existe */ }
  }
}

// Lee con OCR varias páginas a la vez, cada una con su propio lector. Devuelve Map(página → líneas).
async function ocrPagesInParallel(pdfJsDoc, pageNumbers, onProgress) {
  if (!window.Tesseract) {
    throw new Error('Este PDF no tiene texto y no se pudo cargar el lector OCR (Tesseract.js). Revisa la conexión a internet.');
  }
  const cores = navigator.hardwareConcurrency || 2;
  const size = Math.max(1, Math.min(OCR_MAX_WORKERS, pageNumbers.length, cores - 1));
  ocrWorkerPool = Array.from({ length: size }, () => Tesseract.createWorker('spa'));
  const workers = await Promise.all(ocrWorkerPool);

  const results = new Map();
  let next = 0;
  let done = 0;
  const runQueue = async worker => {
    while (next < pageNumbers.length) {
      const p = pageNumbers[next++];
      const page = await pdfJsDoc.getPage(p);
      results.set(p, await extractLinesWithOcr(page, worker));
      done++;
      if (onProgress) onProgress(done, pageNumbers.length, p);
    }
  };
  await Promise.all(workers.map(runQueue));
  return results;
}

function collectOcrWords(data) {
  if (Array.isArray(data.words) && data.words.length) return data.words;
  const words = [];
  (data.blocks || []).forEach(b => (b.paragraphs || []).forEach(p => (p.lines || []).forEach(l => (l.words || []).forEach(w => words.push(w)))));
  return words;
}

// Agrupa palabras en renglones por su altura en la página (igual que se hace con el texto de PDF.js)
function groupWordsIntoLines(words, tolerance) {
  const sorted = words.slice().sort((a, b) => a.y - b.y);
  const lines = [];
  let cur = [];
  let sumY = 0;
  sorted.forEach(w => {
    if (cur.length && Math.abs(w.y - sumY / cur.length) > tolerance) {
      lines.push(cur);
      cur = [];
      sumY = 0;
    }
    cur.push(w);
    sumY += w.y;
  });
  if (cur.length) lines.push(cur);
  return lines.map(l => l.sort((a, b) => a.x - b.x).map(w => w.text).join(' '));
}

async function extractLinesWithOcr(page, ocrWorker) {
  const viewport = page.getViewport({ scale: OCR_RENDER_SCALE });
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport }).promise;

  const worker = ocrWorker || await getOcrWorker();
  const { data } = await worker.recognize(canvas, {}, { blocks: true, text: true });
  canvas.width = 0;
  canvas.height = 0;

  const pageWidth = viewport.width / OCR_RENDER_SCALE;
  const words = collectOcrWords(data)
    .map(w => {
      // Quitar bordes de tabla que el OCR lee como "|" o "[" pegados a las palabras
      let text = String(w.text || '').replace(/^[|¦\[\]]+|[|¦\[\]]+$/g, '').trim();
      // Rayas pegadas al final de una cifra ("1,132,314,527.64—")
      if (/^\$?\d/.test(text)) text = text.replace(/[—–\-~_'"`´]+$/, '');
      return {
        text,
        x: w.bbox.x0 / OCR_RENDER_SCALE,
        x0: w.bbox.x0 / OCR_RENDER_SCALE,
        x1: w.bbox.x1 / OCR_RENDER_SCALE,
        y: ((w.bbox.y0 + w.bbox.y1) / 2) / OCR_RENDER_SCALE
      };
    })
    .filter(w => w.text.length > 0);
  return groupWordsIntoLines(dropVerticalMarginText(words, pageWidth), 4);
}

// Siigo imprime un texto vertical en el margen derecho ("Fabricante Software ...").
// El OCR lo convierte en letras sueltas apiladas que se pegan al final de los renglones.
// Se detecta como una columna estrecha con muchas "palabras" de una o dos letras.
function dropVerticalMarginText(words, pageWidth) {
  const isNarrow = w => (w.x1 - w.x0) <= 8;
  const band = w => Math.round(((w.x0 + w.x1) / 2) / 4);
  const counts = new Map();
  words.forEach(w => {
    if (isNarrow(w) && (w.x0 + w.x1) / 2 > pageWidth * 0.85) counts.set(band(w), (counts.get(band(w)) || 0) + 1);
  });
  const bands = new Set();
  counts.forEach((n, k) => {
    if (n >= 6) {
      bands.add(k - 1);
      bands.add(k);
      bands.add(k + 1);
    }
  });
  if (bands.size === 0) return words;
  return words.filter(w => !(isNarrow(w) && bands.has(band(w))));
}

// Muestra qué documentos conviene revisar a mano (valores que no cuadran con el total del documento)
function reportReviewWarnings(rows) {
  const banner = document.getElementById('reviewWarningsBanner');
  if (!banner) return;
  const pending = new Map();
  (rows || []).forEach(r => {
    if (r.review_warning && !pending.has(r.FACTURA)) pending.set(r.FACTURA, r.review_warning);
  });
  if (pending.size === 0) {
    banner.classList.add('hidden');
    banner.innerHTML = '';
    return;
  }
  const items = Array.from(pending.entries())
    .map(([doc, msg]) => `<li><span class="font-semibold">${escapeHtml(doc)}</span>: ${escapeHtml(msg)}</li>`)
    .join('');
  banner.innerHTML = `<p class="font-bold mb-1">Revisa ${pending.size} documento(s) contra el PDF antes de usar estos valores:</p><ul class="list-disc pl-5 space-y-0.5">${items}</ul>`;
  banner.classList.remove('hidden');
}

// Lee las líneas de una página: primero el texto del PDF y, si no tiene, con OCR
async function getPageLines(page) {
  const lines = await extractLinesFromPage(page);
  const chars = lines.join('').replace(/\s+/g, '').length;
  if (chars >= OCR_MIN_TEXT_CHARS) return { lines, ocr: false };
  const ocrLines = await extractLinesWithOcr(page);
  return { lines: ocrLines, ocr: true };
}

// ============================================================================
// LECTURA DE IMPORTES Y VERIFICACIÓN DE TOTALES
// Sirve para PDFs con texto y para páginas leídas con OCR.
// ============================================================================

// Importe como lo imprime Siigo ("1,211,019,321.40"): el último separador seguido
// de 2 dígitos es el decimal y los demás son separadores de miles.
function parseDocAmount(s) {
  if (s === null || s === undefined) return null;
  const t = String(s).replace(/[^\d.,]/g, '');
  if (!/\d/.test(t)) return null;
  const m = t.match(/^(.*?)[.,](\d{2})$/);
  if (!m) {
    const n = parseInt(t.replace(/[.,]/g, ''), 10);
    return isNaN(n) ? null : n;
  }
  const n = parseFloat((m[1].replace(/[.,]/g, '') || '0') + '.' + m[2]);
  return isNaN(n) ? null : n;
}

const AMOUNT_TOKEN_RE = /^\$?\d{1,3}(?:[.,]\d{3})*[.,]\d{2}$/;
// Cifra con separadores de miles mal leídos por el OCR ("1111,442,310.00"): debe tener al menos un separador de miles
const LOOSE_AMOUNT_TOKEN_RE = /^\$?\d{1,4}(?:[.,]\d{3})+[.,]\d{2}$/;

// Cantidad = Vr. Total ÷ Vr. Unitario, con 2 decimales
function quantityFromTotal(totNum, unitNum) {
  return Math.round((totNum / unitNum) * 100) / 100;
}

// Cantidad para las facturas sin columna Cantidad. Lo normal es que sea un número entero
// y que cantidad × unitario dé el total (con la diferencia que deja redondear el unitario).
// Si no cuadra, con OCR casi siempre es un dígito mal leído del unitario ("90,959.95" por
// "90,959.96", "29,561.93" por "29,561.98"): se prueba cambiar un solo dígito y se acepta
// solo si hay una única opción que da una cantidad entera exacta al centavo.
function resolveQuantity(totNum, unitNum, ocr) {
  const fits = (q, u) => Math.abs(q * u - totNum) <= Math.max(1, q * 0.005);
  const whole = Math.round(totNum / unitNum);
  if (whole > 0 && fits(whole, unitNum)) return { cant: whole, unit: unitNum, unitFixed: false, notWhole: false };
  if (ocr) {
    const digits = String(Math.round(unitNum * 100));
    const found = [];
    for (let i = 0; i < digits.length; i++) {
      for (let d = 0; d <= 9; d++) {
        if (String(d) === digits[i] || (i === 0 && d === 0)) continue;
        const u = parseInt(digits.slice(0, i) + d + digits.slice(i + 1), 10) / 100;
        const q = Math.round(totNum / u);
        if (q > 0 && Math.abs(q * u - totNum) < 0.005) found.push({ u, q });
      }
    }
    if (found.length === 1) return { cant: found[0].q, unit: found[0].u, unitFixed: true, notWhole: false };
  }
  return { cant: quantityFromTotal(totNum, unitNum), unit: unitNum, unitFixed: false, notWhole: true };
}
const toCents = v => Math.round(Number(v) * 100);

function stripAccentsJs(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '');
}

const SPANISH_NUMBER_WORDS = {
  cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9,
  diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19,
  veinte: 20, veintiun: 21, veintiuno: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25,
  veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29,
  treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90,
  cien: 100, ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500,
  seiscientos: 600, setecientos: 700, ochocientos: 800, novecientos: 900
};

// "Mil ciento treinta y dos millones trescientos catorce mil..." → 1132314...
function spanishWordsToNumber(words) {
  let millions = 0;
  let thousands = 0;
  let current = 0;
  let found = false;
  for (const w of words) {
    if (Object.prototype.hasOwnProperty.call(SPANISH_NUMBER_WORDS, w)) {
      current += SPANISH_NUMBER_WORDS[w];
      found = true;
    } else if (w === 'mil') {
      thousands += (current || 1);
      current = 0;
      found = true;
    } else if (w === 'millon' || w === 'millones') {
      millions += (thousands * 1000 + current) || 1;
      thousands = 0;
      current = 0;
      found = true;
    }
  }
  return found ? millions * 1e6 + thousands * 1000 + current : null;
}

// Total del documento escrito en "Valor en Letras". En un PDF escaneado es la lectura
// más confiable: las palabras se leen mejor que las cifras en negrilla.
function amountFromValorEnLetras(fullText) {
  const m = fullText.match(/Valor\s+en\s+Letras\s*:?([\s\S]*?)(?:Forma\s+de\s+pago|Medio\s+de\s+pago|Condiciones\s+de\s+Pago|Observaciones|$)/i);
  if (!m) return null;
  const words = stripAccentsJs(m[1]).toLowerCase().split(/[^a-z]+/).filter(Boolean);
  const pesosIdx = words.indexOf('pesos');
  if (pesosIdx === -1) return null;
  const intPart = spanishWordsToNumber(words.slice(0, pesosIdx));
  if (intPart === null) return null;
  let cents = 0;
  const conIdx = words.indexOf('con', pesosIdx);
  if (conIdx !== -1) {
    const centIdx = words.findIndex((w, i) => i > conIdx && /^cent/.test(w));
    if (centIdx !== -1) cents = spanishWordsToNumber(words.slice(conIdx + 1, centIdx)) || 0;
  }
  return intPart + cents / 100;
}

// Totales del documento leídos en sitios distintos de la página
function extractDocumentTotals(fullText) {
  const NUM = '(\\d{1,3}(?:[.,]\\d{3})*[.,]\\d{2}|\\d[\\d.,]*\\d)';
  const pick = re => {
    const m = fullText.match(re);
    return m ? parseDocAmount(m[1]) : null;
  };
  const aPagar = pick(new RegExp('Total\\s*a\\s*Pagar\\s*:?\\s*\\$?\\s*' + NUM, 'i'));
  return {
    bruto: pick(new RegExp('Total\\s*Bruto\\s*:?\\s*\\$?\\s*' + NUM, 'i')),
    // Las notas crédito dicen solo "Total"
    aPagar: aPagar !== null ? aPagar : pick(new RegExp('(?:^|\\s)Total\\s*:?\\s*\\$?\\s*' + NUM, 'i')),
    cuota: pick(new RegExp('Cuota\\s+No\\.?\\s*\\d+[\\s\\S]{0,90}?\\$\\s*' + NUM, 'i')),
    iva: pick(new RegExp('IVA\\s*\\d*\\s*%?[^\\d\\n]{0,3}\\s*\\$?\\s*' + NUM, 'i')),
    letras: amountFromValorEnLetras(fullText)
  };
}

// Compara la suma de los ítems con los totales del documento. Si el total del ítem no
// coincide pero al menos dos lecturas del documento sí coinciden entre ellas, se usa ese
// valor (solo con un ítem). Si no hay forma de confirmarlo, deja un aviso para revisar.
function reconcileItemsWithTotals(items, totals, ocr = false) {
  const warnings = [];
  let corrected = false;
  const ivaVal = totals.iva;
  const ivaKnownZero = ivaVal !== null && toCents(ivaVal) === 0;
  const ivaPositive = ivaVal !== null && toCents(ivaVal) > 0;

  const refs = [];
  if (totals.bruto !== null) refs.push({ src: 'bruto', v: totals.bruto });
  [['letras', totals.letras], ['aPagar', totals.aPagar], ['cuota', totals.cuota]].forEach(([src, v]) => {
    if (v !== null && v !== undefined) refs.push({ src, v: ivaPositive ? v - ivaVal : v });
  });

  const sum = items.reduce((acc, it) => acc + (Number(it.totNum) || 0), 0);
  const agrees = refs.some(r => toCents(r.v) === toCents(sum));

  if (refs.length > 0 && !agrees) {
    const groups = new Map();
    refs.forEach(r => {
      const k = toCents(r.v);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(r.src);
    });
    let best = null;
    groups.forEach((srcs, k) => {
      if (srcs.length >= 2 && (!best || srcs.length > best.srcs.length)) best = { k, srcs };
    });
    const safe = best && (ivaKnownZero || best.srcs.includes('bruto'));
    if (safe && items.length === 1) {
      const it = items[0];
      it.totNum = best.k / 100;
      if (it.unitFromTotal) it.unitNum = it.cantNum > 0 ? it.totNum / it.cantNum : it.totNum;
      if (it.qtyFromTotal && it.unitNum > 0) {
        const q = resolveQuantity(it.totNum, it.unitNum, ocr);
        it.cantNum = q.cant;
        it.unitNum = q.unit;
        it.qtyNotWhole = q.notWhole;
      }
      corrected = true;
    } else {
      warnings.push(`el valor leído (${formatCurrencyCopJs(sum).trim()}) no cuadra con el total del documento`);
    }
  } else if (refs.length === 0) {
    warnings.push('no se encontró el total del documento para verificar el valor');
  }

  items.forEach(it => {
    if (it.checkValue) warnings.push(`en el ítem ${it.itemIdx} la cantidad o el valor unitario se leyó sin decimales`);
    if (it.qtyNotWhole && ocr) warnings.push(`en el ítem ${it.itemIdx} Vr. Total ÷ Vr. Unitario no da una cantidad entera: revisa el valor unitario`);
    if (it.unitFromTotal || it.qtyFromTotal || !(it.cantNum > 0) || !(it.unitNum > 0)) return;
    const tol = Math.max(1, it.cantNum * 0.005);
    if (Math.abs(it.cantNum * it.unitNum - it.totNum) > tol) {
      warnings.push(`en el ítem ${it.itemIdx} cantidad × valor unitario no da el valor total`);
    }
  });

  return { warnings, corrected, agrees };
}

function itemsAgreeWithTotals(items, totals) {
  if (!items || items.length === 0) return false;
  const sum = items.reduce((acc, it) => acc + (Number(it.totNum) || 0), 0);
  const ivaPositive = totals.iva !== null && toCents(totals.iva) > 0;
  const refs = [totals.bruto, totals.letras, totals.aPagar, totals.cuota]
    .filter(v => v !== null && v !== undefined)
    .map((v, i) => (i > 0 && ivaPositive) ? v - totals.iva : v);
  return refs.some(v => toCents(v) === toCents(sum));
}

// ============================================================================
// CORRECCIONES PARA TEXTO LEÍDO CON OCR
// ============================================================================

function levenshteinJs(a, b) {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

// Devuelve el valor conocido más parecido si está a 1-2 letras de distancia y no hay empate
function snapToKnown(value, knownList, maxDist) {
  if (!value || knownList.includes(value)) return value;
  let best = null;
  let bestD = Infinity;
  let tie = false;
  for (const k of knownList) {
    const d = levenshteinJs(value, k);
    if (d < bestD) {
      bestD = d;
      best = k;
      tie = false;
    } else if (d === bestD) {
      tie = true;
    }
  }
  return (best && bestD <= maxDist && !tie) ? best : value;
}

// Contratos conocidos (mismo listado de Planos SUI). Sirve para corregir letras que el OCR
// confunde en los códigos, como S↔5 en "GEAM-SG-CI-S9-2026-03-11".
const KNOWN_CONTRACTS = [
  'GEAM-EFG-CUS-MR-2023-2027', 'GEAM-EFG-CUS-MIXM-2024-2026', 'GEAM-EFG-CFC-BL-2026-2027', 'GEAM-EFG-CFC-R-2025',
  'GEAM-E2-CF-BUL-2024-2025', 'GEAM-E2-CFC-2024-2026', 'GEAM-E2-CFC-TUC-2025-2026', 'GEAM-E2-OC-2025-2026',
  'GEAM-EPM-MC-2024-2027', 'GEAM-EPM-S9-2024-2029', 'GEAM-GC-BUL-R-2024-2026', 'GEAM-GC-CFC-BUL-2024-2026',
  'GEAM-GC-CFC-N-2024-2026', 'GEAM-GC-CI-S9-2026-03-11', 'GEAM-GC-S9-2024-2034', 'GEAM-GCK-TMG-CF-2022-2025',
  'GEAM-GCK-TMG-CI-2022-2025', 'GEAM-GCK-TMG-CI-2025', 'GEAM-HOL-BL-2026-0420', 'GEAM-HOL-BL-2026-0724',
  'GEAM-HOL-BL-2026-0822', 'GEAM-PRL-2023-2024', 'GEAM-SG-BM-2024-2025', 'GEAM-SG-CFC-CG-2024-2026',
  'GEAM-SG-CFC-CG-20242026', 'GEAM-SG-CFC-CTG-2026', 'GEAM-SG-CFC-YR-2024-2025', 'GEAM-SG-CI-S9-2026-03-11',
  'GEAM-SG-S9-CI-2026-1', 'GEAM-SG-S9-CI-2026-2', 'GEAM-SG-S9-2024-2034', 'GEAM-VTI-CFC-2024-2026',
  'GEAM-VTI-CFR-2024-2026'
];

// Palabras que aparecen en las descripciones; el OCR a veces cambia o se come una letra
const OCR_DESCRIPTION_VOCABULARY = [
  'SUMINISTRO', 'RETRIBUCION', 'GESTOR', 'MERCADO', 'TRANSPORTE', 'NATURAL', 'REGULADO', 'ENTREGA',
  'PUNTO', 'CAPACIDAD', 'INTERRUMPIBLE', 'FIRME', 'PRIMA', 'INTERIOR', 'CUSIANA', 'CONCHITA', 'MARIA',
  'MAMONAL', 'TERMONORTE', 'BALLENA', 'CARTAGENA', 'BARRANQUILLA', 'JOBO', 'SINU',
  'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'
];

function fixOcrDescription(desc) {
  return String(desc || '').replace(/[A-ZÁÉÍÓÚÑ]{6,}/g, word => {
    const plain = stripAccentsJs(word);
    if (OCR_DESCRIPTION_VOCABULARY.includes(plain)) return word;
    return snapToKnown(plain, OCR_DESCRIPTION_VOCABULARY, plain.length >= 9 ? 2 : 1);
  });
}

// ============================================================================
// LECTURA DE LA TABLA DE ÍTEMS
// ============================================================================

// Quita del final del renglón el "Nombre producto" cuando repite palabras que ya están antes
// en la descripción: "SUMINISTRO GAS NATURAL MERCADO NO REGULADO MES SUMINISTRO GAS NATURAL"
// → "SUMINISTRO GAS NATURAL MERCADO NO REGULADO MES". Debe repetir al menos 2 palabras seguidas.
function dropRepeatedProductName(tokens) {
  const norm = t => stripAccentsJs(t).toUpperCase().replace(/[^A-Z0-9]/g, '');
  const w = tokens.map(norm);
  const n = w.length;
  for (let k = Math.floor(n / 2); k >= 2; k--) {
    const suffix = w.slice(n - k).join(' ');
    for (let j = 0; j + k <= n - k; j++) {
      if (w.slice(j, j + k).join(' ') === suffix) return tokens.slice(0, n - k);
    }
  }
  return tokens;
}

// Busca al final del renglón las dos cifras del ítem (penúltima y última columna).
// Con OCR la cifra grande del total sale a veces deformada: "1111.442310.00",
// "111144231000“" o "1,111442310.00 111,442,". Por eso se acepta cualquier grupo de
// cifras (con o sin separadores) y, si sobran, se prefieren las que terminan en decimales.
// El total mal leído se corrige luego con el Total Bruto y el "Valor en Letras".
function pickRowAmounts(toks) {
  const clean = t => String(t).replace(/^[^\d$]+|[^\d]+$/g, '');
  const isNum = t => {
    const c = clean(t);
    return /^\$?\d[\d.,]*$/.test(c) && c.replace(/\D/g, '').length >= 3;
  };
  const hasDecimals = t => /[.,]\d{2}$/.test(clean(t));
  let start = toks.length;
  while (start > 0 && isNum(toks[start - 1])) start--;
  const run = [];
  for (let i = start; i < toks.length; i++) run.push(i);
  if (run.length < 2) return null;
  // Al menos una cifra con decimales: así no se toma un renglón que solo termina en años o códigos
  const dec = run.filter(i => hasDecimals(toks[i]));
  if (dec.length === 0) return null;
  let aIdx, bIdx;
  if (dec.length >= 2) {
    aIdx = dec[dec.length - 2];
    bIdx = dec[dec.length - 1];
  } else {
    // Una sola cifra con decimales: es el penúltimo valor y lo que sigue es el total deformado
    aIdx = dec[0];
    bIdx = aIdx + 1 < toks.length ? aIdx + 1 : null;
    if (bIdx === null) {
      bIdx = aIdx;
      aIdx = aIdx - 1;
      if (aIdx < start) return null;
    }
  }
  // aSuspect: la penúltima cifra (cantidad o unitario) no trae decimales, puede estar mal leída
  return { aIdx, a: clean(toks[aIdx]), b: clean(toks[bIdx]), aSuspect: !hasDecimals(toks[aIdx]) };
}

// Lector por columnas. Mira los títulos de la tabla (Ítem, Cantidad, Vr. Unitario, Vr. Total)
// y calcula el valor que falte. Reconoce los tres formatos de Siigo:
//   Factura:          Ítem | Cantidad | Descripción | Vr. Unitario | Vr. Total
//   Factura producto: Ítem | Descripción | Nombre producto | Vr. Unitario | Vr. Total  (cantidad = total ÷ unitario)
//   Nota crédito:     Ítem | Descripción | Cantidad | Vr. Total                       (unitario = total ÷ cantidad)
// El número de ítem puede venir en el primer renglón o centrado en el segundo.
function parseItemsTable(lines, ocr = false) {
  const headerIdx = lines.findIndex(l => /Descripci/i.test(l) && /Total/i.test(l) && /(?:[ÍIíil1]tem|Cantidad|Unitario)/i.test(l));
  if (headerIdx === -1) return [];
  const header = lines[headerIdx];
  // Con OCR los títulos salen partidos o con una letra cambiada ("U nitario", "Uniterio")
  const compact = header.replace(/\s+/g, '');
  const hasProduct = /Nombre\s*producto/i.test(header);
  // El formato con "Nombre producto" siempre trae Vr. Unitario (a veces en dos renglones)
  const hasUnit = /Uni\S?ario|nitario/i.test(compact) || hasProduct;
  const hasQty = /Cantidad/i.test(compact);
  const qtyFirst = /Cantidad[\s\S]*Descripci/i.test(header);
  // Con OCR a veces se pierde una coma de miles ("1111,442,310.00"); se acepta igual
  const isAmt = t => AMOUNT_TOKEN_RE.test(t) || LOOSE_AMOUNT_TOKEN_RE.test(t);

  const items = [];
  let cur = null;
  for (let i = headerIdx + 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (/Total\s*\.?\s*items|Valor\s+en\s+Letras|Forma\s+de\s+pago|Total\s+Bruto|Total\s+a\s+Pagar|Condiciones\s+de\s+Pago|Observaciones/i.test(line)) break;
    // Signos sueltos que el OCR deja por bordes o manchas ("�", "'", "*", "|") estorban para
    // reconocer las cifras del final del renglón; se quitan (se conservan "-" y "/")
    let toks = line.split(/\s+/).filter(t => t && (/[A-Za-z0-9ÁÉÍÓÚÑáéíóúñ]/.test(t) || /^[-–\/]$/.test(t)));
    const picked = pickRowAmounts(toks);

    if (picked) {
      // Renglón con los valores del ítem
      let body = toks.slice(0, picked.aIdx);
      // Formato con "Nombre producto": el nombre del producto queda pegado al final de la
      // descripción y casi siempre repite parte de ella ("... MES SUMINISTRO GAS NATURAL")
      if (hasProduct) body = dropRepeatedProductName(body);
      const a = picked.a;
      const b = picked.b;
      // Número de ítem al inicio ("1", "2", o un símbolo suelto que el OCR leyó en su lugar)
      // Con OCR puede salir doble ("2 1 RETRIBUCION...")
      for (let k = 0; k < 2 && body.length >= 2 && /^(?:\d{1,2}\.?|[^A-Za-z0-9ÁÉÍÓÚÑáéíóúñ$]{1,2})$/.test(body[0]); k++) body = body.slice(1);
      const totNum = parseDocAmount(b);
      let cantNum = 1;
      let unitNum;
      let unitFromTotal = false;
      let qtyFromTotal = false;
      let unitFixed = false;
      let qtyNotWhole = false;
      let descTokens = body;
      if (hasUnit && qtyFirst) {
        unitNum = parseDocAmount(a);
        if (body.length && isAmt(body[0])) {
          cantNum = parseDocAmount(body[0]);
          descTokens = body.slice(1);
        }
      } else if (hasUnit) {
        // Sin columna Cantidad: cantidad = Vr. Total ÷ Vr. Unitario
        unitNum = parseDocAmount(a);
        if (!hasQty && unitNum > 0 && totNum > 0) {
          const q = resolveQuantity(totNum, unitNum, ocr);
          cantNum = q.cant;
          unitNum = q.unit;
          unitFixed = q.unitFixed;
          qtyNotWhole = q.notWhole;
          qtyFromTotal = true;
        }
      } else {
        // Sin columna Vr. Unitario: unitario = Vr. Total ÷ Cantidad
        cantNum = parseDocAmount(a);
        unitFromTotal = true;
        unitNum = cantNum > 0 ? totNum / cantNum : totNum;
      }
      cur = { itemIdx: String(items.length + 1), cantNum, unitNum, totNum, unitFromTotal, qtyFromTotal, checkValue: picked.aSuspect, unitFixed, qtyNotWhole, descParts: [descTokens.join(' ')] };
      items.push(cur);
    } else if (cur) {
      // Continuación de la descripción; puede traer el número de ítem centrado al inicio
      if (toks.length > 1 && /^\d{1,2}\.?$/.test(toks[0]) && parseInt(toks[0], 10) === items.length) toks = toks.slice(1);
      const letters = toks.join('').replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g, '').length;
      if (letters < 4 && !toks.some(isAmt)) continue; // Ruido: bordes de tabla o texto del margen
      cur.descParts.push(toks.join(' '));
    }
  }
  return items.map(it => ({
    itemIdx: it.itemIdx,
    cantNum: it.cantNum,
    unitNum: it.unitNum,
    totNum: it.totNum,
    unitFromTotal: it.unitFromTotal,
    qtyFromTotal: it.qtyFromTotal,
    checkValue: it.checkValue,
    unitFixed: it.unitFixed,
    qtyNotWhole: it.qtyNotWhole,
    descRaw: it.descParts.join(' ').trim()
  }));
}

// Lector original (se conserva tal cual para los PDF con texto que ya se leían bien)
function parseItemsLegacy(lines, fullText, isNC) {
  const itemRows = [];
  let usedFallback = false;

  if (isNC) {
    // En Notas de Crédito
    let cantStr = '1.00';
    let totStr = '0.00';
    let descParts = [];

    let inTable = false;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/Ítem.*Descripción.*Cantidad.*Vr\.\s*Total/i.test(line)) {
        inTable = true;
        continue;
      }
      if (inTable) {
        if (/Total items|Condiciones de Pago|Total Bruto|Observaciones/i.test(line)) {
          break;
        }

        // Caso: "1 3,882,100,550.00"
        const mItemTot = line.match(/^(\d+)\s+([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{2}))$/);
        if (mItemTot) {
          totStr = mItemTot[2];
          continue;
        }

        // Caso: "...PUNTO DE 155,000.00" (Antes del total y sin TRM)
        if (totStr === '0.00' && !line.includes('TRM') && !line.includes('$')) {
          const mCantEnd = line.match(/^(.*?)\s+([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{2}))$/);
          if (mCantEnd) {
            descParts.push(mCantEnd[1].trim());
            cantStr = mCantEnd[2];
            continue;
          }
        }

        descParts.push(line.trim());
      }
    }

    if (totStr === '0.00') {
      usedFallback = true;
      const mTot = fullText.match(/Total\s*Bruto\s*[:\s]*([\d\.,]+)/i) || fullText.match(/Total\s*a\s*Pagar\s*[:\s]*([\d\.,]+)/i);
      if (mTot) totStr = mTot[1].trim();
    }

    const tNum = smartParseNumberJs(totStr);
    const cNum = smartParseNumberJs(cantStr) || 1.0;
    const uNum = (tNum > 0 && cNum > 0) ? (tNum / cNum) : 0.0;

    itemRows.push({
      itemIdx: '1',
      cantRaw: cantStr,
      descRaw: descParts.join(' '),
      unitRaw: uNum,
      totRaw: tNum,
      unitFromTotal: true
    });
  } else {
    // Facturas de Venta
    let inTable = false;
    let pendingDesc = [];
    let pendingCant = null;

    const regexNumsOnly = /^(\d+)\s+([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{2})?)\s+([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{2})?)\s+([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{2})?)$/;
    const regexFullLine = /^(\d+)\s+([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{2})?)\s+([A-Za-z0-9ÁÉÍÓÚÑ\s\.\-_]+?)\s+([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{2})?)\s+([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{2})?)$/;
    const regexIndexUnitTot = /^(\d+)\s+([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{2})?)\s+([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{2})?)$/;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/Ítem.*Cantidad.*Descripción.*Vr\.\s*Unitario.*Vr\.\s*Total/i.test(line)) {
        inTable = true;
        continue;
      }
      if (inTable) {
        if (/Total items|Valor en Letras|Forma de pago|Total Bruto|Total a Pagar/i.test(line)) {
          break;
        }

        const mFull = line.match(regexFullLine);
        const mNums = line.match(regexNumsOnly);
        const mIdxUT = line.match(regexIndexUnitTot);

        if (mFull) {
          let itemDesc = (pendingDesc.join(' ') + ' ' + mFull[3]).trim();
          pendingDesc = [];
          pendingCant = null;

          itemRows.push({
            itemIdx: mFull[1],
            cantRaw: mFull[2],
            descRaw: itemDesc,
            unitRaw: mFull[4],
            totRaw: mFull[5]
          });
        } else if (mNums) {
          let itemDesc = pendingDesc.join(' ');
          pendingDesc = [];
          pendingCant = null;

          itemRows.push({
            itemIdx: mNums[1],
            cantRaw: mNums[2],
            descRaw: itemDesc,
            unitRaw: mNums[3],
            totRaw: mNums[4]
          });
        } else if (mIdxUT) {
          const cantRaw = pendingCant || '1.00';
          let itemDesc = pendingDesc.join(' ');
          pendingDesc = [];
          pendingCant = null;

          itemRows.push({
            itemIdx: mIdxUT[1],
            cantRaw,
            descRaw: itemDesc,
            unitRaw: mIdxUT[2],
            totRaw: mIdxUT[3]
          });
        } else {
          const mCantPrefix = line.match(/^([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{2})?)\s+(.*)$/);
          if (mCantPrefix) {
            pendingCant = mCantPrefix[1];
            pendingDesc.push(mCantPrefix[2].trim());
          } else if (itemRows.length > 0 && !line.startsWith('Total') && !line.startsWith('Valor')) {
            const lastItem = itemRows[itemRows.length - 1];
            if (!lastItem.descRaw.includes('TRM') || line.includes('TRM') || line.includes('ENTREGA') || line.includes('$')) {
              lastItem.descRaw += ' ' + line.trim();
            } else {
              pendingDesc.push(line.trim());
            }
          } else {
            pendingDesc.push(line.trim());
          }
        }
      }
    }

    if (itemRows.length === 0) {
      usedFallback = true;
      let totStr = '0.00';
      const mTot = fullText.match(/Total\s*Bruto\s*[:\s]*([\d\.,]+)/i) || fullText.match(/Total\s*a\s*Pagar\s*[:\s]*([\d\.,]+)/i);
      if (mTot) totStr = mTot[1].trim();

      let cantStr = '1.00';
      const mCant = fullText.match(/Cantidad\s*[:\s]*([\d\.,]+)/i);
      if (mCant) cantStr = mCant[1].trim();

      const tNum = smartParseNumberJs(totStr);
      const cNum = smartParseNumberJs(cantStr) || 1.0;
      const uNum = tNum / cNum;

      itemRows.push({
        itemIdx: '1',
        cantRaw: cantStr,
        descRaw: fullText,
        unitRaw: uNum,
        totRaw: tNum,
        unitFromTotal: true
      });
    }
  }

  const items = itemRows.map(it => ({
    itemIdx: it.itemIdx,
    cantNum: smartParseNumberJs(it.cantRaw) || 1.0,
    unitNum: smartParseNumberJs(it.unitRaw),
    totNum: smartParseNumberJs(it.totRaw),
    unitFromTotal: !!it.unitFromTotal,
    descRaw: it.descRaw
  }));
  return { items, usedFallback };
}

// PARSEADOR OFICIAL DE PÁGINAS PDF (Idéntico a extract_rows_from_doc_page de Python)
// opts.ocr = true cuando las líneas vienen de OCR (activa correcciones de lectura)
function parsePageLinesJs(lines, pageNum, opts = {}) {
  const ocr = !!opts.ocr;
  const fullText = lines.join('\n');
  const isNC = /Nota\s*(?:Electr\S*\s*)?Cr\S{1,2}dito/i.test(fullText);
  const tipo = isNC ? 'NOTA DE CREDITO' : 'FACTURA';
  const warnings = [];

  // Consecutivo Factura / NC
  let refDoc = 'NA';
  let targetFilename = '';
  let facturaCol = '';

  if (isNC) {
    // "No. 1- 146"; con OCR también "No. 1 146" (sin guion)
    const mNC = fullText.match(/Nota\s*(?:Electr\S*\s*)?Cr\S{1,2}dito[\s\S]{0,200}?\bN[oO°º]\s*\.?[ \t.,:;]*(?:(\d{1,3})[ \t]*(?:[-–][ \t]*|[ \t]+))?([A-Za-z0-9]+)/i);
    let ncNum = (mNC && mNC[2]) ? mNC[2].trim() : null;
    if (!ncNum) {
      // Con OCR el título puede traer letras sueltas en medio: se busca "No. 1- 149" en cualquier renglón
      const mNoAlone = fullText.match(/(?:^|\s)N[oO°º]\s*\.?[ \t.,:;]*\d{1,3}[ \t]*(?:[-–][ \t]*|[ \t]+)(\d{2,6})\b/m);
      if (mNoAlone) ncNum = mNoAlone[1];
    }
    if (!ncNum) {
      ncNum = String(pageNum);
      warnings.push('no se pudo leer el número de la nota crédito');
    }
    facturaCol = `NC-${ncNum}`;

    const mFV = fullText.match(/(?<!A esta )Factura\s+de\s+Venta\s*[:\s]+([A-Za-z]{0,3}\s*[-–]?\s*\d+)/i);
    const rawFv = mFV ? mFV[1].replace(/\s+/g, '') : '';
    const digitsMatch = rawFv.match(/\d+/);
    const digitsFv = digitsMatch ? digitsMatch[0] : rawFv;
    if (!digitsFv) warnings.push('no se pudo leer la factura a la que aplica la nota crédito');

    refDoc = rawFv.startsWith('B-') ? `No. ${rawFv}` : `No. B-${digitsFv}`;
    targetFilename = digitsFv ? `NC-${ncNum} FV-${digitsFv}.pdf` : `NC-${ncNum}.pdf`;
  } else {
    // "No. B 2658"; con OCR también "No. . B 2659", "No. o. B 2673" o "No. o- B 2670"
    // Con OCR el título puede traer letras sueltas en medio ("Factura Electrónica Ani de Venta")
    const mFV = fullText.match(/Factura\s+Electr\S*\s+(?:\S{1,4}\s+)?de\s+Venta[\s\S]{0,200}?\bN[oO°º][^A-Z0-9\n]{0,6}(?:[oO][.\-]\s*)?([A-Z]{1,3})\s*[-–]?\s*(\d{3,})/);
    // Si aun así no aparece, se busca el "No. B 2695" en cualquier renglón; con OCR también
    // sale "No o B 2697", "No. O. B 2722" o "No_B o. 2699"
    const mNoAlone = mFV ? null : fullText.match(/(?:^|[\s.])N[oO°º][^A-Z0-9\n]{0,6}(?:[oO][.\-]\s*)?([A-Z]{1,3})[^A-Za-z0-9\n]{0,3}(?:[oO][.\-]?\s*)?(\d{3,6})\b/m);
    let pref = null;
    let num = null;
    if (mFV) {
      pref = mFV[1];
      num = mFV[2];
    } else if (mNoAlone) {
      pref = mNoAlone[1];
      num = mNoAlone[2];
    } else {
      // Al menos 3 cifras: con menos se tomaba un número suelto del encabezado ("No. B-5")
      const mOld = fullText.match(/Factura\s*(?:Electr[óo]nica)?\s*(?:de\s*Venta)?[\s\S]{0,100}?No\.?\s*([A-Za-z]+)?\s*[-– ]?\s*(\d{3,})/i);
      pref = (mOld && mOld[1]) ? mOld[1].trim() : 'B';
      num = (mOld && mOld[2]) ? mOld[2].trim() : null;
    }
    if (!num) {
      num = String(pageNum);
      warnings.push('no se pudo leer el número de la factura');
    }
    // El pie de la factura dice "prefijo B desde el número ...": con OCR se usa ese prefijo
    // cuando el del título salió con otra letra ("No. E 2698")
    const mPref = fullText.match(/prefijo\s+([A-Z]{1,3})\s+desde/);
    if (ocr && mPref && pref !== mPref[1] && String(pref || '').length === mPref[1].length) pref = mPref[1];
    facturaCol = `No. ${pref}-${num}`;
    targetFilename = `FC. ${num}.pdf`;
  }

  // Fecha
  let fecha = 'NA';
  const mFec = fullText.match(/Generaci\S{1,2}n[^\d]{0,8}?([0-9]{2}[\/\-][0-9]{2}[\/\-][0-9]{4})/i);
  if (mFec) {
    fecha = mFec[1].replace(/-/g, '/');
  } else {
    const mFecNC = fullText.match(/Fecha\s+Nota\s+Cr\S{1,2}dito\s*[:\s]+([0-9]{4})-([0-9]{2})-([0-9]{2})/i);
    if (mFecNC) {
      fecha = `${mFecNC[3]}/${mFecNC[2]}/${mFecNC[1]}`;
    }
  }

  // NIT & Cliente (Buscar después de 'Señores' para no tomar el NIT del emisor)
  // Con OCR "Señores" puede salir partido ("Señ eñores")
  let nit = 'NA';
  let cliente = 'NA';
  const SENORES_RE = /Se\S{0,3}\s?\S{0,3}ores/;
  const mSen = fullText.match(SENORES_RE);
  if (mSen) {
    const postSen = fullText.substring(mSen.index);
    const mNit = postSen.match(/NIT\s*[:\s]+(\d[0-9\.\-]*\d)/i);
    if (mNit) nit = mNit[1].trim();
  }
  if (nit === 'NA') {
    // Respaldo: el primer NIT de la página que no sea el de GEAM (emisor)
    const allNits = Array.from(fullText.matchAll(/NIT\s*[:\s]+(\d[0-9\.\-]*\d)/gi)).map(m => m[1].trim());
    const clientNit = allNits.find(n => !n.startsWith(OWN_NIT_PREFIX));
    if (clientNit) nit = clientNit;
  }
  if (ocr && nit !== 'NA') nit = snapToKnown(nit, Object.keys(KNOWN_CLIENTS), 1);

  if (KNOWN_CLIENTS[nit]) {
    cliente = KNOWN_CLIENTS[nit];
  } else {
    const mCli = fullText.match(/Se\S{0,3}\s?\S{0,3}ores\s*[:\s]+([^\n\r]+)/i);
    if (mCli) {
      cliente = mCli[1].split(/NIT|Tel[ée]fono|Direcci|Generaci|Expedici|Vencimiento|Fecha/i)[0].trim() || 'NA';
    }
  }

  // Observaciones & Contrato
  let contrato = 'NA';
  let observaciones = 'NA';
  const mObsBlock = fullText.match(/Observaciones\s*[:\s\n\r]+([^\n\r]+(?:\n[^\n\r]+)?)/i);
  if (mObsBlock) {
    let obsText = mObsBlock[1].split('A esta factura')[0].split('Total Bruto')[0].split(/CUDE|CUFE/)[0];
    // Quitar renglones de basura (restos del OCR) y guiones sueltos al final
    obsText = obsText.split('\n').filter(l => l.replace(/[^A-Za-z0-9]/g, '').length >= 3).join(' ').replace(/[\s\-–—|]+$/, '').trim();
    const mCto = obsText.match(/([A-Z0-9]+-[A-Z0-9]+-[A-Z0-9\-_]+)/);
    if (mCto) {
      contrato = ocr ? snapToKnown(mCto[1], KNOWN_CONTRACTS, 2) : mCto[1];
      const rest = obsText.replace(mCto[1], '').replace('CONTRATO:', '').trim();
      if (rest && rest.length > 2 && !rest.includes('SPOT')) observaciones = rest;
    } else if (obsText && obsText.toUpperCase() !== 'NA') {
      observaciones = obsText;
    }
  }

  // Ítems: se prueban los dos lectores y se queda el que cuadra con los totales del documento
  const totals = extractDocumentTotals(fullText);
  const tableItems = parseItemsTable(lines, ocr);
  const legacy = parseItemsLegacy(lines, fullText, isNC);
  const ordered = ocr
    ? [tableItems, legacy.usedFallback ? [] : legacy.items]
    : [legacy.usedFallback ? [] : legacy.items, tableItems];
  const candidates = ordered.filter(c => c && c.length > 0);
  let itemRows = candidates.find(c => itemsAgreeWithTotals(c, totals)) || candidates[0] || legacy.items;
  // Ninguno de los dos lectores encontró los renglones de la tabla: no usar el texto de toda la página como concepto
  const noTable = candidates.length === 0;
  if (noTable) warnings.push('no se pudo leer la tabla de ítems (revisa concepto, cantidad y valor unitario)');

  const check = reconcileItemsWithTotals(itemRows, totals, ocr);
  warnings.push(...check.warnings);

  // Generar filas para la tabla
  const results = [];
  itemRows.forEach(item => {
    let desc = (noTable ? '' : (item.descRaw || fullText)).replace(/\s+/g, ' ').trim();
    if (ocr) desc = fixOcrDescription(desc);
    const concepto = cleanConceptoJs(desc);

    // Periodo
    let periodo = 'NA';
    for (const m of MONTHS) {
      if (new RegExp('\\b' + m + '\\b', 'i').test(desc) || new RegExp('\\bMES\\s+DE\\s+' + m + '\\b', 'i').test(fullText)) {
        periodo = m;
        break;
      }
    }

    // Pto Entrega (Buscar en la descripción del ítem)
    let ptoEntrega = 'NA';
    const mPto = desc.match(/PUNTO\s+DE\s+ENTREGA\s+([A-Za-z0-9\s]+?)(?:\.|\s+TRM|$)/i);
    if (mPto) {
      const cand = mPto[1].trim();
      for (const k of KNOWN_DELIVERY_POINTS) {
        if (cand.toUpperCase().includes(k)) {
          ptoEntrega = k;
          break;
        }
      }
      if (ptoEntrega === 'NA') ptoEntrega = cand;
    }

    // TRM Factura (Buscar en la descripción del ítem)
    let trmStr = 'NA';
    const mTrm = desc.match(/TRM\.?\s*\$?([0-9]{1,3}(?:[,\.][0-9]{3})*(?:[,\.][0-9]{2})?)/i);
    if (mTrm && !concepto.includes('RETRIBUCION')) {
      const cand = mTrm[1].trim();
      if (cand.length >= 4) {
        trmStr = formatCurrencyCopJs(cand);
      }
    }

    results.push({
      target_filename: targetFilename,
      targetFilename: targetFilename,
      FACTURA: facturaCol,
      'FECHA FACTURA': fecha,
      PERIODO: periodo,
      CLIENTE: cliente,
      NITCLIENTE: nit,
      CONCEPTO: concepto,
      'PTO ENTREGA': ptoEntrega,
      CANTIDAD: formatQuantityCopJs(item.cantNum),
      'VALOR UNITARIO': formatCurrencyCopJs(item.unitNum),
      'VALOR TOTAL': formatCurrencyCopJs(item.totNum, isNC),
      'TRM FACTURA': trmStr,
      TIPO: tipo,
      OBSERVACIONES: observaciones,
      CONTRATO: contrato,
      'NOTA CREDITO': 'NA',
      NOTA: refDoc,
      is_nc: isNC,
      has_credit_note: false,
      read_with_ocr: ocr,
      total_corrected: check.corrected,
      review_warning: warnings.length ? warnings.join('; ') : null
    });
  });

  return results;
}

// PROCESAMIENTO MODALIDAD 1: PDF Unido (Nombres oficiales y Facturas_Organizadas.zip)
async function startProcessingPdf() {
  if (!selectedPdfFile) return;
  showProgress("Iniciando análisis del archivo PDF mensual...", 10);

  try {
    const arrayBuffer = await selectedPdfFile.arrayBuffer();
    const pdfDocLib = await PDFLib.PDFDocument.load(arrayBuffer);
    const totalPages = pdfDocLib.getPageCount();

    showProgress(`Analizando texto de ${totalPages} páginas...`, 20);

    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
    const pdfJsDoc = await loadingTask.promise;

    const extractedRows = [];
    const documents = [];
    const zip = new JSZip();
    lastPdfDiagnostics = [];

    // 1) Texto de cada página con PDF.js
    const pageLines = [];
    for (let p = 1; p <= totalPages; p++) {
      showProgress(`Leyendo texto de la página ${p} de ${totalPages}...`, 20 + Math.floor((p / totalPages) * 10));
      const page = await pdfJsDoc.getPage(p);
      pageLines[p] = await extractLinesFromPage(page);
    }

    // 2) Las páginas sin texto (impresas como imagen) se leen con OCR, varias a la vez
    const ocrPageNums = [];
    for (let p = 1; p <= totalPages; p++) {
      if (pageLines[p].join('').replace(/\s+/g, '').length < OCR_MIN_TEXT_CHARS) ocrPageNums.push(p);
    }
    const ocrPages = ocrPageNums.length;
    if (ocrPages > 0) {
      showProgress(`El PDF no trae texto en ${ocrPages} página(s). Leyéndolas como imagen (OCR); puede tardar unos minutos...`, 30);
      const ocrLines = await ocrPagesInParallel(pdfJsDoc, ocrPageNums, (done, total) => {
        showProgress(`Leyendo con OCR: ${done} de ${total} páginas...`, 30 + Math.floor((done / total) * 55));
      });
      ocrLines.forEach((lines, p) => { pageLines[p] = lines; });
      await terminateOcrWorker();
    }

    // 3) Interpretar cada página y separarla en su propio PDF
    for (let p = 1; p <= totalPages; p++) {
      showProgress(`Organizando documento ${p} de ${totalPages}...`, 85 + Math.floor((p / totalPages) * 5));
      const usedOcr = ocrPageNums.includes(p);
      const lines = pageLines[p];
      const pageRows = parsePageLinesJs(lines, p, { ocr: usedOcr });
      lastPdfDiagnostics.push({ page: p, ocr: usedOcr, lines, rows: pageRows });

      // Crear archivo PDF individual de 1 página usando PDF-lib
      const singlePdf = await PDFLib.PDFDocument.create();
      const [copiedPage] = await singlePdf.copyPages(pdfDocLib, [p - 1]);
      singlePdf.addPage(copiedPage);
      const pdfBytes = await singlePdf.save();
      const pdfBlob = new Blob([pdfBytes], { type: 'application/pdf' });

      const finalName = pageRows[0].target_filename;
      const docId = `pdf_doc_${p}`;
      documentBlobs[docId] = pdfBlob;
      zip.file(finalName, pdfBlob);

      pageRows.forEach(rowItem => {
        rowItem.doc_id = docId;
        rowItem.filename = finalName;
        extractedRows.push(rowItem);
      });

      documents.push({
        id: docId,
        filename: finalName,
        info: pageRows[0]
      });
    }

    showProgress("Empaquetando Facturas_Organizadas.zip...", 90);
    generatedZipBlob = await zip.generateAsync({ type: "blob" });

    currentDocuments = documents;
    currentTableRows = sortRowsJs(linkCreditNotesToInvoicesClient(extractedRows), 'FECHA FACTURA', 'asc');

    hideProgress();
    displayResults();
    const ocrNote = ocrPages > 0 ? ` (${ocrPages} páginas leídas con OCR)` : '';
    showToast(`¡PDF dividido con éxito en ${documents.length} archivos con sus nombres oficiales!${ocrNote}`, 'success');
    reportReviewWarnings(extractedRows);

  } catch (err) {
    await terminateOcrWorker();
    hideProgress();
    showToast('Error al procesar PDF: ' + err.message, 'error');
  }
}

// PROCESAMIENTO MODALIDAD 2: ZIP o Múltiples PDFs (Extrayendo valores reales de cada PDF)
async function startProcessingZip() {
  showProgress("Analizando documentos PDF...", 15);
  try {
    const extractedRows = [];
    const documents = [];

    if (selectedZipFile) {
      const zip = await JSZip.loadAsync(selectedZipFile);
      const entries = Object.entries(zip.files).filter(([filename, fileObj]) => !fileObj.dir && filename.toLowerCase().endsWith('.pdf'));
      const totalEntries = entries.length;
      let count = 0;

      for (const [filename, fileObj] of entries) {
        count++;
        showProgress(`Leyendo ${filename} (${count} de ${totalEntries})...`, 15 + Math.floor((count / totalEntries) * 75));

        const arrayBuf = await fileObj.async("arraybuffer");
        const blob = new Blob([arrayBuf], { type: 'application/pdf' });
        const docId = `zip_file_${count}`;
        documentBlobs[docId] = blob;

        // Extraer texto y filas con PDF.js
        const loadingTask = pdfjsLib.getDocument({ data: arrayBuf });
        const pdfJsDoc = await loadingTask.promise;
        const numPages = pdfJsDoc.numPages;

        for (let p = 1; p <= numPages; p++) {
          const page = await pdfJsDoc.getPage(p);
          const { lines, ocr } = await getPageLines(page);
          const pageRows = parsePageLinesJs(lines, count, { ocr });

          pageRows.forEach(rowItem => {
            rowItem.doc_id = docId;
            rowItem.filename = filename;
            extractedRows.push(rowItem);
          });

          if (p === 1 && pageRows.length > 0) {
            documents.push({ id: docId, filename: filename, info: pageRows[0] });
          }
        }
      }
    } else if (selectedMultipleFiles.length > 0) {
      const totalFiles = selectedMultipleFiles.length;
      let count = 0;

      for (const file of selectedMultipleFiles) {
        count++;
        showProgress(`Leyendo ${file.name} (${count} de ${totalFiles})...`, 15 + Math.floor((count / totalFiles) * 75));

        const arrayBuf = await file.arrayBuffer();
        const docId = `multi_file_${count}`;
        documentBlobs[docId] = file;

        // Extraer texto y filas con PDF.js
        const loadingTask = pdfjsLib.getDocument({ data: arrayBuf });
        const pdfJsDoc = await loadingTask.promise;
        const numPages = pdfJsDoc.numPages;

        for (let p = 1; p <= numPages; p++) {
          const page = await pdfJsDoc.getPage(p);
          const { lines, ocr } = await getPageLines(page);
          const pageRows = parsePageLinesJs(lines, count, { ocr });

          pageRows.forEach(rowItem => {
            rowItem.doc_id = docId;
            rowItem.filename = file.name;
            extractedRows.push(rowItem);
          });

          if (p === 1 && pageRows.length > 0) {
            documents.push({ id: docId, filename: file.name, info: pageRows[0] });
          }
        }
      }
    }

    await terminateOcrWorker();
    currentDocuments = documents;
    currentTableRows = sortRowsJs(linkCreditNotesToInvoicesClient(extractedRows), 'FECHA FACTURA', 'asc');

    hideProgress();
    displayResults();
    showToast(`¡Cargados ${documents.length} archivos con sus valores reales extraídos!`, 'success');
    reportReviewWarnings(extractedRows);
  } catch (err) {
    await terminateOcrWorker();
    hideProgress();
    showToast('Error: ' + err.message, 'error');
  }
}

// MOSTRAR RESULTADOS Y POBLAR FILTROS
function displayResults() {
  isNCApplied = false;
  processedNCTableRows = [];
  reportReviewWarnings([]);
  currentAuditLog = [];

  document.getElementById('bannerNCStatus').classList.add('hidden');
  const btnApply = document.getElementById('btnApplyNC');
  btnApply.className = "px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold rounded-lg flex items-center space-x-1.5 shadow-sm transition";
  document.getElementById('lblBtnApplyNC').textContent = "Aplicar NC (Anular / Descuento)";

  populateFilterOptions();
  clearAllFilters(false);

  // Estado inicial de ordenamiento: Fecha más antigua a más reciente, luego Factura A-Z
  currentSortColumn = 'FECHA FACTURA';
  currentSortDirection = 'asc';
  updateSortIndicators();

  document.getElementById('resultsSection').classList.remove('hidden');
  setupColumnResizers();
  lucide.createIcons();
  document.getElementById('resultsSection').scrollIntoView({ behavior: 'smooth' });
}

// Alternar Aplicar NC
function toggleApplyNC() {
  const btnApply = document.getElementById('btnApplyNC');
  const lblBtn = document.getElementById('lblBtnApplyNC');
  const banner = document.getElementById('bannerNCStatus');
  const iconBanner = document.getElementById('iconNCBanner');
  const textBanner = document.getElementById('textNCBanner');
  const btnToggleLabel = document.getElementById('btnToggleNCLabel');

  if (!isNCApplied) {
    isNCApplied = true;
    btnApply.className = "px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg flex items-center space-x-1.5 shadow-sm transition";
    lblBtn.textContent = "Revertir a Tabla Completa";

    const { processedRows, auditLog } = applyNCLogicClient(currentTableRows);
    processedNCTableRows = processedRows;
    currentAuditLog = auditLog;

    const anuladasCount = auditLog.filter(a => a.ACCION === "ANULACION TOTAL").length;
    const descuentosCount = auditLog.filter(a => a.ACCION === "DESCUENTO APLICADO").length;

    banner.className = "p-3 rounded-xl border flex items-center justify-between transition-all bg-purple-50 border-purple-200 text-purple-900 shadow-xs";
    iconBanner.className = "p-1 rounded-full bg-purple-200 text-purple-800";
    iconBanner.innerHTML = `<i data-lucide="check-check" class="w-4 h-4"></i>`;
    textBanner.innerHTML = `<strong>Notas de Crédito Aplicadas:</strong> ${anuladasCount} facturas anuladas y ${descuentosCount} con descuento recalculado.`;
    btnToggleLabel.textContent = "Revertir a Tabla Completa";
    banner.classList.remove('hidden');

    populateFilterOptions();
    applyFilters();
    lucide.createIcons();
    showToast(`¡NC aplicadas con éxito! (${anuladasCount} anuladas, ${descuentosCount} con descuento)`, 'success');
  } else {
    isNCApplied = false;
    btnApply.className = "px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold rounded-lg flex items-center space-x-1.5 shadow-sm transition";
    lblBtn.textContent = "Aplicar NC (Anular / Descuento)";
    banner.classList.add('hidden');

    populateFilterOptions();
    applyFilters();
    lucide.createIcons();
    showToast('Vista restablecida a documentos originales', 'info');
  }
}

// FILTROS AVANZADOS MULTI-SELECT
function toggleMultiSelectDropdown(type) {
  const panel = document.getElementById(`panelDropdown${type}`);
  if (!panel) return;
  const isHidden = panel.classList.contains('hidden');

  ALL_FILTER_DROPDOWNS.forEach(t => {
    const p = document.getElementById(`panelDropdown${t}`);
    if (p) p.classList.add('hidden');
  });

  if (isHidden) {
    panel.classList.remove('hidden');
    const searchInput = document.getElementById(`searchDropdown${type}`);
    if (searchInput) {
      searchInput.value = '';
      filterDropdownList(type);
      setTimeout(() => searchInput.focus(), 50);
    }
  }
}

function filterDropdownList(type) {
  const searchEl = document.getElementById(`searchDropdown${type}`);
  const query = searchEl ? (searchEl.value || '').toLowerCase().trim() : '';
  const listEl = document.getElementById(`listDropdown${type}`);
  if (!listEl) return;

  const items = listEl.querySelectorAll('.dropdown-item-row');
  items.forEach(el => {
    const val = (el.getAttribute('data-val') || '').toLowerCase();
    if (!query || val.includes(query)) el.classList.remove('hidden');
    else el.classList.add('hidden');
  });
}

function selectAllInDropdown(type, selectAllBool) {
  const listEl = document.getElementById(`listDropdown${type}`);
  if (!listEl) return;
  listEl.querySelectorAll('input[type="checkbox"]').forEach(cb => cb.checked = selectAllBool);
  handleDropdownSelectionChange(type);
}

function selectSingleItemInDropdown(type, singleVal) {
  const listEl = document.getElementById(`listDropdown${type}`);
  if (!listEl) return;

  const checkboxes = listEl.querySelectorAll('input[type="checkbox"]');
  checkboxes.forEach(cb => {
    cb.checked = (cb.value === singleVal);
  });

  handleDropdownSelectionChange(type);
  showToast(`Filtro aplicado: solo ${singleVal}`, 'info');
}

function handleDropdownSelectionChange(type) {
  const listEl = document.getElementById(`listDropdown${type}`);
  if (!listEl) return;

  // Se leen todas las casillas, también las ocultas: ocultar una opción no cambia la selección
  const checkboxes = listEl.querySelectorAll('input[type="checkbox"]');
  const selectedSet = getSelectedSetForDropdown(type);
  if (!selectedSet) return;
  selectedSet.clear();
  checkboxes.forEach(cb => { if (cb.checked) selectedSet.add(cb.value); });

  // applyFilters recalcula las opciones visibles, los conteos y el texto del botón
  applyFilters();
}

function getSelectedSetForDropdown(type) {
  return {
    Anios: selectedYears,
    Meses: selectedMonths,
    Clientes: selectedClients,
    Contratos: selectedContracts,
    Conceptos: selectedConcepts
  }[type] || null;
}

function getAvailableListForDropdown(type) {
  return {
    Anios: availableYears,
    Meses: availableMonths,
    Clientes: availableClients,
    Contratos: availableContracts,
    Conceptos: availableConcepts
  }[type] || [];
}

function populateFilterOptions() {
  const rows = isNCApplied ? processedNCTableRows : currentTableRows;

  // 1. Años
  const yearCounts = {};
  rows.forEach(r => {
    const parts = (r['FECHA FACTURA'] || '').split('/');
    if (parts.length === 3 && parts[2].trim().length === 4) {
      const yr = parts[2].trim();
      yearCounts[yr] = (yearCounts[yr] || 0) + 1;
    }
  });
  availableYears = Object.keys(yearCounts).sort((a, b) => b.localeCompare(a)).map(k => ({
    value: k,
    label: `Año ${k}`,
    count: yearCounts[k]
  }));
  selectedYears = new Set(availableYears.map(y => y.value));
  renderDropdownItems('Anios', availableYears, selectedYears);

  // 2. Meses
  const MONTH_DEFS = [
    { num: '1', name: 'Enero', key: 'ENERO' },
    { num: '2', name: 'Febrero', key: 'FEBRERO' },
    { num: '3', name: 'Marzo', key: 'MARZO' },
    { num: '4', name: 'Abril', key: 'ABRIL' },
    { num: '5', name: 'Mayo', key: 'MAYO' },
    { num: '6', name: 'Junio', key: 'JUNIO' },
    { num: '7', name: 'Julio', key: 'JULIO' },
    { num: '8', name: 'Agosto', key: 'AGOSTO' },
    { num: '9', name: 'Septiembre', key: 'SEPTIEMBRE' },
    { num: '10', name: 'Octubre', key: 'OCTUBRE' },
    { num: '11', name: 'Noviembre', key: 'NOVIEMBRE' },
    { num: '12', name: 'Diciembre', key: 'DICIEMBRE' }
  ];

  const monthCounts = {};
  rows.forEach(r => {
    const parts = (r['FECHA FACTURA'] || '').split('/');
    const periodo = (r['PERIODO'] || '').toUpperCase();
    const rowMonthNum = parts.length === 3 ? parseInt(parts[1], 10) : 0;
    MONTH_DEFS.forEach(m => {
      if (rowMonthNum === parseInt(m.num, 10) || periodo.includes(m.key)) {
        monthCounts[m.num] = (monthCounts[m.num] || 0) + 1;
      }
    });
  });

  availableMonths = MONTH_DEFS.map(m => ({
    value: m.num,
    label: m.name,
    count: monthCounts[m.num] || 0
  }));
  selectedMonths = new Set(availableMonths.map(m => m.value));
  renderDropdownItems('Meses', availableMonths, selectedMonths);

  // 3. Clientes
  const clientCounts = {};
  rows.forEach(r => {
    const c = (r['CLIENTE'] || '').trim();
    if (c && c !== 'NA') clientCounts[c] = (clientCounts[c] || 0) + 1;
  });
  availableClients = Object.keys(clientCounts).sort((a, b) => a.localeCompare(b, 'es')).map(k => ({
    value: k,
    label: k,
    count: clientCounts[k]
  }));
  selectedClients = new Set(availableClients.map(c => c.value));
  renderDropdownItems('Clientes', availableClients, selectedClients);

  // 4. Contratos
  const contractCounts = {};
  rows.forEach(r => {
    const c = (r['CONTRATO'] || '').trim();
    if (c) contractCounts[c] = (contractCounts[c] || 0) + 1;
  });
  availableContracts = Object.keys(contractCounts).sort((a, b) => a.localeCompare(b, 'es')).map(k => ({
    value: k,
    label: k,
    count: contractCounts[k]
  }));
  selectedContracts = new Set(availableContracts.map(c => c.value));
  renderDropdownItems('Contratos', availableContracts, selectedContracts);

  // 5. Conceptos
  const conceptCounts = {};
  rows.forEach(r => {
    const c = (r['CONCEPTO'] || '').trim();
    if (c) conceptCounts[c] = (conceptCounts[c] || 0) + 1;
  });
  availableConcepts = Object.keys(conceptCounts).sort((a, b) => a.localeCompare(b, 'es')).map(k => ({
    value: k,
    label: k,
    count: conceptCounts[k]
  }));
  selectedConcepts = new Set(availableConcepts.map(c => c.value));
  renderDropdownItems('Conceptos', availableConcepts, selectedConcepts);

  lucide.createIcons();
}

function renderDropdownItems(type, items, selectedSet) {
  const listEl = document.getElementById(`listDropdown${type}`);
  const labelEl = document.getElementById(`labelDropdown${type}`);
  const titleName = DROPDOWN_DISPLAY_NAMES[type] || type;
  if (!listEl) return;

  listEl.innerHTML = '';
  if (items.length === 0) {
    listEl.innerHTML = '<p class="text-slate-400 p-2 text-center text-[10px]">No hay registros</p>';
    if (labelEl) labelEl.textContent = `${titleName}: Ninguno`;
    return;
  }

  items.forEach(item => {
    const rowEl = document.createElement('label');
    rowEl.className = "dropdown-item-row flex items-center space-x-2 py-1 px-1.5 hover:bg-slate-50 rounded cursor-pointer transition select-none";
    const itemVal = String(item.value);
    const itemLabel = item.label || itemVal;
    rowEl.setAttribute('data-val', itemLabel);

    const isChecked = selectedSet.has(itemVal);
    rowEl.innerHTML = `
      <input type="checkbox" value="${escapeHtml(itemVal)}" ${isChecked ? 'checked' : ''} onchange="handleDropdownSelectionChange('${type}')" class="rounded border-slate-300 text-blue-600 focus:ring-blue-500 shrink-0">
      <span class="truncate flex-1 font-medium text-slate-800" title="${escapeHtml(itemLabel)}">${escapeHtml(itemLabel)}</span>
      <span class="dropdown-item-count text-[10px] text-slate-400 font-mono shrink-0">(${item.count})</span>
    `;
    listEl.appendChild(rowEl);
  });

  if (labelEl) labelEl.textContent = `${titleName}: Todos`;
}

const FILTER_MONTH_NAMES = [
  'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
  'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'
];

function getRowFilterYear(r) {
  const parts = (r['FECHA FACTURA'] || '').split('/');
  return parts.length === 3 ? parts[2].trim() : '';
}

// Meses a los que pertenece una fila: el mes de la fecha de la factura y el mes del PERIODO
// (es la misma regla del filtro de meses: una factura del 04/11 por OCTUBRE aparece en ambos)
function getRowFilterMonths(r) {
  const parts = (r['FECHA FACTURA'] || '').split('/');
  const months = new Set();
  const rowMonthNum = parts.length === 3 ? parseInt(parts[1], 10) : 0;
  if (rowMonthNum >= 1 && rowMonthNum <= 12) months.add(String(rowMonthNum));
  const periodoStr = (r['PERIODO'] || '').toUpperCase();
  FILTER_MONTH_NAMES.forEach((name, i) => {
    if (periodoStr.includes(name)) months.add(String(i + 1));
  });
  return Array.from(months);
}

// Valores de cada filtro desplegable que tiene una fila
const FILTER_ROW_VALUES = {
  Anios: r => [getRowFilterYear(r)],
  Meses: r => getRowFilterMonths(r),
  Clientes: r => [(r['CLIENTE'] || '').trim()],
  Contratos: r => [(r['CONTRATO'] || '').trim()],
  Conceptos: r => [(r['CONCEPTO'] || '').trim()]
};

// Un filtro de selección múltiple no restringe nada si están marcadas todas sus opciones
function passesMultiSelectFilter(type, rowValues) {
  const available = getAvailableListForDropdown(type);
  const selected = getSelectedSetForDropdown(type);
  if (available.length === 0) return true;
  if (selected.size === 0) return false;
  if (selected.size >= available.length) return true;
  return rowValues.some(v => selected.has(v));
}

function getFilterContext() {
  return {
    fDesde: document.getElementById('filterFechaDesde') ? document.getElementById('filterFechaDesde').value : '',
    fHasta: document.getElementById('filterFechaHasta') ? document.getElementById('filterFechaHasta').value : ''
  };
}

// ¿La fila pasa todos los filtros? skipType deja por fuera uno de los desplegables,
// para saber qué opciones de ese desplegable tienen registros con los demás filtros.
function rowPassesFilters(r, ctx, skipType = null) {
  if (currentQuickTypeFilter !== 'ALL' && r['TIPO'] !== currentQuickTypeFilter) return false;

  for (const type of ALL_FILTER_DROPDOWNS) {
    if (type === skipType) continue;
    if (!passesMultiSelectFilter(type, FILTER_ROW_VALUES[type](r))) return false;
  }

  if (ctx.fDesde || ctx.fHasta) {
    const rowDateIso = parseRowDate(r['FECHA FACTURA']);
    if (rowDateIso) {
      if (ctx.fDesde && rowDateIso < ctx.fDesde) return false;
      if (ctx.fHasta && rowDateIso > ctx.fHasta) return false;
    }
  }

  return true;
}

function applyFilters() {
  const sourceRows = isNCApplied ? processedNCTableRows : currentTableRows;
  const ctx = getFilterContext();

  currentFilteredRows = sourceRows.filter(r => rowPassesFilters(r, ctx));

  // Ordenar filas (por defecto: Fecha más antigua a más reciente, y luego Factura A-Z)
  currentFilteredRows = sortRowsJs(currentFilteredRows, currentSortColumn, currentSortDirection);

  renderTableRows(currentFilteredRows, sourceRows.length);
  updateKpiCards(currentFilteredRows);
  updateConceptCounters(currentFilteredRows);
  renderClientPieChart(currentFilteredRows);
  updateFilterDropdownFacets(sourceRows, ctx);
}

// Ajusta cada desplegable a los demás filtros: muestra solo las opciones que tienen registros
// y su número de documentos (facturas y notas crédito únicas). No cambia qué está marcado.
function updateFilterDropdownFacets(sourceRows, ctx) {
  ALL_FILTER_DROPDOWNS.forEach(type => {
    const listEl = document.getElementById(`listDropdown${type}`);
    if (!listEl) return;

    const statsByValue = new Map();
    sourceRows.forEach((r, idx) => {
      if (!rowPassesFilters(r, ctx, type)) return;
      const docKey = (r['FACTURA'] || '').trim() || r['doc_id'] || `fila_${idx}`;
      FILTER_ROW_VALUES[type](r).forEach(v => {
        if (!statsByValue.has(v)) statsByValue.set(v, { docs: new Set(), lines: 0 });
        const st = statsByValue.get(v);
        st.docs.add(docKey);
        st.lines++;
      });
    });

    const selected = getSelectedSetForDropdown(type);
    const filterActive = selected.size < getAvailableListForDropdown(type).length;
    const itemRows = Array.from(listEl.querySelectorAll('.dropdown-item-row'));
    const docsOf = rowEl => {
      const cb = rowEl.querySelector('input[type="checkbox"]');
      const st = cb ? statsByValue.get(cb.value) : null;
      return st ? st.docs.size : 0;
    };
    // Si ninguna opción con registros quedó marcada, lo marcado no tiene registros con los
    // demás filtros: se deja a la vista con (0) para que se entienda por qué la tabla está vacía
    const showCheckedWithoutDocs = filterActive && !itemRows.some(rowEl => {
      const cb = rowEl.querySelector('input[type="checkbox"]');
      return cb && cb.checked && docsOf(rowEl) > 0;
    });
    let visible = 0;
    let visibleChecked = 0;
    let lastCheckedLabel = '';

    itemRows.forEach(rowEl => {
      const cb = rowEl.querySelector('input[type="checkbox"]');
      if (!cb) return;
      const st = statsByValue.get(cb.value);
      const docs = st ? st.docs.size : 0;
      const show = docs > 0 || (showCheckedWithoutDocs && cb.checked);
      rowEl.style.display = show ? '' : 'none';
      rowEl.classList.toggle('opacity-50', docs === 0);

      const countEl = rowEl.querySelector('.dropdown-item-count');
      if (countEl) {
        countEl.textContent = `(${docs})`;
        countEl.title = st
          ? `${docs} documento(s), ${st.lines} línea(s) con los demás filtros`
          : 'Sin registros con los demás filtros';
      }
      if (show) {
        visible++;
        if (cb.checked) {
          visibleChecked++;
          lastCheckedLabel = (rowEl.getAttribute('data-val') || cb.value).replace(/^Año\s+/, '');
        }
      }
    });

    let emptyMsg = listEl.querySelector('.facet-empty-msg');
    if (visible === 0 && listEl.querySelector('.dropdown-item-row')) {
      if (!emptyMsg) {
        emptyMsg = document.createElement('p');
        emptyMsg.className = 'facet-empty-msg text-slate-400 p-2 text-center text-[10px]';
        emptyMsg.textContent = 'No hay registros con los demás filtros';
        listEl.appendChild(emptyMsg);
      }
    } else if (emptyMsg) {
      emptyMsg.remove();
    }

    const labelEl = document.getElementById(`labelDropdown${type}`);
    const titleName = DROPDOWN_DISPLAY_NAMES[type] || type;
    if (labelEl && listEl.querySelector('.dropdown-item-row')) {
      if (visible === 0) labelEl.textContent = `${titleName}: Sin registros`;
      else if (visibleChecked === 0) labelEl.textContent = `${titleName}: Ninguno`;
      else if (visibleChecked === 1 && filterActive) labelEl.textContent = `${titleName}: ${lastCheckedLabel}`;
      else if (visibleChecked === visible) labelEl.textContent = `${titleName}: Todos (${visible})`;
      else labelEl.textContent = `${titleName} (${visibleChecked} de ${visible})`;
      labelEl.title = labelEl.textContent;
    }
  });
}

function parseRowDate(dateStr) {
  if (!dateStr || dateStr === 'NA') return null;
  const parts = dateStr.split('/');
  if (parts.length === 3) {
    const d = parts[0].padStart(2, '0');
    const m = parts[1].padStart(2, '0');
    const y = parts[2].padStart(4, '0');
    return `${y}-${m}-${d}`;
  }
  return null;
}

function setQuickTypeFilter(type) {
  currentQuickTypeFilter = type;
  const qAll = document.getElementById('qfAll');
  const qFC = document.getElementById('qfFC');
  const qNC = document.getElementById('qfNC');

  const activeClass = "px-2 py-0.5 rounded bg-slate-900 text-white font-medium text-[11px] transition shadow-xs";
  const inactiveClass = "px-2 py-0.5 rounded bg-slate-100 text-slate-700 hover:bg-slate-200 font-medium text-[11px] transition";

  if (qAll) qAll.className = (type === 'ALL') ? activeClass : inactiveClass;
  if (qFC) qFC.className = (type === 'FACTURA') ? activeClass : inactiveClass;
  if (qNC) qNC.className = (type === 'NOTA DE CREDITO') ? activeClass : inactiveClass;

  applyFilters();
}

function clearAllFilters(notify = true) {
  const fDesde = document.getElementById('filterFechaDesde');
  const fHasta = document.getElementById('filterFechaHasta');
  if (fDesde) fDesde.value = '';
  if (fHasta) fHasta.value = '';

  ALL_FILTER_DROPDOWNS.forEach(type => {
    selectAllInDropdown(type, true);
    const searchInput = document.getElementById(`searchDropdown${type}`);
    if (searchInput) searchInput.value = '';
    filterDropdownList(type);
  });

  currentQuickTypeFilter = 'ALL';
  const qAll = document.getElementById('qfAll');
  const qFC = document.getElementById('qfFC');
  const qNC = document.getElementById('qfNC');
  const activeClass = "px-2 py-0.5 rounded bg-slate-900 text-white font-medium text-[11px] transition shadow-xs";
  const inactiveClass = "px-2 py-0.5 rounded bg-slate-100 text-slate-700 hover:bg-slate-200 font-medium text-[11px] transition";
  if (qAll) qAll.className = activeClass;
  if (qFC) qFC.className = inactiveClass;
  if (qNC) qNC.className = inactiveClass;

  applyFilters();
  if (notify) showToast('Filtros restablecidos', 'info');
}

// ACTUALIZAR KPIS (Documentos Únicos y Valor Total Estable)
function updateKpiCards(rows) {
  const uniqueFacturas = new Set();
  const uniqueNC = new Set();
  let sumFacturas = 0.0;
  let sumNC = 0.0;

  rows.forEach(r => {
    const isNC = (r['TIPO'] === 'NOTA DE CREDITO' || r['is_nc']);
    const val = Math.abs(smartParseNumberJs(r['VALOR TOTAL']));
    const docCode = (r['FACTURA'] || '').trim();

    if (isNC) {
      if (docCode) uniqueNC.add(docCode);
      sumNC += val;
    } else {
      if (docCode) uniqueFacturas.add(docCode);
      sumFacturas += val;
    }
  });

  const netTotal = sumFacturas - sumNC;
  const totalUniqueDocs = uniqueFacturas.size + uniqueNC.size;

  document.getElementById('statTotalDocs').textContent = `${totalUniqueDocs} (${rows.length} líneas)`;
  document.getElementById('statFacturas').textContent = uniqueFacturas.size;
  document.getElementById('statNC').textContent = uniqueNC.size;
  document.getElementById('statTotalMonto').textContent = formatCurrencyCopJs(netTotal);
}

function updateConceptCounters(rows) {
  const sumInvoices = new Set();
  const traInvoices = new Set();
  const gesInvoices = new Set();
  const otrInvoices = new Set();

  rows.forEach(r => {
    const isNC = (r['TIPO'] === 'NOTA DE CREDITO' || r['is_nc']);
    if (isNC) return;

    const c = (r['CONCEPTO'] || '').toUpperCase();
    const docCode = (r['FACTURA'] || '').trim();
    if (!docCode) return;

    if (c.includes('SUMINISTRO')) sumInvoices.add(docCode);
    else if (c.includes('TRANSPORTE')) traInvoices.add(docCode);
    else if (c.includes('GESTOR') || c.includes('RETRIBUCION')) gesInvoices.add(docCode);
    else otrInvoices.add(docCode);
  });

  document.getElementById('cntSuministro').textContent = sumInvoices.size;
  document.getElementById('cntTransporte').textContent = traInvoices.size;
  document.getElementById('cntGestor').textContent = gesInvoices.size;
  document.getElementById('cntOtros').textContent = otrInvoices.size;

  const uniqueDocs = new Set([...sumInvoices, ...traInvoices, ...gesInvoices, ...otrInvoices]);
  document.getElementById('badgeTotalConceptos').textContent = `${uniqueDocs.size} facturas (${rows.length} líneas)`;
}

// GRÁFICO PASTEL CHART.JS (MOSTRANDO TODOS LOS CLIENTES EXACTAMENTE IGUAL QUE EN LA VERSIÓN ORIGINAL)
function renderClientPieChart(rows) {
  const canvas = document.getElementById('clientPieChart');
  const legendContainer = document.getElementById('clientLegendList');
  if (!canvas || !legendContainer) return;

  const clientTotals = {};
  rows.forEach(r => {
    const cli = (r['CLIENTE'] || 'Desconocido').trim();
    const val = Math.abs(smartParseNumberJs(r['VALOR TOTAL']));
    const isNC = (r['TIPO'] === 'NOTA DE CREDITO' || r['is_nc']);
    const net = isNC ? -val : val;
    clientTotals[cli] = (clientTotals[cli] || 0) + net;
  });

  const sortedClients = Object.entries(clientTotals)
    .filter(([_, tot]) => tot > 0)
    .sort((a, b) => b[1] - a[1]);

  const totalNetAll = sortedClients.reduce((acc, curr) => acc + curr[1], 0);

  const chartColors = [
    '#2563eb', '#059669', '#d97706', '#7c3aed', '#0891b2',
    '#e11d48', '#4f46e5', '#ea580c', '#0d9488', '#64748b',
    '#84cc16', '#ec4899', '#3b82f6', '#10b981', '#f59e0b',
    '#6366f1', '#14b8a6', '#f43f5e', '#a855f7', '#06b6d4'
  ];

  legendContainer.innerHTML = '';

  if (sortedClients.length === 0) {
    if (clientPieChartInstance) {
      clientPieChartInstance.destroy();
      clientPieChartInstance = null;
    }
    legendContainer.innerHTML = '<p class="text-xs text-slate-400 py-4 text-center">No hay datos para graficar con el filtro actual.</p>';
    return;
  }

  const labels = [];
  const chartData = [];
  const bgColors = [];

  // Mostrar TODOS los clientes sin límite
  sortedClients.forEach(([cli, tot], index) => {
    const color = chartColors[index % chartColors.length];
    const pct = totalNetAll > 0 ? (tot / totalNetAll) * 100 : 0;

    labels.push(cli);
    chartData.push(tot);
    bgColors.push(color);

    const rowEl = document.createElement('div');
    rowEl.className = "flex items-center justify-between py-1 px-1.5 hover:bg-slate-50 rounded text-[11px] cursor-pointer transition";
    rowEl.title = `Filtrar solo por: ${cli}`;
    rowEl.onclick = () => {
      selectSingleItemInDropdown('Clientes', cli);
    };

    rowEl.innerHTML = `
      <div class="flex items-center space-x-1.5 truncate max-w-[62%]">
        <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color: ${color}"></span>
        <span class="truncate font-medium text-slate-800">${escapeHtml(cli)}</span>
      </div>
      <div class="text-right shrink-0">
        <span class="font-bold text-slate-900">${pct.toFixed(1)}%</span>
        <span class="text-slate-400 font-mono text-[10px] ml-1">(${formatCurrencyCopJs(tot)})</span>
      </div>
    `;
    legendContainer.appendChild(rowEl);
  });

  if (clientPieChartInstance) clientPieChartInstance.destroy();

  const ctx = canvas.getContext('2d');
  clientPieChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: chartData,
        backgroundColor: bgColors,
        borderWidth: 1.5,
        borderColor: '#ffffff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: function(context) {
              const val = context.parsed;
              const pct = totalNetAll > 0 ? ((val / totalNetAll) * 100).toFixed(1) : 0;
              return ` ${context.label}: ${formatCurrencyCopJs(val)} (${pct}%)`;
            }
          }
        }
      },
      cutout: '68%'
    }
  });
}

// RENDERIZADO DE TABLA (16 Columnas y Reglas de Colores)
function renderTableRows(filtered, totalSourceCount) {
  const tbody = document.getElementById('documentsTableBody');
  tbody.innerHTML = '';

  const totalSource = totalSourceCount !== undefined ? totalSourceCount : currentTableRows.length;
  document.getElementById('showingCountText').textContent = `Mostrando ${filtered.length} de ${totalSource} líneas contables (${currentDocuments.length} archivos)`;

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="17" class="text-center py-8 text-slate-400">
          <i data-lucide="file-question" class="w-8 h-8 mx-auto mb-2 opacity-50"></i>
          <p class="text-xs">No se encontraron líneas contables que coincidan con los filtros seleccionados.</p>
        </td>
      </tr>
    `;
    lucide.createIcons();
    return;
  }

  filtered.forEach((r, idx) => {
    const tr = document.createElement('tr');
    const isNC = (r['TIPO'] === 'NOTA DE CREDITO' || r['is_nc']);
    const hasNC = (r['has_credit_note'] === true || (r['NOTA CREDITO'] && r['NOTA CREDITO'] !== 'NA'));

    if (isNC) tr.className = "row-nota-credito";
    else tr.className = (idx % 2 === 0) ? "bg-white" : "bg-slate-50/40";

    const ncBadgeHtml = hasNC 
      ? `<span class="cell-has-nc" title="Tiene Nota de Crédito: ${escapeHtml(r['NOTA CREDITO'])}">${escapeHtml(r['NOTA CREDITO'])}</span>`
      : `<span class="text-slate-400 font-normal">NA</span>`;

    const notaBadgeHtml = (r['NOTA'] && r['NOTA'] !== 'NA')
      ? `<span class="font-semibold text-slate-900">${escapeHtml(r['NOTA'])}</span>`
      : `<span class="text-slate-400 font-normal">NA</span>`;

    const canPreview = documentBlobs[r['doc_id']] !== undefined;
    const previewBtnHtml = canPreview
      ? `<button onclick="openPreviewModal('${r['doc_id']}', '${escapeHtml(r['filename'])}')" class="p-1 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded transition" title="Ver PDF"><i data-lucide="eye" class="w-3.5 h-3.5"></i></button>`
      : `<span class="text-slate-300">-</span>`;

    const reviewMark = r['review_warning']
      ? `<span class="text-amber-600" title="Revisar: ${escapeHtml(r['review_warning'])}">⚠ </span>`
      : '';

    tr.innerHTML = `
      <td class="font-bold">${reviewMark}${escapeHtml(r['FACTURA'] || '')}</td>
      <td>${escapeHtml(r['FECHA FACTURA'] || '')}</td>
      <td>${escapeHtml(r['PERIODO'] || '')}</td>
      <td title="${escapeHtml(r['CLIENTE'] || '')}" class="font-medium">${escapeHtml(r['CLIENTE'] || '')}</td>
      <td>${escapeHtml(r['NITCLIENTE'] || '')}</td>
      <td title="${escapeHtml(r['CONCEPTO'] || '')}">${escapeHtml(r['CONCEPTO'] || '')}</td>
      <td>${escapeHtml(r['PTO ENTREGA'] || '')}</td>
      <td class="text-right font-mono">${escapeHtml(r['CANTIDAD'] || '')}</td>
      <td class="text-right font-mono font-medium">${escapeHtml(r['VALOR UNITARIO'] || '')}</td>
      <td class="text-right font-mono font-bold">${escapeHtml(r['VALOR TOTAL'] || '')}</td>
      <td>${escapeHtml(r['TRM FACTURA'] || 'NA')}</td>
      <td><span class="px-1.5 py-0.5 rounded text-[10px] font-semibold ${isNC ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'}">${escapeHtml(r['TIPO'] || '')}</span></td>
      <td title="${escapeHtml(r['OBSERVACIONES'] || '')}">${escapeHtml(r['OBSERVACIONES'] || '')}</td>
      <td title="${escapeHtml(r['CONTRATO'] || '')}">${escapeHtml(r['CONTRATO'] || '')}</td>
      <td>${ncBadgeHtml}</td>
      <td>${notaBadgeHtml}</td>
      <td class="text-center">${previewBtnHtml}</td>
    `;
    tbody.appendChild(tr);
  });

  lucide.createIcons();
}

// EXPORTACIONES A EXCEL CON SHEETJS EN EL NAVEGADOR
function downloadCompleteExcel() {
  if (currentTableRows.length === 0) {
    showToast('No hay datos para exportar', 'error');
    return;
  }
  showToast('Generando Tabla completa.xlsx...', 'info');

  const sortedRows = sortRowsJs(currentTableRows, 'FECHA FACTURA', 'asc');
  const rowsData = sortedRows.map(r => formatRowForExcel(r));
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rowsData, { header: OFFICIAL_16_COLUMNS });
  XLSX.utils.book_append_sheet(wb, ws, "TABLA COMPLETA");
  XLSX.writeFile(wb, "Tabla_completa.xlsx");

  showToast('¡Tabla completa.xlsx descargada exitosamente!', 'success');
}

function downloadProcessedExcel() {
  if (currentFilteredRows.length === 0 && currentTableRows.length === 0) {
    showToast('No hay datos para exportar', 'error');
    return;
  }
  showToast('Generando Tabla procesada.xlsx (con filtros y auditoría NC)...', 'info');

  const rowsToExport = currentFilteredRows.length > 0 ? currentFilteredRows : sortRowsJs(currentTableRows, 'FECHA FACTURA', 'asc');
  const rowsData = rowsToExport.map(r => formatRowForExcel(r));

  // Generar Auditoría NC
  let auditData = currentAuditLog;
  if (!auditData || auditData.length === 0) {
    const { auditLog } = applyNCLogicClient(currentTableRows);
    auditData = auditLog;
  }

  const wb = XLSX.utils.book_new();
  const ws1 = XLSX.utils.json_to_sheet(rowsData, { header: OFFICIAL_16_COLUMNS });
  XLSX.utils.book_append_sheet(wb, ws1, "FACTURAS PROCESADAS");

  if (auditData && auditData.length > 0) {
    const ws2 = XLSX.utils.json_to_sheet(auditData);
    XLSX.utils.book_append_sheet(wb, ws2, "AUDITORIA NC");
  } else {
    const ws2 = XLSX.utils.json_to_sheet([{ "MENSAJE": "No hubo notas de crédito aplicadas en este lote." }]);
    XLSX.utils.book_append_sheet(wb, ws2, "AUDITORIA NC");
  }

  XLSX.writeFile(wb, "Tabla_procesada.xlsx");
  showToast('¡Tabla procesada.xlsx descargada exitosamente!', 'success');
}

function formatRowForExcel(r) {
  return {
    "FACTURA": r['FACTURA'] || '',
    "FECHA FACTURA": r['FECHA FACTURA'] || '',
    "PERIODO": r['PERIODO'] || '',
    "CLIENTE": r['CLIENTE'] || '',
    "NITCLIENTE": r['NITCLIENTE'] || '',
    "CONCEPTO": r['CONCEPTO'] || '',
    "PTO ENTREGA": r['PTO ENTREGA'] || '',
    "CANTIDAD": r['CANTIDAD'] || '',
    "VALOR UNITARIO": r['VALOR UNITARIO'] || '',
    "VALOR TOTAL": r['VALOR TOTAL'] || '',
    "TRM FACTURA": r['TRM FACTURA'] || 'NA',
    "TIPO": r['TIPO'] || '',
    "OBSERVACIONES": r['OBSERVACIONES'] || 'NA',
    "CONTRATO": r['CONTRATO'] || 'NA',
    "NOTA CREDITO": r['NOTA CREDITO'] || 'NA',
    "NOTA": r['NOTA'] || 'NA'
  };
}

// Descargar ZIP con PDFs (Nombre exacto: Facturas_Organizadas.zip)
function downloadZip() {
  if (!generatedZipBlob) {
    showToast('No hay archivo ZIP generado en esta modalidad', 'info');
    return;
  }
  const url = URL.createObjectURL(generatedZipBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Facturas_Organizadas.zip';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('¡Facturas_Organizadas.zip descargado exitosamente!', 'success');
}

// Descargar Plantilla Oficial Excel
function downloadTemplateExcelClient() {
  const sampleRows = [
    {
      "FACTURA": "No. B-2626",
      "FECHA FACTURA": "11/09/2026",
      "PERIODO": "AGOSTO",
      "CLIENTE": "GASES DEL CARIBE S.A E.S.P",
      "NITCLIENTE": "890.101.691-2",
      "CONCEPTO": "RETRIBUCION GESTOR DEL MERCADO",
      "PTO ENTREGA": "NA",
      "CANTIDAD": "1,00",
      "VALOR UNITARIO": " $ 12.271.642,00 ",
      "VALOR TOTAL": " $ 12.271.642,00 ",
      "TRM FACTURA": "NA",
      "TIPO": "FACTURA",
      "OBSERVACIONES": "NA",
      "CONTRATO": "GEAM-GC-CFC-N-2024-2026",
      "NOTA CREDITO": "NA",
      "NOTA": "NA"
    },
    {
      "FACTURA": "NC-145",
      "FECHA FACTURA": "07/09/2026",
      "PERIODO": "AGOSTO",
      "CLIENTE": "EFIGAS GAS NATURAL S.A. E.S.P",
      "NITCLIENTE": "800.202.395-3",
      "CONCEPTO": "SUMINISTRO GAS NATURAL",
      "PTO ENTREGA": "CUSIANA",
      "CANTIDAD": "76469,00",
      "VALOR UNITARIO": " $ 15.821,78 ",
      "VALOR TOTAL": "-$ 1.209.875.694,82 ",
      "TRM FACTURA": " $ 3.202,79 ",
      "TIPO": "NOTA DE CREDITO",
      "OBSERVACIONES": "NA",
      "CONTRATO": "GEAM-EFG-CUS-MIXM-2024-2026",
      "NOTA CREDITO": "NA",
      "NOTA": "No. B-2595"
    }
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(sampleRows, { header: OFFICIAL_16_COLUMNS });
  XLSX.utils.book_append_sheet(wb, ws, "2026");
  XLSX.writeFile(wb, "Plantilla_Facturas.xlsx");
  showToast('¡Plantilla_Facturas.xlsx generada y descargada!', 'success');
}

// VISTA PREVIA DE PDF
function openPreviewModal(docId, title) {
  const blob = documentBlobs[docId];
  if (!blob) {
    showToast('Documento no disponible para previsualización', 'info');
    return;
  }
  const url = URL.createObjectURL(blob);
  const frame = document.getElementById('pdfPreviewFrame');
  frame.src = url;
  document.getElementById('modalDocTitle').textContent = title || 'Documento';
  document.getElementById('modalDocSubtitle').textContent = `ID: ${docId}`;
  document.getElementById('previewModal').classList.remove('hidden');
}

function closePreviewModal() {
  const modal = document.getElementById('previewModal');
  const frame = document.getElementById('pdfPreviewFrame');
  if (frame.src) URL.revokeObjectURL(frame.src);
  frame.src = '';
  modal.classList.add('hidden');
}

// REDIMENSIONAMIENTO DE COLUMNAS
function setupColumnResizers() {
  const table = document.querySelector('.universal-table');
  if (!table) return;

  const cols = table.querySelectorAll('th');
  cols.forEach(col => {
    const old = col.querySelector('.resizer');
    if (old) old.remove();

    const resizer = document.createElement('div');
    resizer.classList.add('resizer');
    col.appendChild(resizer);

    let startX, startWidth;
    resizer.addEventListener('mousedown', (e) => {
      e.preventDefault();
      startX = e.pageX;
      startWidth = col.offsetWidth;
      resizer.classList.add('resizing');

      const onMouseMove = (moveEvent) => {
        const diff = moveEvent.pageX - startX;
        col.style.width = `${Math.max(40, startWidth + diff)}px`;
      };

      const onMouseUp = () => {
        resizer.classList.remove('resizing');
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
      };

      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    });
  });
}

// BARRA DE PROGRESO Y REINICIO
function showProgress(text, percent) {
  const section = document.getElementById('progressSection');
  const statusEl = document.getElementById('progressStatusText');
  const percentEl = document.getElementById('progressPercentText');
  const barEl = document.getElementById('progressBar');

  section.classList.remove('hidden');
  statusEl.textContent = text;
  percentEl.textContent = `${percent}%`;
  barEl.style.width = `${percent}%`;
}

function hideProgress() {
  document.getElementById('progressSection').classList.add('hidden');
}

function resetApp() {
  currentDocuments = [];
  currentTableRows = [];
  processedNCTableRows = [];
  currentFilteredRows = [];
  currentAuditLog = [];
  isNCApplied = false;
  selectedPdfFile = null;
  selectedZipFile = null;
  selectedMultipleFiles = [];
  selectedExcelFile = null;
  parsedExcelWorkbook = null;
  generatedZipBlob = null;
  documentBlobs = {};

  document.getElementById('inputPdfFile').value = '';
  document.getElementById('inputZipFile').value = '';
  document.getElementById('inputExcelFile').value = '';

  document.getElementById('pdfSelectedInfo').classList.add('hidden');
  document.getElementById('zipSelectedInfo').classList.add('hidden');
  document.getElementById('excelSelectedInfo').classList.add('hidden');
  document.getElementById('excelSheetSelectorContainer').classList.add('hidden');

  document.getElementById('btnProcessPdf').setAttribute('disabled', 'true');
  document.getElementById('btnProcessZip').setAttribute('disabled', 'true');
  document.getElementById('btnProcessExcel').setAttribute('disabled', 'true');

  document.getElementById('resultsSection').classList.add('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  showToast('Aplicación restablecida', 'info');
}

function showToast(message, type = 'info') {
  const toast = document.getElementById('toastNotification');
  const content = document.getElementById('toastContent');
  const icon = document.getElementById('toastIcon');
  const msg = document.getElementById('toastMessage');

  msg.textContent = message;

  if (type === 'success') {
    content.className = "px-4 py-2.5 rounded-xl shadow-lg border text-xs font-semibold flex items-center space-x-2 bg-emerald-900 text-white border-emerald-700";
    icon.innerHTML = `<i data-lucide="check-circle-2" class="w-4 h-4 text-emerald-400"></i>`;
  } else if (type === 'error') {
    content.className = "px-4 py-2.5 rounded-xl shadow-lg border text-xs font-semibold flex items-center space-x-2 bg-red-900 text-white border-red-700";
    icon.innerHTML = `<i data-lucide="alert-circle" class="w-4 h-4 text-red-400"></i>`;
  } else {
    content.className = "px-4 py-2.5 rounded-xl shadow-lg border text-xs font-semibold flex items-center space-x-2 bg-slate-900 text-white border-slate-700";
    icon.innerHTML = `<i data-lucide="info" class="w-4 h-4 text-blue-400"></i>`;
  }

  toast.classList.remove('hidden');
  lucide.createIcons();

  setTimeout(() => toast.classList.add('hidden'), 4000);
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Cierre de dropdowns al hacer clic fuera
document.addEventListener('click', (e) => {
  ALL_FILTER_DROPDOWNS.forEach(name => {
    const container = document.getElementById(`dropdownContainer${name}`);
    const panel = document.getElementById(`panelDropdown${name}`);
    if (container && panel && !container.contains(e.target)) {
      panel.classList.add('hidden');
    }
  });
});
