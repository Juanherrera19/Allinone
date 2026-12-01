// Otros · Correo cuenta de balance (Hocol / ETC).
      // =========================================================================
      // CORREO CUENTA DE BALANCE - JAVASCRIPT ENGINE
      // =========================================================================
      const CB_RECIPIENTS = {
        to: 'opcogas@hocol.com.co, ana.fandino@hocol.com.co, william.vera@hocol.com.co, eliecer.betin@hocol.com.co',
        cc: 'gerencia@infraes.co',
        bcc: 'nominaciones@geamenergy.com, esalcedo@geamenergy.com, a.sliba@geamenergy.com',
        subject: 'Cuenta de Balance bloque vim 8 - arrecife'
      };

      let cbWorkbook = null;
      let cbParsedCsvRows = null;
      let cbFileName = '';

      function cbGetDefaultDate() {
        const d = new Date();
        d.setDate(d.getDate() - 1);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return y + '-' + m + '-' + day;
      }

      function cbFormatNumberSpanish(num, decimals = null) {
        if (num === null || num === undefined || num === '') return '0';
        if (typeof num === 'number') {
          if (isNaN(num)) return '0';
          if (decimals !== null) {
            const factor = Math.pow(10, decimals);
            const rounded = Math.round(num * factor) / factor;
            return String(rounded).replace('.', ',');
          }
          const rounded = Math.round(num * 10000) / 10000;
          return String(rounded).replace('.', ',');
        }
        let s = String(num).trim().replace(/,/g, '');
        return s.replace('.', ',');
      }

      function cbFormatDateSpanish(dateStr) {
        if (!dateStr) return '';
        const parts = String(dateStr).split('-');
        if (parts.length !== 3) return dateStr;
        const y = parts[0];
        const m = parseInt(parts[1], 10) - 1;
        const d = parseInt(parts[2], 10);
        const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
        const monthName = months[m] || '';
        return d + ' de ' + monthName + ' del ' + y;
      }

      function cbGetEmailBody(dateStr) {
        const formattedDate = cbFormatDateSpanish(dateStr);
        return 'Buenas tardes, Sres Hocol,\n\nDe acuerdo con el contrato para la prestación de servicio de conexión para Arrecife, me permito enviarles cuenta de balance con corte ' + formattedDate + ' para su revisión.\n\nQuedo atento a cualquier duda o comentario';
      }

      function cbUpdateEmailFields(targetDate) {
        const body = cbGetEmailBody(targetDate);
        const txtArea = document.getElementById('cb-cuerpo-textarea');
        if (txtArea) txtArea.value = body;

        const badgeFecha = document.getElementById('cb-badge-fecha');
        if (badgeFecha) {
          badgeFecha.textContent = 'Corte: ' + cbFormatDateSpanish(targetDate);
        }

// mailto removed
      }

      function cbCopyText(text, btnElement) {
        if (!text) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).catch(err => {
            cbFallbackCopy(text);
          });
        } else {
          cbFallbackCopy(text);
        }
        if (btnElement) {
          btnElement.classList.add('cb-copiado');
          const oldTitle = btnElement.getAttribute('title') || '';
          btnElement.setAttribute('title', '¡Copiado!');
          setTimeout(() => {
            btnElement.classList.remove('cb-copiado');
            if (oldTitle) btnElement.setAttribute('title', oldTitle);
          }, 2000);
        }
      }

      function cbFallbackCopy(text) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch(e){}
        document.body.removeChild(ta);
      }

      function cbNormalizeStr(s) {
        if (s == null) return '';
        return String(s).toLowerCase().replace(/\s+/g, ' ').trim();
      }

      function cbExtractBalanceValues(rows, targetDateStr) {
        if (!rows || rows.length === 0) return null;
        const dateParts = targetDateStr.split('-').map(Number);
        const tYear = dateParts[0];
        const tMonth = dateParts[1];
        const tDay = dateParts[2];

        let gasCombCol = 2; // Default Col C
        let hocolCol = 5;   // Default Col F
        let etcCol = 11;    // Default Col L
        let desbalanceExcelCol = 14; // Default Col O
        let obsCol = 15;    // Default Col P

        // Detect column indices dynamically
        for (let r = 0; r < Math.min(rows.length, 35); r++) {
          const row = rows[r];
          if (!row) continue;
          for (let c = 0; c < row.length; c++) {
            const cell = cbNormalizeStr(row[c]);
            if (cell.includes('hocol arrecife')) {
              for (let subR = r; subR < Math.min(rows.length, r + 4); subR++) {
                const subRow = rows[subR] || [];
                for (let subC = c; subC < Math.min(subRow.length, c + 8); subC++) {
                  const subCell = cbNormalizeStr(subRow[subC]);
                  if (subCell.includes('combustible')) {
                    gasCombCol = subC;
                  }
                  if (subCell.includes('total') && subCell.includes('mmscf')) {
                    hocolCol = subC;
                    break;
                  }
                }
              }
            }
            if (cell.includes('etc') && (cell.includes('coriolis') || cell.includes('etc'))) {
              for (let subR = r; subR < Math.min(rows.length, r + 4); subR++) {
                const subRow = rows[subR] || [];
                for (let subC = c; subC < Math.min(subRow.length, c + 8); subC++) {
                  const subCell = cbNormalizeStr(subRow[subC]);
                  if (subCell.includes('total') && subCell.includes('mmscf')) {
                    etcCol = subC;
                    break;
                  }
                }
              }
            }
            if (cell.includes('desbalance') && (cell.includes('etc') || cell.includes('cca'))) {
              desbalanceExcelCol = c;
            }
            if (cell.includes('observacion')) {
              obsCol = c;
            }
          }
        }

        // Find row for target date
        let matchedRow = null;
        let matchedRowIdx = -1;
        for (let r = 0; r < rows.length; r++) {
          const row = rows[r];
          if (!row) continue;
          for (let c = 0; c < Math.min(row.length, 5); c++) {
            const val = row[c];
            if (val === undefined || val === null || val === '') continue;

            if (val === targetDateStr) {
              matchedRow = row;
              matchedRowIdx = r;
              break;
            }
            if (val instanceof Date) {
              const y = val.getFullYear();
              const m = val.getMonth() + 1;
              const d = val.getDate();
              if (y === tYear && m === tMonth && d === tDay) {
                matchedRow = row;
                matchedRowIdx = r;
                break;
              }
            }
            if (typeof val === 'string') {
              const strVal = val.trim();
              const d1 = strVal.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
              if (d1 && +d1[1] === tYear && +d1[2] === tMonth && +d1[3] === tDay) {
                matchedRow = row;
                matchedRowIdx = r;
                break;
              }
              const d2 = strVal.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
              if (d2 && +d2[3] === tYear && +d2[2] === tMonth && +d2[1] === tDay) {
                matchedRow = row;
                matchedRowIdx = r;
                break;
              }
            }
            if (typeof val === 'number') {
              if (val > 40000 && val < 60000) {
                const jsDate = new Date(Math.round((val - 25569) * 86400 * 1000));
                if (jsDate.getFullYear() === tYear && (jsDate.getMonth() + 1) === tMonth && jsDate.getDate() === tDay) {
                  matchedRow = row;
                  matchedRowIdx = r;
                  break;
                }
              }
              if (c === 1 && val === tDay) {
                matchedRow = row;
                matchedRowIdx = r;
                break;
              }
            }
          }
          if (matchedRow) break;
        }

        if (!matchedRow) return null;

        function parseNum(v) {
          if (v == null || v === '') return 0;
          if (typeof v === 'number') return v;
          const clean = String(v).replace(/,/g, '').trim();
          const n = parseFloat(clean);
          return isNaN(n) ? 0 : n;
        }

        const gasCombMmscf = parseNum(matchedRow[gasCombCol]);
        const gasCombX1000 = Math.round((gasCombMmscf * 1000) * 10000) / 10000;
        const hocolMmscf = parseNum(matchedRow[hocolCol]);
        const hocolX1000 = Math.round((hocolMmscf * 1000) * 10000) / 10000;
        const etcMmscf = parseNum(matchedRow[etcCol]);
        const etcX1000 = Math.round((etcMmscf * 1000) * 10000) / 10000;

        // Extraer observación del día (columnas P:T / obsCol a obsCol + 5)
        const obsParts = [];
        for (let c = obsCol; c < Math.min(matchedRow.length, obsCol + 6); c++) {
          const cellVal = matchedRow[c];
          if (cellVal !== undefined && cellVal !== null) {
            const strVal = String(cellVal).trim();
            if (strVal && strVal !== '-' && strVal !== 'NaN' && isNaN(Number(strVal))) {
              obsParts.push(strVal);
            }
          }
        }
        const observacionDia = obsParts.join(' ').trim();

        // Desbalance diario: HOCOL - ETC
        const desbalanceDia = Math.round((hocolX1000 - etcX1000) * 10000) / 10000;
        const pctDia = hocolX1000 !== 0 ? ((hocolX1000 - etcX1000) / hocolX1000) * 100 : 0;
        const absPctDia = Math.abs(pctDia);
        const esAlarmaDia = absPctDia > 1.0;

        // Búsqueda de fila TOTAL mensual (a partir de la fila de la fecha seleccionada hacia adelante)
        let totalRow = null;
        let totalRowIdx = -1;
        for (let r = (matchedRowIdx >= 0 ? matchedRowIdx : 0); r < rows.length; r++) {
          const row = rows[r];
          if (!row) continue;
          const isTotal = row.slice(0, 4).some(c => cbNormalizeStr(c) === 'total');
          if (isTotal) {
            totalRow = row;
            totalRowIdx = r;
            break;
          }
        }

        // Respaldo: si no está después de matchedRowIdx, buscar hacia atrás desde el final
        if (!totalRow) {
          for (let r = rows.length - 1; r >= 0; r--) {
            const row = rows[r];
            if (row && row.slice(0, 4).some(c => cbNormalizeStr(c) === 'total')) {
              totalRow = row;
              totalRowIdx = r;
              break;
            }
          }
        }

        let hocolMesMmscf = 0;
        let etcMesMmscf = 0;
        let hocolMes = 0;
        let etcMes = 0;
        let desbalanceMes = 0;
        let pctMes = 0;
        let absPctMes = 0;
        let afectoMes = false;

        if (totalRow) {
          hocolMesMmscf = parseNum(totalRow[hocolCol]);
          etcMesMmscf = parseNum(totalRow[etcCol]);

          // Si fila TOTAL está en 0 (p.ej. fórmulas no evaluadas en CSV), sumar filas diarias de la sección
          if (hocolMesMmscf === 0 && etcMesMmscf === 0) {
            for (let r = (matchedRowIdx >= 0 ? Math.max(0, matchedRowIdx - 31) : 0); r < totalRowIdx; r++) {
              const row = rows[r];
              if (!row) continue;
              hocolMesMmscf += parseNum(row[hocolCol]);
              etcMesMmscf += parseNum(row[etcCol]);
            }
          }

          hocolMes = Math.round((hocolMesMmscf * 1000) * 10000) / 10000;
          etcMes = Math.round((etcMesMmscf * 1000) * 10000) / 10000;
          desbalanceMes = Math.round((hocolMes - etcMes) * 10000) / 10000;
          pctMes = hocolMes !== 0 ? ((hocolMes - etcMes) / hocolMes) * 100 : 0;
          absPctMes = Math.abs(pctMes);
          afectoMes = absPctMes > 1.0;
        }

        const fechaEspanol = cbFormatDateSpanish(targetDateStr);
        const hocolDiaFmt = cbFormatNumberSpanish(hocolX1000, 2);
        const etcDiaFmt = cbFormatNumberSpanish(etcX1000, 2);
        const desbDiaFmt = cbFormatNumberSpanish(desbalanceDia, 2);
        const pctDiaFmt = cbFormatNumberSpanish(pctDia, 2);

        const hocolMesFmt = cbFormatNumberSpanish(hocolMes, 2);
        const etcMesFmt = cbFormatNumberSpanish(etcMes, 2);
        const desbMesFmt = cbFormatNumberSpanish(desbalanceMes, 2);
        const pctMesFmt = cbFormatNumberSpanish(pctMes, 2);

        // Generar texto para WhatsApp
        let whatsAppMsg = '';
        if (esAlarmaDia) {
          const verboAfecto = afectoMes ? 'afectó' : 'no afectó';
          whatsAppMsg = '⚠️ *ALERTA DE DESBALANCE - BLOQUE VIM 8 (ARRECIFE)*\n' +
            '📅 *Fecha:* ' + fechaEspanol + '\n\n' +
            'El día de hoy hubo un desbalance mayor del 1% a tener en cuenta:\n' +
            '• *Cantidad Entregada (KPC):* ' + hocolDiaFmt + ' KPC\n' +
            '• *Cantidad Tomada (KPC):* ' + etcDiaFmt + ' KPC\n' +
            '• *Desbalance del día:* ' + desbDiaFmt + ' KPC (' + pctDiaFmt + '%)\n\n' +
            'Esto *' + verboAfecto + '* el desbalance total del mes:\n' +
            '• *Total acumulado entregado (KPC):* ' + hocolMesFmt + ' KPC\n' +
            '• *Total acumulado tomado (KPC):* ' + etcMesFmt + ' KPC\n' +
            '• *Desbalance total mes:* ' + desbMesFmt + ' KPC (' + pctMesFmt + '%)';
        } else {
          whatsAppMsg = '✅ *CONTROL DE DESBALANCE - BLOQUE VIM 8 (ARRECIFE)*\n' +
            '📅 *Fecha:* ' + fechaEspanol + '\n\n' +
            'El día de hoy el desbalance se encuentra dentro del límite normal (≤ 1.0%):\n' +
            '• *Cantidad Entregada (KPC):* ' + hocolDiaFmt + ' KPC\n' +
            '• *Cantidad Tomada (KPC):* ' + etcDiaFmt + ' KPC\n' +
            '• *Desbalance del día:* ' + desbDiaFmt + ' KPC (' + pctDiaFmt + '%)\n\n' +
            'Estado del desbalance total del mes:\n' +
            '• *Total acumulado entregado (KPC):* ' + hocolMesFmt + ' KPC\n' +
            '• *Total acumulado tomado (KPC):* ' + etcMesFmt + ' KPC\n' +
            '• *Desbalance total mes:* ' + desbMesFmt + ' KPC (' + pctMesFmt + '%) (*no afectó*)';
        }

        if (observacionDia) {
          whatsAppMsg += '\n\n📝 *Observación:* ' + observacionDia;
        }

        return {
          gasCombMmscf,
          gasCombX1000,
          hocolMmscf,
          hocolX1000,
          etcMmscf,
          etcX1000,
          desbalanceDia,
          pctDia,
          absPctDia,
          esAlarmaDia,
          hocolMes,
          etcMes,
          desbalanceMes,
          pctMes,
          absPctMes,
          afectoMes,
          fechaEspanol,
          hocolDiaFmt,
          etcDiaFmt,
          desbDiaFmt,
          pctDiaFmt,
          hocolMesFmt,
          etcMesFmt,
          desbMesFmt,
          pctMesFmt,
          observacionDia,
          whatsAppMsg
        };
      }

      function cbProcessCurrentData() {
        const dateInput = document.getElementById('cb-date-picker');
        const targetDate = dateInput ? dateInput.value : cbGetDefaultDate();
        cbUpdateEmailFields(targetDate);

        let rows = null;
        if (cbWorkbook) {
          const sheetSelect = document.getElementById('cb-sheet-select');
          const sheetName = sheetSelect ? sheetSelect.value : cbWorkbook.SheetNames[0];
          const sheet = cbWorkbook.Sheets[sheetName];
          if (sheet && typeof XLSX !== 'undefined') {
            rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
          }
        } else if (cbParsedCsvRows) {
          rows = cbParsedCsvRows;
        }

        const gasCombEl = document.getElementById('cb-gas-comb-val-1000');
        const gasCombOrigEl = document.getElementById('cb-gas-comb-val-orig');
        const hocolEl = document.getElementById('cb-hocol-val-1000');
        const hocolOrigEl = document.getElementById('cb-hocol-val-orig');
        const etcEl = document.getElementById('cb-etc-val-1000');
        const etcOrigEl = document.getElementById('cb-etc-val-orig');

        // Desbalance UI Elements
        const desbBadge = document.getElementById('cb-desbalance-badge');
        const desbDiaVal = document.getElementById('cb-desbalance-dia-val');
        const desbDiaPctBadge = document.getElementById('cb-desbalance-dia-pct-badge');
        const desbDiaStatusText = document.getElementById('cb-desbalance-dia-status-text');
        const desbHocolDia = document.getElementById('cb-desb-hocol-dia');
        const desbEtcDia = document.getElementById('cb-desb-etc-dia');
        const desbMesVal = document.getElementById('cb-desbalance-mes-val');
        const desbMesPctBadge = document.getElementById('cb-desbalance-mes-pct-badge');
        const desbMesStatusText = document.getElementById('cb-desbalance-mes-status-text');
        const desbHocolMes = document.getElementById('cb-desb-hocol-mes');
        const desbEtcMes = document.getElementById('cb-desb-etc-mes');
        const waDisplay = document.getElementById('cb-whatsapp-text-display');
        const waSection = document.getElementById('cb-whatsapp-section');
        const waTitle = document.getElementById('cb-whatsapp-title');
        const btnCopyWa = document.getElementById('cb-copy-whatsapp');
        const btnSendWa = document.getElementById('cb-btn-send-whatsapp');
        const obsWrapper = document.getElementById('cb-obs-wrapper');
        const obsTextEl = document.getElementById('cb-obs-text');
        const btnCopyObs = document.getElementById('cb-copy-obs');

        if (!rows) {
          if (gasCombEl) gasCombEl.textContent = '—';
          if (gasCombOrigEl) gasCombOrigEl.textContent = 'Original: — MMSCF';
          if (hocolEl) hocolEl.textContent = '—';
          if (hocolOrigEl) hocolOrigEl.textContent = 'Original: — MMSCF';
          if (etcEl) etcEl.textContent = '—';
          if (etcOrigEl) etcOrigEl.textContent = 'Original: — MMSCF';
          const btnThree = document.getElementById('cb-copy-three-excel');
          if (btnThree) btnThree.setAttribute('data-copy-val', '');

          if (desbBadge) {
            desbBadge.style.background = '#f1f5f9';
            desbBadge.style.color = '#64748b';
            desbBadge.style.borderColor = '#e2e8f0';
            desbBadge.innerHTML = '<span>Sin datos de balance</span>';
          }
          if (desbDiaVal) desbDiaVal.textContent = '—';
          if (desbDiaPctBadge) desbDiaPctBadge.textContent = '% Desbalance: —';
          if (desbDiaStatusText) desbDiaStatusText.textContent = '—';
          if (desbHocolDia) desbHocolDia.textContent = '—';
          if (desbEtcDia) desbEtcDia.textContent = '—';
          if (desbMesVal) desbMesVal.textContent = '—';
          if (desbMesPctBadge) desbMesPctBadge.textContent = '% Mes: —';
          if (desbMesStatusText) desbMesStatusText.textContent = '—';
          if (desbHocolMes) desbHocolMes.textContent = '—';
          if (desbEtcMes) desbEtcMes.textContent = '—';
          if (waDisplay) waDisplay.textContent = 'Cargue el archivo de balance para generar automáticamente el mensaje de alerta.';
          if (btnCopyWa) btnCopyWa.setAttribute('data-copy-val', '');
          if (btnSendWa) btnSendWa.removeAttribute('href');

          if (obsWrapper) {
            obsWrapper.style.background = '#f8fafc';
            obsWrapper.style.borderColor = '#e2e8f0';
          }
          if (obsTextEl) {
            obsTextEl.textContent = 'Sin observaciones registradas para esta fecha.';
            obsTextEl.style.color = '#94a3b8';
            obsTextEl.style.fontStyle = 'italic';
            obsTextEl.style.fontWeight = 'normal';
          }
          if (btnCopyObs) {
            btnCopyObs.style.display = 'none';
            btnCopyObs.setAttribute('data-copy-val', '');
          }
          return;
        }

        const extracted = cbExtractBalanceValues(rows, targetDate);
        if (extracted) {
          const gasCombFormatted = cbFormatNumberSpanish(extracted.gasCombX1000);
          const hocolFormatted = cbFormatNumberSpanish(extracted.hocolX1000);
          const etcFormatted = cbFormatNumberSpanish(extracted.etcX1000);

          if (gasCombEl) gasCombEl.textContent = gasCombFormatted;
          if (gasCombOrigEl) gasCombOrigEl.textContent = 'Original: ' + cbFormatNumberSpanish(extracted.gasCombMmscf) + ' MMSCF';
          if (hocolEl) hocolEl.textContent = hocolFormatted;
          if (hocolOrigEl) hocolOrigEl.textContent = 'Original: ' + cbFormatNumberSpanish(extracted.hocolMmscf) + ' MMSCF';
          if (etcEl) etcEl.textContent = etcFormatted;
          if (etcOrigEl) etcOrigEl.textContent = 'Original: ' + cbFormatNumberSpanish(extracted.etcMmscf) + ' MMSCF';

          // Update individual copy button data with Spanish comma format (no thousand separator)
          const btnCopyGasComb = document.getElementById('cb-copy-gas-comb');
          if (btnCopyGasComb) btnCopyGasComb.setAttribute('data-copy-val', gasCombFormatted);
          const btnCopyHocol = document.getElementById('cb-copy-hocol');
          if (btnCopyHocol) btnCopyHocol.setAttribute('data-copy-val', hocolFormatted);
          const btnCopyEtc = document.getElementById('cb-copy-etc');
          if (btnCopyEtc) btnCopyEtc.setAttribute('data-copy-val', etcFormatted);

          // Update 3-values for Excel (Gas Combustible, HOCOL, ETC separated by tab)
          const btnThree = document.getElementById('cb-copy-three-excel');
          if (btnThree) {
            btnThree.setAttribute('data-copy-val', gasCombFormatted + '\t' + hocolFormatted + '\t' + etcFormatted);
          }

          // Update Desbalance UI
          if (desbDiaVal) desbDiaVal.textContent = extracted.desbDiaFmt;
          if (desbDiaPctBadge) {
            desbDiaPctBadge.textContent = extracted.pctDiaFmt + '%';
            if (extracted.esAlarmaDia) {
              desbDiaPctBadge.style.background = '#fee2e2';
              desbDiaPctBadge.style.color = '#991b1b';
            } else {
              desbDiaPctBadge.style.background = '#dcfce7';
              desbDiaPctBadge.style.color = '#166534';
            }
          }
          if (desbDiaStatusText) {
            desbDiaStatusText.textContent = extracted.esAlarmaDia ? '⚠️ Supera el 1% permitido' : '✅ Dentro del 1% permitido';
            desbDiaStatusText.style.color = extracted.esAlarmaDia ? '#dc2626' : '#16a34a';
            desbDiaStatusText.style.fontWeight = '700';
          }
          if (desbHocolDia) desbHocolDia.textContent = extracted.hocolDiaFmt + ' KPC';
          if (desbEtcDia) desbEtcDia.textContent = extracted.etcDiaFmt + ' KPC';

          if (desbMesVal) desbMesVal.textContent = extracted.desbMesFmt;
          if (desbMesPctBadge) {
            desbMesPctBadge.textContent = extracted.pctMesFmt + '%';
            if (extracted.afectoMes) {
              desbMesPctBadge.style.background = '#fee2e2';
              desbMesPctBadge.style.color = '#991b1b';
            } else {
              desbMesPctBadge.style.background = '#dcfce7';
              desbMesPctBadge.style.color = '#166534';
            }
          }
          if (desbMesStatusText) {
            desbMesStatusText.textContent = extracted.afectoMes ? '⚠️ Afectó desbalance mes (> 1%)' : '✅ No afectó desbalance mes (≤ 1%)';
            desbMesStatusText.style.color = extracted.afectoMes ? '#dc2626' : '#16a34a';
          }
          if (desbHocolMes) desbHocolMes.textContent = extracted.hocolMesFmt + ' KPC';
          if (desbEtcMes) desbEtcMes.textContent = extracted.etcMesFmt + ' KPC';

          // Badge General Header
          if (desbBadge) {
            if (extracted.esAlarmaDia) {
              desbBadge.style.background = '#fef2f2';
              desbBadge.style.color = '#991b1b';
              desbBadge.style.borderColor = '#fecaca';
              desbBadge.innerHTML = '<span>⚠️ ALERTA: Desbalance diario > 1%</span>';
            } else {
              desbBadge.style.background = '#f0fdf4';
              desbBadge.style.color = '#166534';
              desbBadge.style.borderColor = '#bbf7d0';
              desbBadge.innerHTML = '<span>✅ Desbalance normal (≤ 1%)</span>';
            }
          }

          // Update Observaciones UI
          if (extracted.observacionDia) {
            if (obsWrapper) {
              obsWrapper.style.background = '#eff6ff';
              obsWrapper.style.borderColor = '#93c5fd';
            }
            if (obsTextEl) {
              obsTextEl.textContent = extracted.observacionDia;
              obsTextEl.style.color = '#1e3a8a';
              obsTextEl.style.fontStyle = 'normal';
              obsTextEl.style.fontWeight = '500';
            }
            if (btnCopyObs) {
              btnCopyObs.style.display = 'inline-flex';
              btnCopyObs.setAttribute('data-copy-val', extracted.observacionDia);
            }
          } else {
            if (obsWrapper) {
              obsWrapper.style.background = '#f8fafc';
              obsWrapper.style.borderColor = '#e2e8f0';
            }
            if (obsTextEl) {
              obsTextEl.textContent = 'Sin observaciones registradas para esta fecha.';
              obsTextEl.style.color = '#94a3b8';
              obsTextEl.style.fontStyle = 'italic';
              obsTextEl.style.fontWeight = 'normal';
            }
            if (btnCopyObs) {
              btnCopyObs.style.display = 'none';
              btnCopyObs.setAttribute('data-copy-val', '');
            }
          }

          // WhatsApp Section
          if (waDisplay) waDisplay.textContent = extracted.whatsAppMsg;
          if (btnCopyWa) btnCopyWa.setAttribute('data-copy-val', extracted.whatsAppMsg);
          if (btnSendWa) {
            btnSendWa.href = 'https://api.whatsapp.com/send?text=' + encodeURIComponent(extracted.whatsAppMsg);
          }
          if (waSection) {
            if (extracted.esAlarmaDia) {
              waSection.style.background = '#fff7ed';
              waSection.style.borderColor = '#fdba74';
              if (waTitle) {
                waTitle.style.color = '#9a3412';
                waTitle.textContent = '⚠️ ALERTA GENERADA: Mensaje de WhatsApp (Desbalance > 1%)';
              }
            } else {
              waSection.style.background = '#f0fdf4';
              waSection.style.borderColor = '#bbf7d0';
              if (waTitle) {
                waTitle.style.color = '#166534';
                waTitle.textContent = '✅ Mensaje de WhatsApp (Desbalance Normal ≤ 1%)';
              }
            }
          }
        } else {
          if (gasCombEl) gasCombEl.textContent = 'No hallado';
          if (gasCombOrigEl) gasCombOrigEl.textContent = 'Sin datos para ' + targetDate;
          if (hocolEl) hocolEl.textContent = 'No hallado';
          if (hocolOrigEl) hocolOrigEl.textContent = 'Sin datos para ' + targetDate;
          if (etcEl) etcEl.textContent = 'No hallado';
          if (etcOrigEl) etcOrigEl.textContent = 'Sin datos para ' + targetDate;
          const btnThree = document.getElementById('cb-copy-three-excel');
          if (btnThree) btnThree.setAttribute('data-copy-val', '');

          if (desbBadge) {
            desbBadge.style.background = '#f1f5f9';
            desbBadge.style.color = '#64748b';
            desbBadge.style.borderColor = '#e2e8f0';
            desbBadge.innerHTML = '<span>Sin datos para ' + targetDate + '</span>';
          }
          if (desbDiaVal) desbDiaVal.textContent = '—';
          if (desbDiaPctBadge) desbDiaPctBadge.textContent = '% Desbalance: —';
          if (desbDiaStatusText) desbDiaStatusText.textContent = '—';
          if (desbHocolDia) desbHocolDia.textContent = '—';
          if (desbEtcDia) desbEtcDia.textContent = '—';
          if (desbMesVal) desbMesVal.textContent = '—';
          if (desbMesPctBadge) desbMesPctBadge.textContent = '% Mes: —';
          if (desbMesStatusText) desbMesStatusText.textContent = '—';
          if (desbHocolMes) desbHocolMes.textContent = '—';
          if (desbEtcMes) desbEtcMes.textContent = '—';
          if (waDisplay) waDisplay.textContent = 'No se encontraron datos para la fecha ' + targetDate;
          if (btnCopyWa) btnCopyWa.setAttribute('data-copy-val', '');
          if (btnSendWa) btnSendWa.removeAttribute('href');

          if (obsWrapper) {
            obsWrapper.style.background = '#f8fafc';
            obsWrapper.style.borderColor = '#e2e8f0';
          }
          if (obsTextEl) {
            obsTextEl.textContent = 'Sin datos de observación para ' + targetDate;
            obsTextEl.style.color = '#94a3b8';
            obsTextEl.style.fontStyle = 'italic';
            obsTextEl.style.fontWeight = 'normal';
          }
          if (btnCopyObs) {
            btnCopyObs.style.display = 'none';
            btnCopyObs.setAttribute('data-copy-val', '');
          }
        }
      }

      function cbParseCsvText(text) {
        const lines = text.split(/\r?\n/);
        const rows = [];
        for (let line of lines) {
          if (!line.trim()) continue;
          const row = [];
          let insideQuotes = false;
          let field = '';
          for (let i = 0; i < line.length; i++) {
            const char = line[i];
            if (char === '"') {
              insideQuotes = !insideQuotes;
            } else if (char === ',' && !insideQuotes) {
              row.push(field.trim());
              field = '';
            } else {
              field += char;
            }
          }
          row.push(field.trim());
          rows.push(row);
        }
        return rows;
      }

      function cbHandleFile(file) {
        if (!file) return;
        cbFileName = file.name;
        const isCsv = file.name.toLowerCase().endsWith('.csv');

        const reader = new FileReader();
        if (isCsv) {
          reader.onload = function(e) {
            const text = e.target.result;
            cbParsedCsvRows = cbParseCsvText(text);
            cbWorkbook = null;
            cbShowFileStatus(file.name, null);
            cbProcessCurrentData();
          };
          reader.readAsText(file);
        } else {
          reader.onload = function(e) {
            try {
              if (typeof XLSX === 'undefined') {
                alert('La librería XLSX no está disponible');
                return;
              }
              const data = new Uint8Array(e.target.result);
              cbWorkbook = XLSX.read(data, { type: 'array', cellDates: true });
              cbParsedCsvRows = null;
              cbPopulateSheets(cbWorkbook.SheetNames);
              cbShowFileStatus(file.name, cbWorkbook.SheetNames);
              cbProcessCurrentData();
            } catch(err) {
              alert('Error al leer el archivo Excel: ' + err.message);
            }
          };
          reader.readAsArrayBuffer(file);
        }
      }

      function cbPopulateSheets(sheetNames) {
        const select = document.getElementById('cb-sheet-select');
        const label = document.getElementById('cb-sheet-label');
        if (!select || !label) return;
        select.innerHTML = '';
        if (!sheetNames || sheetNames.length === 0) {
          label.style.display = 'none';
          return;
        }

        // Determine current month in Spanish
        const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
        const now = new Date();
        const currentMonthName = months[now.getMonth()];

        let bestMatchIdx = sheetNames.length - 1; // default to last sheet
        sheetNames.forEach((name, idx) => {
          const opt = document.createElement('option');
          opt.value = name;
          opt.textContent = name;
          select.appendChild(opt);

          const lower = name.toLowerCase();
          if (lower.includes(currentMonthName)) {
            bestMatchIdx = idx;
          }
        });

        select.selectedIndex = bestMatchIdx;
        label.style.display = 'inline-flex';
      }

      function cbShowFileStatus(name, sheets) {
        const statusBox = document.getElementById('cb-file-status');
        const statusText = document.getElementById('cb-status-text');
        if (!statusBox || !statusText) return;
        statusBox.style.display = 'flex';
        let detail = name;
        if (sheets && sheets.length > 0) {
          detail += ' (' + sheets.length + ' hojas detectadas)';
        }
        statusText.textContent = detail;
      }

      function cbOpenPreviewModal() {
        const modal = document.getElementById('cb-preview-modal');
        if (!modal) return;

        let rows = null;
        let sheetTitle = 'Archivo CSV';
        if (cbWorkbook) {
          const sheetSelect = document.getElementById('cb-sheet-select');
          const sheetName = sheetSelect ? sheetSelect.value : cbWorkbook.SheetNames[0];
          sheetTitle = 'Hoja: ' + sheetName;
          const sheet = cbWorkbook.Sheets[sheetName];
          if (sheet && typeof XLSX !== 'undefined') {
            rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
          }
        } else if (cbParsedCsvRows) {
          rows = cbParsedCsvRows;
        }

        if (!rows || rows.length === 0) {
          alert('Por favor carga primero un archivo para poder previsualizarlo.');
          return;
        }

        const titleEl = document.getElementById('cb-modal-title');
        if (titleEl) titleEl.textContent = 'Previsualización: ' + (cbFileName || 'Archivo');
        const subTitleEl = document.getElementById('cb-modal-subtitle');
        if (subTitleEl) subTitleEl.textContent = sheetTitle + ' (' + rows.length + ' filas encontradas)';

        const dateInput = document.getElementById('cb-date-picker');
        const targetDate = dateInput ? dateInput.value : '';

        // Render Table
        let tableHtml = '<table style="width:100%; border-collapse:collapse; font-size:12px; font-family:monospace, inherit; white-space:nowrap;">';
        const maxRows = Math.min(rows.length, 1000);
        for (let r = 0; r < maxRows; r++) {
          const row = rows[r] || [];
          const isTargetRow = targetDate && row.some(cell => String(cell).includes(targetDate));
          const rowBg = isTargetRow ? 'background:#fef08a; font-weight:700;' : (r % 2 === 0 ? 'background:#ffffff;' : 'background:#f8fafc;');
          const borderStyle = isTargetRow ? 'border-top:2px solid #ca8a04; border-bottom:2px solid #ca8a04;' : 'border-bottom:1px solid #e2e8f0;';

          tableHtml += '<tr style="' + rowBg + borderStyle + '">';
          tableHtml += '<td style="padding:4px 8px; border-right:1px solid #cbd5e1; color:#94a3b8; font-size:10.5px; user-select:none; text-align:right;">' + (r + 1) + '</td>';

          for (let c = 0; c < Math.min(row.length, 16); c++) {
            let val = row[c];
            if (val instanceof Date) {
              val = val.toISOString().slice(0, 10);
            } else if (typeof val === 'number') {
              val = Math.round(val * 10000) / 10000;
            }
            const cellText = val !== undefined && val !== null ? String(val) : '';
            const cellHighlight = isTargetRow && (c === 2 || c === 5 || c === 11) ? 'color:#b45309; text-decoration:underline;' : '';
            tableHtml += '<td style="padding:4px 8px; border-right:1px solid #f1f5f9; ' + cellHighlight + '">' + (cellText || '&nbsp;') + '</td>';
          }
          tableHtml += '</tr>';
        }
        tableHtml += '</table>';

        const container = document.getElementById('cb-modal-table-container');
        if (container) container.innerHTML = tableHtml;

        const infoEl = document.getElementById('cb-modal-info');
        if (infoEl) {
          infoEl.textContent = 'Mostrando ' + maxRows + ' de ' + rows.length + ' filas. La fila resaltada en amarillo corresponde a la fecha de corte (' + targetDate + ').';
        }

        modal.style.display = 'flex';
      }

      function cbClosePreviewModal() {
        const modal = document.getElementById('cb-preview-modal');
        if (modal) modal.style.display = 'none';
      }

      function cbResetFile() {
        cbWorkbook = null;
        cbParsedCsvRows = null;
        cbFileName = '';
        const fileInput = document.getElementById('cb-file-input');
        if (fileInput) fileInput.value = '';
        const statusBox = document.getElementById('cb-file-status');
        if (statusBox) statusBox.style.display = 'none';
        const sheetLabel = document.getElementById('cb-sheet-label');
        if (sheetLabel) sheetLabel.style.display = 'none';
        cbProcessCurrentData();
      }

      // Initialize Correo Balance Listeners on DOM load or immediate
      function cbInit() {
        const datePicker = document.getElementById('cb-date-picker');
        if (datePicker && !datePicker.value) {
          datePicker.value = cbGetDefaultDate();
        }
        cbUpdateEmailFields(datePicker ? datePicker.value : cbGetDefaultDate());

        if (datePicker) {
          datePicker.addEventListener('change', () => {
            cbProcessCurrentData();
          });
        }

        const sheetSelect = document.getElementById('cb-sheet-select');
        if (sheetSelect) {
          sheetSelect.addEventListener('change', () => {
            cbProcessCurrentData();
          });
        }

        const fileInput = document.getElementById('cb-file-input');
        if (fileInput) {
          fileInput.addEventListener('change', (e) => {
            if (e.target.files && e.target.files[0]) {
              cbHandleFile(e.target.files[0]);
            }
          });
        }

        const dropZone = document.getElementById('cb-drop-zone');
        if (fileInput) {
          fileInput.addEventListener('click', (e) => {
            e.stopPropagation();
          });
        }
        if (dropZone && fileInput) {
          dropZone.addEventListener('click', () => {
            fileInput.click();
          });
          dropZone.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInput.click();
            }
          });
          dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropZone.classList.add('dragover');
          });
          dropZone.addEventListener('dragleave', () => {
            dropZone.classList.remove('dragover');
          });
          dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropZone.classList.remove('dragover');
            if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
              cbHandleFile(e.dataTransfer.files[0]);
            }
          });
        }

        const btnClear = document.getElementById('cb-btn-clear-file');
        if (btnClear) {
          btnClear.addEventListener('click', cbResetFile);
        }

        // Boton copiar 3 valores en fila para Excel
        const btnCopyThree = document.getElementById('cb-copy-three-excel');
        if (btnCopyThree) {
          btnCopyThree.addEventListener('click', function() {
            const val = this.getAttribute('data-copy-val') || '';
            cbCopyText(val, this);
          });
        }

        // Boton copiar mensaje de WhatsApp de desbalance
        const btnCopyWa = document.getElementById('cb-copy-whatsapp');
        if (btnCopyWa) {
          btnCopyWa.addEventListener('click', function() {
            const val = this.getAttribute('data-copy-val') || '';
            cbCopyText(val, this);
          });
        }

        // Boton copiar observación del día
        const btnCopyObs = document.getElementById('cb-copy-obs');
        if (btnCopyObs) {
          btnCopyObs.addEventListener('click', function() {
            const val = this.getAttribute('data-copy-val') || '';
            cbCopyText(val, this);
          });
        }

        // Boton previsualizar archivo
        const btnPreview = document.getElementById('cb-btn-preview-file');
        if (btnPreview) {
          btnPreview.addEventListener('click', cbOpenPreviewModal);
        }

        // Modal close listeners
        const modalCloseBtn = document.getElementById('cb-modal-close-btn');
        if (modalCloseBtn) modalCloseBtn.addEventListener('click', cbClosePreviewModal);
        const modalBottomCloseBtn = document.getElementById('cb-modal-btn-close-bottom');
        if (modalBottomCloseBtn) modalBottomCloseBtn.addEventListener('click', cbClosePreviewModal);
        const previewModal = document.getElementById('cb-preview-modal');
        if (previewModal) {
          previewModal.addEventListener('click', (e) => {
            if (e.target === previewModal) cbClosePreviewModal();
          });
        }
        document.addEventListener('keydown', (e) => {
          if (e.key === 'Escape') cbClosePreviewModal();
        });

        // Copy buttons
        const btnCopyGasComb = document.getElementById('cb-copy-gas-comb');
        if (btnCopyGasComb) {
          btnCopyGasComb.addEventListener('click', function() {
            const val = this.getAttribute('data-copy-val') || '';
            cbCopyText(val, this);
          });
        }

        const btnCopyHocol = document.getElementById('cb-copy-hocol');
        if (btnCopyHocol) {
          btnCopyHocol.addEventListener('click', function() {
            const val = this.getAttribute('data-copy-val') || '';
            cbCopyText(val, this);
          });
        }

        const btnCopyEtc = document.getElementById('cb-copy-etc');
        if (btnCopyEtc) {
          btnCopyEtc.addEventListener('click', function() {
            const val = this.getAttribute('data-copy-val') || '';
            cbCopyText(val, this);
          });
        }

        const btnCopyPara = document.getElementById('cb-copy-para');
        if (btnCopyPara) {
          btnCopyPara.addEventListener('click', function() {
            cbCopyText(CB_RECIPIENTS.to, this);
          });
        }

        const btnCopyCc = document.getElementById('cb-copy-cc');
        if (btnCopyCc) {
          btnCopyCc.addEventListener('click', function() {
            cbCopyText(CB_RECIPIENTS.cc, this);
          });
        }

        const btnCopyCco = document.getElementById('cb-copy-cco');
        if (btnCopyCco) {
          btnCopyCco.addEventListener('click', function() {
            cbCopyText(CB_RECIPIENTS.bcc, this);
          });
        }

        const btnCopyAsunto = document.getElementById('cb-copy-asunto');
        if (btnCopyAsunto) {
          btnCopyAsunto.addEventListener('click', function() {
            cbCopyText(CB_RECIPIENTS.subject, this);
          });
        }

        const btnCopyCuerpo = document.getElementById('cb-copy-cuerpo');
        if (btnCopyCuerpo) {
          btnCopyCuerpo.addEventListener('click', function() {
            const ta = document.getElementById('cb-cuerpo-textarea');
            cbCopyText(ta ? ta.value : '', this);
          });
        }

        const btnCopyAll = document.getElementById('cb-copy-all-email');
        if (btnCopyAll) {
          btnCopyAll.addEventListener('click', function() {
            const ta = document.getElementById('cb-cuerpo-textarea');
            const allText = 'Para: ' + CB_RECIPIENTS.to + '\n' +
                            'CC: ' + CB_RECIPIENTS.cc + '\n' +
                            'CCO: ' + CB_RECIPIENTS.bcc + '\n' +
                            'Asunto: ' + CB_RECIPIENTS.subject + '\n\n' +
                            (ta ? ta.value : '');
            cbCopyText(allText, this);
          });
        }
      }

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', cbInit);
      } else {
        cbInit();
      }

