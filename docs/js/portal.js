// Portal: precio de bolsa, utilidades compartidas (copiar, descargar, compartir), menú, despacho, multidespacho y ejecución de contratos.

      let autoData = null;

      let manualData = null;

      const API_BASE_URL = window.API_BASE_URL || 'http://localhost:5000';

      async function loadData(){

        try{

          const r = await fetch('data/precio_actual.json');

          if(!r.ok) throw new Error('No data');

          const d = await r.json();

          // Validate structure: must have serie array with 24 numeric values

          if(!d || !Array.isArray(d.serie) || d.serie.length !== 24 || d.serie.some(v=>typeof v !== 'number')){

            throw new Error('Datos inválidos o incompletos (se esperan 24 valores en "serie").');

          }

          d.serie = normalizeSerie(d.serie);

          autoData = d;

          render(d, 'auto');

        }catch(e){

          autoData = null;

          document.getElementById('k-prom').innerText = '—';

          document.getElementById('k-max').innerText = '—';

          document.getElementById('k-min').innerText = '—';

          document.getElementById('k-horas').innerText = '—';

          if(window.autoChart){ window.autoChart.destroy(); window.autoChart = null; }

          console.warn('loadData error:', e.message);

        }

      }



      function render(d, mode='auto'){

        const manual = mode === 'manual';

        const prefix = manual ? 'manual-' : '';

        if(manual){

          document.getElementById('manual-title-date').innerText = `Precio de Bolsa (MANUAL) — ${d.date}`;

        }

        document.getElementById(prefix + 'k-prom').innerText = `$${Number(d.promedio).toFixed(2)}`;

        document.getElementById(prefix + 'k-max').innerText = `$${Number(d.maximo).toFixed(2)}`;

        document.getElementById(prefix + 'k-min').innerText = `$${Number(d.minimo).toFixed(2)}`;

        const umbral = d.umbral || (d.precio_escasez*0.95);

        const horas = d.serie.filter(x=>x>=umbral).length;

        document.getElementById(prefix + 'k-horas').innerText = horas;

        document.getElementById(manual ? 'manual-original-text' : 'original-text').innerText = buildOriginalText(d);

        if(manual) document.getElementById('manual-results').hidden = false;

        drawPriceChart(manual ? 'manual-chart' : 'chart', d, manual ? 'manualChart' : 'autoChart');



        // history

        if(manual) return;

        try{

          fetch('data/historico.json').then(r=>r.json()).then(hist=>{

            const tb = document.querySelector('#history-table tbody');tb.innerHTML='';

            hist.slice(-20).reverse().forEach(h=>{

              const tr=document.createElement('tr');tr.innerHTML=`<td>${h.date}</td><td>$${Number(h.promedio).toFixed(2)}</td><td>$${Number(h.maximo).toFixed(2)}</td><td>$${Number(h.minimo).toFixed(2)}</td>`;tb.appendChild(tr);

            });

          }).catch(()=>{});

        }catch(e){}

      }



      const priceLabelsPlugin = {

        id: 'priceLabels',

        afterDatasetsDraw(chart){

          const dataset = chart.data.datasets[0];

          const meta = chart.getDatasetMeta(0);

          const ctx = chart.ctx;

          const chartArea = chart.chartArea;

          const candidates = dataset.data.map((value, index) => ({value, index, point: meta.data[index]}));

          const labelIndexes = new Set([0, dataset.data.length - 1]);

          dataset.data.forEach((value, index) => {

            const previous = dataset.data[index - 1];

            const next = dataset.data[index + 1];

            if(index === 0 || index === dataset.data.length - 1 || value === Math.max(...dataset.data) || value === Math.min(...dataset.data) || (previous !== undefined && Math.abs(value - previous) >= 20) || (next !== undefined && Math.abs(next - value) >= 20)) labelIndexes.add(index);

          });

          const selected = candidates.filter(item => labelIndexes.has(item.index)).sort((a,b) => a.point.x - b.point.x);

          const occupied = [];

          ctx.save();

          ctx.fillStyle = '#222';

          ctx.font = '10px Segoe UI, Arial, sans-serif';

          ctx.textAlign = 'center';

          selected.forEach(item => {

            const text = money(item.value);

            const width = ctx.measureText(text).width + 10;

            const preferredY = item.point.y < chartArea.top + 42 ? item.point.y + 24 : item.point.y - 12;

            const candidatesY = [preferredY, item.point.y + 24, item.point.y - 12, item.point.y + 38, item.point.y - 26];

            let y = candidatesY.find(candidate => candidate > chartArea.top + 12 && candidate < chartArea.bottom - 4 && !occupied.some(box => Math.abs(box.x - item.point.x) < (box.width + width) / 2 && Math.abs(box.y - candidate) < 18));

            if(y === undefined) return;

            occupied.push({x:item.point.x, y, width});

            ctx.fillText(text, item.point.x, y);

          });

          drawInternalLegend(chart, ctx);

          ctx.restore();

        }

      };



      const whiteChartBackgroundPlugin = {

        id: 'whiteChartBackground',

        beforeDraw(chart){

          const ctx = chart.ctx;

          ctx.save();

          ctx.fillStyle = '#ffffff';

          ctx.fillRect(0, 0, chart.width, chart.height);

          ctx.restore();

        }

      };



      function drawInternalLegend(chart, ctx){

        const x = chart.chartArea.left + 18;

        const y = chart.chartArea.top + 18;

        const width = Math.min(205, chart.chartArea.width * 0.36);

        const rows = [

          ['Costo Marginal', '#999999', false],

          ['Cambios Significativos', '#f2a007', true],

          ['Máximo', '#c43d3d', false],

          ['Mínimo', '#4b9b5f', false],

          ['Umbral de Escasez', '#3159ad', false]

        ];

        const rowHeight = 16;

        ctx.fillStyle = 'rgba(255,255,255,0.94)';

        ctx.strokeStyle = '#d2d2d2';

        ctx.lineWidth = 1;

        ctx.fillRect(x, y, width, rowHeight * rows.length + 14);

        ctx.strokeRect(x, y, width, rowHeight * rows.length + 14);

        ctx.font = '10px Segoe UI, Arial, sans-serif';

        ctx.textAlign = 'left';

        rows.forEach((row, index) => {

          const rowY = y + 17 + index * rowHeight;

          ctx.strokeStyle = row[1];

          ctx.lineWidth = 2;

          if(row[2]){

            ctx.fillStyle = row[1];

            ctx.beginPath();

            ctx.arc(x + 10, rowY - 3, 4, 0, Math.PI * 2);

            ctx.fill();

          } else {

            ctx.setLineDash(index > 1 ? [5, 3] : []);

            ctx.beginPath();

            ctx.moveTo(x + 4, rowY - 3);

            ctx.lineTo(x + 18, rowY - 3);

            ctx.stroke();

            ctx.setLineDash([]);

          }

          ctx.fillStyle = '#222';

          ctx.fillText(row[0], x + 25, rowY);

        });

      }



      function priceChartConfig(d){

        const maximo = Math.max(...d.serie);

        const minimo = Math.min(...d.serie);

        const umbral = Number(d.umbral || d.precio_escasez * 0.95);

        const significantIndexes = new Set(d.serie.map((value, index) => index === 0 || Math.abs(value - d.serie[index - 1]) >= 20 ? index : null).filter(index => index !== null));

        const pointColors = d.serie.map((_, index) => significantIndexes.has(index) ? '#f2a007' : '#999999');

        const labels = d.serie.map((_, index) => String(index).padStart(2, '0'));

        const reference = (value, label, color) => ({

          label: `${label}: $${money(value)}`,

          data: labels.map(() => value),

          borderColor: color,

          borderDash: [6, 4],

          borderWidth: 1.5,

          pointRadius: 0,

          pointHoverRadius: 0,

          fill: false

        });

        return {

          type: 'line',

          plugins: [whiteChartBackgroundPlugin, priceLabelsPlugin],

          data: {

            labels,

            datasets: [

              {label:'Costo Marginal', data:d.serie, borderColor:'#999999', backgroundColor:'#999999', borderWidth:2, pointRadius:5, pointBackgroundColor:pointColors, pointBorderColor:pointColors, pointBorderWidth:1, tension:0},

              reference(maximo, 'Máximo', '#c43d3d'),

              reference(minimo, 'Mínimo', '#4b9b5f'),

              reference(umbral, 'Umbral de Escasez', '#3159ad')

            ]

          },

          options: {

            responsive: true,

            maintainAspectRatio: false,

            layout: {padding: {top: 18, right: 12, bottom: 4, left: 8}},

            scales: {

              y: {min: Math.max(0, minimo - 50), max: maximo + 50, ticks:{font:{weight:'bold'}}, title:{display:true, text:'($) Costo Marginal', font:{weight:'bold'}}},

              x: {ticks:{font:{weight:'bold'}}, title:{display:true, text:'Horas', font:{weight:'bold'}}, grid:{display:false}}

            },

            plugins: {

              legend:{display:false},

              title:{display:true, text:'Precio de Bolsa (máximos y mínimos horarios)', color:'#222', font:{size:18, weight:'500'}, padding:{top:2,bottom:12}}

            }

          }

        };

      }



      function drawPriceChart(canvasId, d, chartKey){

        const canvas = document.getElementById(canvasId);

        if(!canvas) return;

        if(window[chartKey]) window[chartKey].destroy();

        window[chartKey] = new Chart(canvas.getContext('2d'), priceChartConfig(d));

      }



      // La leyenda (205px) y las etiquetas (10px) son de tamano fijo: en un lienzo

      // angosto de celular se comen la grafica y se salen por los bordes. Por eso la

      // imagen que se exporta se dibuja siempre a lo ancho, fuera de pantalla, y no

      // se captura la que se ve en el telefono.

      const PRICE_EXPORT_WIDTH = 1200;

      const PRICE_EXPORT_HEIGHT = 675;



      async function renderPriceChartExport(d){

        const holder = document.createElement('div');

        holder.style.cssText = 'position:fixed;left:-20000px;top:0;width:' + PRICE_EXPORT_WIDTH + 'px;height:' + PRICE_EXPORT_HEIGHT + 'px;background:#fff';

        const canvas = document.createElement('canvas');

        canvas.width = PRICE_EXPORT_WIDTH;

        canvas.height = PRICE_EXPORT_HEIGHT;

        holder.appendChild(canvas);

        document.body.appendChild(holder);

        const config = priceChartConfig(d);

        config.options.responsive = false;

        config.options.maintainAspectRatio = false;

        config.options.animation = false;

        config.options.devicePixelRatio = 1;

        // Mas aire a los lados: la etiqueta del ultimo valor se centra en el punto y

        // con el relleno de pantalla sobresale por el borde derecho.

        config.options.layout = {padding:{top:22, right:46, bottom:8, left:14}};

        let chart;

        try{

          chart = new Chart(canvas.getContext('2d'), config);

          chart.resize(PRICE_EXPORT_WIDTH, PRICE_EXPORT_HEIGHT);

          chart.update('none');

          // requestAnimationFrame no se dispara si la pestana esta en segundo plano.

          await new Promise(resolve => setTimeout(resolve, 0));

          return flattenOnWhite(canvas);

        }finally{

          if(chart) chart.destroy();

          holder.remove();

        }

      }



      /* ---------- Utilidades para copiar, compartir y leer archivos ---------- */



      const WHATSAPP_TEXT_LIMIT = 1800;



      function canShareFiles(files){

        return typeof navigator !== 'undefined' && !!navigator.share && !!navigator.canShare && navigator.canShare({files});

      }



      // Los TXT suelen venir en Windows-1252; si UTF-8 estricto falla, reintentamos con ese juego.

      async function readTextFile(file){

        const buffer = await file.arrayBuffer();

        try{ return new TextDecoder('utf-8', {fatal:true}).decode(buffer); }

        catch(e){ return new TextDecoder('windows-1252').decode(buffer); }

      }



      function canvasToBlob(canvas){

        return new Promise((resolve, reject)=>{

          canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('No se pudo generar la imagen')), 'image/png');

        });

      }



      // El canvas de Chart.js es transparente y WhatsApp lo mostraria con fondo negro.

      function flattenOnWhite(source){

        const out = document.createElement('canvas');

        out.width = source.width;

        out.height = source.height;

        const ctx = out.getContext('2d');

        ctx.fillStyle = '#ffffff';

        ctx.fillRect(0, 0, out.width, out.height);

        ctx.drawImage(source, 0, 0);

        return out;

      }



      async function copyTextToClipboard(text){

        try{

          await navigator.clipboard.writeText(text);

          return true;

        }catch(e){

          const helper = document.createElement('textarea');

          helper.value = text;

          helper.setAttribute('readonly','');

          helper.style.position = 'fixed';

          helper.style.top = '-1000px';

          document.body.appendChild(helper);

          helper.select();

          let ok = false;

          try{ ok = document.execCommand('copy'); }catch(err){ ok = false; }

          helper.remove();

          return ok;

        }

      }



      async function copyImageToClipboard(blob){

        if(!navigator.clipboard || !navigator.clipboard.write || typeof ClipboardItem === 'undefined') return false;

        try{

          await navigator.clipboard.write([new ClipboardItem({'image/png': blob})]);

          return true;

        }catch(e){ return false; }

      }



      function downloadBlob(blob, filename){

        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');

        link.href = url;

        link.download = filename;

        document.body.appendChild(link);

        link.click();

        link.remove();

        setTimeout(()=>URL.revokeObjectURL(url), 5000);

      }



      function openWhatsAppWithText(text){

        const body = (text || '').slice(0, WHATSAPP_TEXT_LIMIT);

        window.open('https://wa.me/?text=' + encodeURIComponent(body), '_blank', 'noopener');

      }



      function flash(node, message, tone){

        if(!node) return;

        node.innerText = message;

        node.style.color = tone === 'error' ? 'var(--highlight)' : tone === 'muted' ? 'var(--muted)' : '#1d7a4c';

        clearTimeout(node._flashTimer);

        node._flashTimer = setTimeout(()=>{ node.innerText = ''; node.style.color = ''; }, 8000);

      }



      // Celular: Web Share envia imagen y texto juntos. Escritorio: portapapeles (o descarga) + WhatsApp Web.

      async function shareToWhatsApp(options){

        const blob = options.blob;

        const filename = options.filename;

        const text = options.text || '';

        const status = options.status;

        const file = blob ? new File([blob], filename, {type:'image/png'}) : null;

        if(file && canShareFiles([file])){

          try{

            await navigator.share({files:[file], text});

            flash(status, 'Compartido.');

            return;

          }catch(e){

            if(e && e.name === 'AbortError'){ flash(status, 'Envio cancelado.', 'muted'); return; }

          }

        }

        let note = '';

        if(blob){

          const copied = await copyImageToClipboard(blob);

          if(copied){

            note = 'Imagen copiada al portapapeles: pegala en WhatsApp con Ctrl+V. ';

          }else{

            downloadBlob(blob, filename);

            note = 'Tu navegador no permite copiar imagenes, se descargo ' + filename + ': adjuntala en WhatsApp. ';

          }

        }

        if(text) openWhatsAppWithText(text);

        flash(status, note + (text ? 'WhatsApp abierto con el texto.' : ''));

      }



      async function priceChartBlob(chartKey){

        const d = chartKey === 'manualChart' ? manualData : autoData;

        if(d && Array.isArray(d.serie)) return canvasToBlob(await renderPriceChartExport(d));

        const chart = window[chartKey];

        if(!chart) throw new Error('Primero ejecuta los datos para generar la grafica.');

        return canvasToBlob(flattenOnWhite(chart.canvas));

      }



      // Adjuntar .txt en vez de copiar y pegar: lee el archivo y dispara el procesamiento.

      function setupFileAttach(config){

        const input = document.getElementById(config.inputId);

        const drop = document.getElementById(config.dropId);

        const nameLabel = document.getElementById(config.nameId);

        const textarea = document.getElementById(config.textareaId);

        const status = document.getElementById(config.statusId);

        if(!input || !drop || !textarea) return;



        async function handle(file){

          if(!file) return;

          const name = (file.name || '').toLowerCase();

          const looksText = /\.(txt|csv|json|prn|dat)$/.test(name) || (file.type || '').startsWith('text/');

          if(!looksText){

            if(status) status.innerText = 'Estado: el archivo debe ser .txt (tambien acepta .csv o .json)';

            return;

          }

          try{

            textarea.value = await readTextFile(file);

            if(nameLabel) nameLabel.innerText = file.name + ' \u2014 ' + (file.size/1024).toFixed(1) + ' KB';

            config.onLoaded();

          }catch(e){

            if(status) status.innerText = 'Estado: no se pudo leer el archivo \u2014 ' + e.message;

          }

        }



        input.addEventListener('change', ()=>handle(input.files && input.files[0]));

        [drop, textarea].forEach(zone=>{

          zone.addEventListener('dragover', event=>{ event.preventDefault(); drop.classList.add('dragover'); });

          zone.addEventListener('dragleave', ()=>drop.classList.remove('dragover'));

          zone.addEventListener('drop', event=>{

            const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];

            if(!file) return;

            event.preventDefault();

            drop.classList.remove('dragover');

            input.value = '';

            handle(file);

          });

        });

      }



      async function downloadChart(chartKey, filename, statusId){

        const status = statusId ? document.getElementById(statusId) : null;

        try{

          downloadBlob(await priceChartBlob(chartKey), filename);

          flash(status, 'Imagen descargada: ' + filename);

        }catch(e){

          if(status) flash(status, e.message, 'error'); else alert(e.message);

        }

      }



      function normalizeSerie(values){

        const serie = values.map(Number);

        return Math.max(...serie) > 10000 ? serie.map(value => value / 1000) : serie;

      }



      function money(value){

        return Number(value).toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:2});

      }



      function buildOriginalText(d){

        const umbral = Number(d.umbral || d.precio_escasez * 0.95);

        const maximo = Math.max(...d.serie);

        const minimo = Math.min(...d.serie);

        const promedio = d.serie.reduce((sum, value) => sum + value, 0) / d.serie.length;

        const supera = d.serie.filter(value => value >= umbral).length;

        const diferencia = maximo - umbral;

        const lines = [

          'Precio de bolsa horario', '',

          `-*Precio Escasez: $${money(d.precio_escasez)}*`,

          `-Umbral de Escasez: *$${money(umbral)}*`,

          `-Los valores máximos alcanzan: $${money(maximo)} a $${money(diferencia)} sobre el umbral`,

          `-Mínimo: $${money(minimo)}`,

          `-Promedio: $${money(promedio)}`,

          `-*Hay ${supera} valores por encima del umbral de escasez*`, '',

          'Valores de la serie:', ''

        ];

        d.serie.forEach((value, hour) => {

          const line = `${String(hour).padStart(2, '0')}: $${money(value)}`;

          lines.push(value >= umbral ? `*${line}*` : line);

        });

        return lines.join('\n');

      }



      async function runScrapping(sendTelegram){

        const statusEl = document.getElementById('scrap-status');

        statusEl.innerText = 'Estado: ejecutando...';

        try{

          // POST only to explicit local endpoint; do not fake results.

          const url = `${API_BASE_URL}/api/run`;

          const resp = await fetch(url, {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({send_telegram: !!sendTelegram})});

          if(!resp.ok) {

            const text = await resp.text().catch(()=>resp.statusText||'error');

            throw new Error(text || 'Respuesta no OK');

          }

          const j = await resp.json();

          statusEl.innerText = 'Última ejecución: ' + new Date().toLocaleString();

          alert('Ejecución iniciada correctamente. Respuesta: ' + (j.status || JSON.stringify(j)));

        }catch(e){

          statusEl.innerText = 'Estado: error';

          alert('No se pudo iniciar el scrapping. Motivo: '+e.message+'\nAsegúrate de ejecutar el backend (python herramientas/precio-bolsa/src/api_runner.py) y de servir esta página desde HTTP (python -m http.server 8000).');

        }

      }



      document.getElementById('run-once').addEventListener('click', ()=>{

        const send = document.getElementById('send-telegram-cb').checked;

        runScrapping(send);

      });



      let scheduleId = null;

      document.getElementById('start-schedule').addEventListener('click', ()=>{

        const mins = parseInt(document.getElementById('interval-mins').value||60,10);

        if(isNaN(mins) || mins<=0) return alert('Intervalo inválido');

        if(scheduleId) clearInterval(scheduleId);

        scheduleId = setInterval(()=>{ runScrapping(document.getElementById('send-telegram-cb').checked); }, mins*60000);

        document.getElementById('scrap-status').innerText = `Estado: programado cada ${mins} min`;

      });

      document.getElementById('stop-schedule').addEventListener('click', ()=>{

        if(scheduleId) { clearInterval(scheduleId); scheduleId = null; document.getElementById('scrap-status').innerText = 'Estado: detenido'; }

      });



      function parseManualInput(text){

        text = (text||'').trim();

        if(!text) throw new Error('Entrada vacía');

        // Try JSON parse first

        try{

          const obj = JSON.parse(text);

          if(obj && Array.isArray(obj.serie)) return obj;

        }catch(e){}

        // If the pasted text is the full TXT with multiple labeled lines, try to extract the "Costo Marginal" line

        const lines = text.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);

        for(const l of lines){

          const hourly = l.match(/^\*?(\d{2}):\s*\$?([\d,]+(?:\.\d+)?)\*?$/);

          if(hourly) {

            const hourlyValues = lines.map(line => line.match(/^\*?(\d{2}):\s*\$?([\d,]+(?:\.\d+)?)\*?$/)).filter(Boolean).sort((a,b)=>Number(a[1])-Number(b[1])).map(match=>Number(match[2].replace(/,/g, '')));

            if(hourlyValues.length === 24) return { serie: hourlyValues };

          }

          // Accept lines like: "Costo Marginal",795000.00, 737544.00, ...

          const lower = l.toLowerCase();

          if(lower.startsWith('"costo marginal"') || lower.startsWith('costo marginal') || lower.startsWith('"costo_marginal"') || lower.startsWith('costo_marginal')){

            // remove leading label and optional quotes

            const parts = l.split(',').map(p=>p.trim());

            // drop first token (label)

            const nums = parts.slice(1).map(s=>s.replace(/[^0-9+\-.,eE]/g,'')).filter(Boolean).map(Number).filter(n=>!Number.isNaN(n));

            if(nums.length>0) return { serie: nums };

          }

        }

        // Otherwise try to extract numbers from the whole text

        const nums = text.split(/[\s,;|]+/).map(s=>s.replace(/[^0-9+\-.,eE]/g,'')).filter(Boolean).map(Number).filter(n=>!Number.isNaN(n));

        if(nums.length===0) throw new Error('No se encontraron números en la entrada');

        return { serie: nums };

      }



      function buildDataFromSerie(obj){

        const serie = normalizeSerie(obj.serie);

        if(!Array.isArray(serie) || serie.length!==24) throw new Error('Se esperan exactamente 24 valores en la serie');

        const sum = serie.reduce((a,b)=>a+b,0);

        const prom = sum/serie.length;

        const max = Math.max(...serie);

        const min = Math.min(...serie);

        const precioEsc = parseFloat(document.getElementById('precio-manual-input').value) || null;

        const umbral = precioEsc? precioEsc*0.95 : null;

        return {

          date: new Date().toISOString().slice(0,10),

          serie: serie,

          promedio: prom,

          maximo: max,

          minimo: min,

          precio_escasez: precioEsc,

          umbral: umbral,

          meta: { source: { metric_id: 'manual_paste' }, editable_precio_escasez: precioEsc }

        };

      }



      document.getElementById('btn-exec-manual').addEventListener('click', ()=>{

        const txt = document.getElementById('manual-text').value;

        const status = document.getElementById('manual-status');

        try{

          const parsed = parseManualInput(txt);

          const data = buildDataFromSerie(parsed);

          manualData = data;

          try{ localStorage.setItem('precio_bolsa_manual_data', JSON.stringify(data)); }catch(e){}

          render(data, 'manual');

          status.innerText = 'Estado: datos cargados localmente';

        }catch(e){

          status.innerText = 'Estado: error';

          alert('Error al procesar entrada manual: '+e.message);

        }

      });



      function manualShareText(){

        const text = document.getElementById('manual-original-text').innerText;

        if(!text || text.trim() === '—') throw new Error('Primero ejecuta los datos para generar el texto.');

        return text;

      }



      document.getElementById('manual-copy-text').addEventListener('click', async ()=>{

        const status = document.getElementById('manual-share-status');

        try{

          const ok = await copyTextToClipboard(manualShareText());

          flash(status, ok ? 'Texto copiado al portapapeles.' : 'No se pudo copiar el texto.', ok ? 'ok' : 'error');

        }catch(e){ flash(status, e.message, 'error'); }

      });



      document.getElementById('manual-share-whatsapp').addEventListener('click', async ()=>{

        const status = document.getElementById('manual-share-status');

        const button = document.getElementById('manual-share-whatsapp');

        button.disabled = true;

        try{

          const text = manualShareText();

          const blob = await priceChartBlob('manualChart');

          await shareToWhatsApp({blob, filename:'precio-bolsa-manual.png', text, status});

        }catch(e){ flash(status, e.message, 'error'); }

        finally{ button.disabled = false; }

      });



      document.getElementById('precio-save-local').addEventListener('click', savePrecioLocal);

      document.getElementById('download-auto-chart').addEventListener('click', ()=>downloadChart('autoChart', 'precio-bolsa-auto.png'));

      document.getElementById('download-manual-chart').addEventListener('click', ()=>downloadChart('manualChart', 'precio-bolsa-manual.png', 'manual-chart-status'));



      document.getElementById('copy-manual-chart').addEventListener('click', async ()=>{

        const status = document.getElementById('manual-chart-status');

        const button = document.getElementById('copy-manual-chart');

        button.disabled = true;

        try{

          const blob = await priceChartBlob('manualChart');

          if(await copyImageToClipboard(blob)){

            flash(status, 'Imagen copiada: pegala con Ctrl+V.');

          }else{

            downloadBlob(blob, 'precio-bolsa-manual.png');

            flash(status, 'Tu navegador no permite copiar imagenes, asi que se descargo el PNG.');

          }

        }catch(e){ flash(status, e.message, 'error'); }

        finally{ button.disabled = false; }

      });



      function makeBrandHtml(title, extraHtml = '') {
        const extra = extraHtml ? extraHtml + ' ' : '';
        return `<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><span>All-in-One</span><span style="opacity:0.5;font-weight:400">—</span>${extra}<span style="font-weight:700">${title}</span></div>`;
      }

      const HEADER_CONFIGS = {
        'todo': {
          title: 'To do list',
          background: 'linear-gradient(135deg, #0b2340 0%, #17375e 100%)',
          boxShadow: '0 4px 14px rgba(11, 35, 64, 0.2)',
          html: makeBrandHtml('To do list')
        },
        'calendario': {
          title: 'Calendario de turnos',
          background: 'linear-gradient(135deg, #0b2340 0%, #17375e 100%)',
          boxShadow: '0 4px 14px rgba(11, 35, 64, 0.2)',
          html: makeBrandHtml('Calendario de turnos')
        },
        'despacho': {
          title: 'Despacho Nal_Ties (MANUAL)',
          background: 'linear-gradient(135deg, #0b2340 0%, #17375e 50%, #224c80 100%)',
          boxShadow: '0 4px 14px rgba(11, 35, 64, 0.25)',
          html: makeBrandHtml('Despacho Nal_Ties (MANUAL)')
        },
        'registro-atk': {
          title: 'Registro operativo · ATK',
          background: 'linear-gradient(135deg, #1e3a8a 0%, #1d4ed8 50%, #2563eb 100%)',
          boxShadow: '0 4px 14px rgba(30, 58, 138, 0.25)',
          html: makeBrandHtml('Registro operativo · ATK')
        },
        'nominacion': {
          title: 'Nominación · ATK',
          background: 'linear-gradient(135deg, #0f3d3e 0%, #0d9488 50%, #14b8a6 100%)',
          boxShadow: '0 4px 14px rgba(15, 61, 62, 0.25)',
          html: makeBrandHtml('Nominación · ATK')
        },
        'registro-geam': {
          title: 'Registro operativo · GEAM',
          background: 'linear-gradient(135deg, #064e3b 0%, #047857 50%, #059669 100%)',
          boxShadow: '0 4px 14px rgba(6, 78, 59, 0.25)',
          html: makeBrandHtml('Registro operativo · GEAM')
        },
        'manual': {
          title: 'Precio de Bolsa (MANUAL)',
          background: 'linear-gradient(135deg, #3b0764 0%, #6b21a8 50%, #7e22ce 100%)',
          boxShadow: '0 4px 14px rgba(59, 7, 100, 0.25)',
          html: makeBrandHtml('Precio de Bolsa (MANUAL)')
        },
        'auto': {
          title: 'Precio de Bolsa (AUTO)',
          background: 'linear-gradient(135deg, #7c2d12 0%, #c2410c 50%, #ea580c 100%)',
          boxShadow: '0 4px 14px rgba(124, 45, 18, 0.25)',
          html: makeBrandHtml('Precio de Bolsa (AUTO)')
        },
        'correo-balance': {
          title: 'Correo cuenta de balance',
          background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 50%, #075985 100%)',
          boxShadow: '0 4px 14px rgba(2, 132, 199, 0.25)',
          html: makeBrandHtml('Correo cuenta de balance')
        },
        'multidespacho': {
          title: 'Multidespacho',
          background: 'linear-gradient(135deg, #075985 0%, #0284c7 50%, #0ea5e9 100%)',
          boxShadow: '0 4px 14px rgba(7, 89, 133, 0.25)',
          html: makeBrandHtml('Multidespacho')
        },
        'multiprecio': {
          title: 'Multiprecio',
          background: 'linear-gradient(135deg, #581c87 0%, #7e22ce 50%, #a855f7 100%)',
          boxShadow: '0 4px 14px rgba(88, 28, 135, 0.25)',
          html: makeBrandHtml('Multiprecio')
        },
        'facturacion-venta': {
          title: 'Facturación venta',
          background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 50%, #2563eb 100%)',
          boxShadow: '0 4px 14px rgba(15, 23, 42, 0.25)',
          html: makeBrandHtml('Facturación venta', '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:#93c5fd"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><path d="m9 15 2 2 4-4"></path></svg>')
        },
        'facturas-compra': {
          title: 'Facturas compra',
          background: 'linear-gradient(135deg, #022c22 0%, #065f46 50%, #059669 100%)',
          boxShadow: '0 4px 14px rgba(2, 44, 34, 0.25)',
          html: makeBrandHtml('Facturas compra', '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:#6ee7b7"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><circle cx="11" cy="15" r="2.5"></circle><path d="m13 17 2 2"></path></svg>')
        },
        'planos-sui': {
          title: 'Planos SUI',
          background: 'linear-gradient(135deg, #062c26 0%, #047857 50%, #10b981 100%)',
          boxShadow: '0 4px 14px rgba(6, 44, 38, 0.25)',
          html: makeBrandHtml('Planos SUI', '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:#6ee7b7"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>')
        },
        'ejecucion-contratos': {
          title: 'Ejecución de contratos · Venta y Compra',
          background: 'linear-gradient(135deg, #0b2340 0%, #064e3b 50%, #047857 100%)',
          boxShadow: '0 4px 14px rgba(6, 78, 59, 0.28)',
          html: makeBrandHtml('Ejecución de contratos', '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:#6ee7b7"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><path d="m9 15 2 2 4-4"></path></svg>')
        },
        'planos-tgi': {
          title: 'Planos TGI',
          background: 'linear-gradient(135deg, #0b2340 0%, #1e3a8a 50%, #0284c7 100%)',
          boxShadow: '0 4px 14px rgba(2, 132, 199, 0.25)',
          html: makeBrandHtml('Planos TGI', '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:#38bdf8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>')
        },
        'planos-segas': {
          title: 'Planos SEGAS',
          background: 'linear-gradient(135deg, #0b2340 0%, #064e3b 50%, #047857 100%)',
          boxShadow: '0 4px 14px rgba(6, 78, 59, 0.28)',
          html: makeBrandHtml('Planos SEGAS', '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:#6ee7b7"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>')
        },
        'planos-promigas': {
          title: 'ARCHIVOS PLANOS',
          background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0c4a6e 100%)',
          boxShadow: '0 4px 14px rgba(15, 23, 42, 0.25)',
          html: makeBrandHtml('ARCHIVOS PLANOS', '<img src="planos-promigas/promigas-logo.svg" alt="Promigas" style="height:22px;width:auto;object-fit:contain;filter:drop-shadow(0 1px 2px rgba(0,0,0,0.2))" />')
        },
        'default': {
          title: '',
          background: 'linear-gradient(135deg, #0b2340 0%, #17375e 100%)',
          boxShadow: '0 4px 14px rgba(11, 35, 64, 0.2)',
          html: '<span>All-in-One</span>'
        }
      };

      function updateHeader(tool){
        const header = document.getElementById('main-header');
        const brand = document.getElementById('main-brand');
        if(!header || !brand) return;
        const cfg = (tool && tool !== 'none' && HEADER_CONFIGS[tool]) || HEADER_CONFIGS['default'];
        header.style.background = cfg.background;
        header.style.boxShadow = cfg.boxShadow;
        brand.innerHTML = cfg.html;
        document.title = (cfg.title && tool && tool !== 'none') ? 'All-in-One — ' + cfg.title : 'All-in-One';
      }

      let navAllExpanded = false;
      function navToggleAll(forceState) {
        const details = document.querySelectorAll('nav details');
        const anyOpen = Array.from(details).some(d => d.open);
        const newState = typeof forceState === 'boolean' ? forceState : !anyOpen;
        navAllExpanded = newState;
        details.forEach(d => {
          d.open = newState;
        });
        updateNavToggleButton(newState);
      }

      function updateNavToggleButton(expanded) {
        const btn = document.getElementById('btn-nav-toggle-all');
        const iconDown = document.getElementById('nav-toggle-icon-down');
        const iconUp = document.getElementById('nav-toggle-icon-up');
        if (!btn) return;
        btn.classList.toggle('expanded', expanded);
        btn.title = expanded ? 'Plegar todo' : 'Expandir todo';
        btn.setAttribute('aria-label', expanded ? 'Plegar todo' : 'Expandir todo');
        if (iconDown && iconUp) {
          iconDown.style.display = expanded ? 'none' : 'block';
          iconUp.style.display = expanded ? 'block' : 'none';
        }
      }

      function toggleMobileMenu(forceState) {
        const nav = document.getElementById('main-nav') || document.querySelector('nav');
        const backdrop = document.getElementById('mobile-nav-backdrop');
        const btn = document.getElementById('btn-mobile-menu');
        const iconBars = btn ? btn.querySelector('.mobile-menu-icon-bars') : null;
        const iconClose = btn ? btn.querySelector('.mobile-menu-icon-close') : null;
        if (!nav) return;
        const willOpen = typeof forceState === 'boolean' ? forceState : !nav.classList.contains('mobile-open');
        nav.classList.toggle('mobile-open', willOpen);
        if (backdrop) backdrop.classList.toggle('active', willOpen);
        if (btn) {
          btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
          btn.classList.toggle('active', willOpen);
        }
        if (iconBars && iconClose) {
          iconBars.style.display = willOpen ? 'none' : 'block';
          iconClose.style.display = willOpen ? 'block' : 'none';
        }
        if (typeof document !== 'undefined' && document.body) {
          document.body.classList.toggle('mobile-nav-locked', willOpen);
        }
      }

      function selectTool(tool){
        if(tool === 'auto') return;
        updateHeader(tool);
        const auto = tool === 'auto';
        const despacho = tool === 'despacho';
        const multidespacho = tool === 'multidespacho';
        const multiprecio = tool === 'multiprecio';
        const correoBalance = tool === 'correo-balance';
        const ejecucionContratos = tool === 'ejecucion-contratos';
        const planosTgi = tool === 'planos-tgi';
        const planosSegas = tool === 'planos-segas';
        const planosPromigas = tool === 'planos-promigas';
        const facturacionVenta = tool === 'facturacion-venta';
        const facturasCompra = tool === 'facturas-compra';
        const planosSui = tool === 'planos-sui';

        const isRegistro = Boolean(tool && tool.startsWith('registro-'));
        const hasTool = Boolean(tool && tool !== 'none');

        const emptyState = document.getElementById('empty-state');
        if(emptyState) emptyState.hidden = hasTool;
        if(!hasTool && typeof inicioPintar === 'function') inicioPintar();   // al arrancar todavía no está cargado

        toggleMobileMenu(false);
        if(typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });

        document.getElementById('todo-tool').hidden = tool !== 'todo';
        document.getElementById('calendario-tool').hidden = tool !== 'calendario';
        document.getElementById('auto-tool').hidden = !auto;
        document.getElementById('manual-tool').hidden = tool !== 'manual';
        document.getElementById('despacho-tool').hidden = !despacho;
        document.getElementById('multidespacho-tool').hidden = !multidespacho;
        const multiprecioTool = document.getElementById('multiprecio-tool');
        if(multiprecioTool) multiprecioTool.hidden = !multiprecio;
        const cbToolEl = document.getElementById('correo-balance-tool');
        if(cbToolEl) cbToolEl.hidden = !correoBalance;
        document.getElementById('ejecucion-contratos-tool').hidden = !ejecucionContratos;
        const tgiTool = document.getElementById('planos-tgi-tool');
        if(tgiTool) tgiTool.hidden = !planosTgi;
        const segasTool = document.getElementById('planos-segas-tool');
        if(segasTool) segasTool.hidden = !planosSegas;
        document.getElementById('planos-promigas-tool').hidden = !planosPromigas;
        document.getElementById('facturacion-venta-tool').hidden = !facturacionVenta;
        document.getElementById('facturas-compra-tool').hidden = !facturasCompra;
        document.getElementById('planos-sui-tool').hidden = !planosSui;
        document.getElementById('nominacion-tool').hidden = tool !== 'nominacion';
        document.getElementById('registro-tool').hidden = !isRegistro;
        document.getElementById('auto-header').hidden = !auto;

        document.getElementById('btn-todo').classList.toggle('active', tool === 'todo');
        document.getElementById('btn-calendario').classList.toggle('active', tool === 'calendario');
        document.getElementById('btn-price-auto').classList.toggle('active', auto);
        document.getElementById('btn-price-manual').classList.toggle('active', tool === 'manual');
        document.getElementById('btn-despacho').classList.toggle('active', despacho);
        document.getElementById('btn-multidespacho').classList.toggle('active', multidespacho);
        const btnMultiprecioNav = document.getElementById('btn-multiprecio');
        if(btnMultiprecioNav) btnMultiprecioNav.classList.toggle('active', multiprecio);
        const btnCbNav = document.getElementById('btn-correo-balance');
        if(btnCbNav) btnCbNav.classList.toggle('active', correoBalance);
        const btnEjec = document.getElementById('btn-ejecucion-contratos');
        if(btnEjec) btnEjec.classList.toggle('active', ejecucionContratos);
        const btnTgi = document.getElementById('btn-planos-tgi');
        if(btnTgi) btnTgi.classList.toggle('active', planosTgi);
        const btnSegas = document.getElementById('btn-planos-segas');
        if(btnSegas) btnSegas.classList.toggle('active', planosSegas);
        document.getElementById('btn-planos-promigas').classList.toggle('active', planosPromigas);
        document.getElementById('btn-facturacion-venta').classList.toggle('active', facturacionVenta);
        document.getElementById('btn-facturas-compra').classList.toggle('active', facturasCompra);
        document.getElementById('btn-planos-sui').classList.toggle('active', planosSui);
        document.getElementById('btn-nominacion').classList.toggle('active', tool === 'nominacion');
        document.getElementById('btn-registro-atk').classList.toggle('active', tool === 'registro-atk');
        document.getElementById('btn-registro-geam').classList.toggle('active', tool === 'registro-geam');

        if(isRegistro) registroMostrar(tool === 'registro-atk' ? 'ATK' : 'GEAM');
        if(tool === 'manual' && manualData) render(manualData, 'manual');
        if(ejecucionContratos || planosSegas) ejecucionContratosIniciar();
        if(planosTgi) tgiActualizarCalculos();
      }

      document.getElementById('btn-todo').addEventListener('click', ()=>selectTool('todo'));

      document.getElementById('btn-calendario').addEventListener('click', ()=>selectTool('calendario'));

      document.getElementById('btn-price-auto').addEventListener('click', ()=>selectTool('auto'));

      document.getElementById('btn-price-manual').addEventListener('click', ()=>selectTool('manual'));

      document.getElementById('btn-despacho').addEventListener('click', ()=>selectTool('despacho'));

      document.getElementById('btn-multidespacho').addEventListener('click', ()=>selectTool('multidespacho'));

      const btnMultiprecioListener = document.getElementById('btn-multiprecio');
      if(btnMultiprecioListener) btnMultiprecioListener.addEventListener('click', ()=>selectTool('multiprecio'));

      const btnCbListener = document.getElementById('btn-correo-balance');
      if(btnCbListener) btnCbListener.addEventListener('click', ()=>selectTool('correo-balance'));

      const btnEjecListener = document.getElementById('btn-ejecucion-contratos');
      if(btnEjecListener) btnEjecListener.addEventListener('click', ()=>selectTool('ejecucion-contratos'));

      const btnTgiListener = document.getElementById('btn-planos-tgi');
      if(btnTgiListener) btnTgiListener.addEventListener('click', ()=>selectTool('planos-tgi'));

      const btnSegasListener = document.getElementById('btn-planos-segas');
      if(btnSegasListener) btnSegasListener.addEventListener('click', ()=>selectTool('planos-segas'));

      document.getElementById('btn-planos-promigas').addEventListener('click', ()=>selectTool('planos-promigas'));
      document.getElementById('btn-facturacion-venta').addEventListener('click', ()=>selectTool('facturacion-venta'));
      document.getElementById('btn-facturas-compra').addEventListener('click', ()=>selectTool('facturas-compra'));
      document.getElementById('btn-planos-sui').addEventListener('click', ()=>selectTool('planos-sui'));

      document.getElementById('btn-nominacion').addEventListener('click', ()=>selectTool('nominacion'));

      document.getElementById('btn-registro-atk').addEventListener('click', ()=>selectTool('registro-atk'));

      document.getElementById('btn-registro-geam').addEventListener('click', ()=>selectTool('registro-geam'));

      document.querySelectorAll('nav a.nav-ext').forEach(link => {
        link.addEventListener('click', () => {
          if (typeof window !== 'undefined' && window.innerWidth <= 800) toggleMobileMenu(false);
        });

      // Sincronizar icono del botón de toggle cuando el usuario abre/cierra detalles manualmente
      document.querySelectorAll('nav details').forEach(d => {
        d.addEventListener('toggle', () => {
          const anyOpen = Array.from(document.querySelectorAll('nav details')).some(el => el.open);
          updateNavToggleButton(anyOpen);
        });
      });
      });



      const despachoPlants = [

        {row:56,label:'Termonorte',lookup:'TERMONORTE',heat:8.09,factor:1.15},

        {row:57,label:'TEBSA',lookup:'TEBSAB CC',heat:7.1898,factor:1.15},

        {row:58,label:'FLORES IV',lookup:'FLORES 4 CC',heat:7.0066,factor:1.15},

        {row:59,label:'FLORES I',lookup:'FLORES I CC',heat:7.267,factor:1.15},

        {row:60,label:'BAQ 3',lookup:'BARRANQUILLA 3',heat:10.5077,factor:1.15},

        {row:61,label:'BAQ 4',lookup:'BARRANQUILLA 4',heat:11.6696,factor:1.15},

        {row:62,label:'Candelaria 1',lookup:'TERMOCANDELARIA CC',heat:6.488,factor:1},

        {row:63,label:'Termocaribe',lookup:'TERMOCARIBE III',heat:8.703,factor:1},

        {row:64,label:'Proeléctrica 1',lookup:'PROELECTRICA 1',heat:8.2719,factor:1.15},

        {row:65,label:'Proeléctrica 2',lookup:'PROELECTRICA 2',heat:8.0707,factor:1.15},

        {row:66,label:'Guajira 11',lookup:'GUAJIRA 1',heat:10.9546,factor:1},

        {row:67,label:'Guajira 21',lookup:'GUAJIRA 2',heat:10.9172,factor:1.15},

        {row:68,label:'Cartagena 1',lookup:'CARTAGENA 1',heat:13.665,factor:1.15},

        {row:69,label:'Cartagena 2',lookup:'CARTAGENA 2',heat:11.8104,factor:1.15},

        {row:70,label:'Cartagena 3',lookup:'CARTAGENA 3',heat:11.522,factor:1.15},

        {row:71,label:'GECELCA3',lookup:'GECELCA 3',heat:10.1434,factor:1},

        {row:72,label:'GECELCA32',lookup:'GECELCA 32',heat:10.2484,factor:1},

        {row:73,label:'TERMOSIERRA',lookup:'TERMOSIERRA CC',heat:6.78527,factor:1.15},

        {row:74,label:'MERIELEECTRIA',lookup:'MERILECTRICA 1',heat:9.0003,factor:1.15},

        {row:75,label:'TESORITO',lookup:'TESORITO',heat:7.5166,factor:1.15},

        {row:76,label:'TERMOCENTRO',lookup:'TERMOCENTRO CC',heat:7.372,factor:1.15},

        {row:77,label:'TERMOVALLE',lookup:'TERMOVALLE CC',heat:6.5573,factor:1.15}

      ];



      const despachoTableOne = [

        {label:'Termonorte',max:2112,rows:[56]},

        {label:'TEBSA',max:18984,rows:[57]},

        {label:'FLORES IV',max:10680,rows:[58]},

        {label:'FLORES I',max:3840,rows:[59]},

        {label:'BAQ 3',max:1440,rows:[60]},

        {label:'BAQ 4',max:1440,rows:[61]},

        {label:'Candelaria 1',max:13320,rows:[62]},

        {label:'Termocaribe',max:1185.6,rows:[63]},

        {label:'Proeléctrica ',max:2160,rows:[64,65]},

        {label:'Guajira 11',max:3624,rows:[66]},

        {label:'Guajira 21',max:3480,rows:[67]},

        {label:'Cartagena 1',max:1248,rows:[68]},

        {label:'Cartagena 2',max:1440,rows:[69]},

        {label:'Cartagena 3',max:1584,rows:[70]},

        {label:'GECELCA 3',max:3936,rows:[71]},

        {label:'GECELCA 32',max:6552,rows:[72]},

        {label:'Termosierra',max:10272,rows:[73]},

        {label:'MERIELEECTRIA',max:3936,rows:[74]},

        {label:'TESORITO',max:4800,rows:[75]},

        {label:'TERMOCENTRO',max:7372,rows:[76]},

        {label:'TERMOVALLE',max:65573,rows:[77]}

      ];



      const despachoTableTwo = [

        {label:'TEBSA CC',capacity:null,fuel:'Gas/Bquilla',max:18984,rows:[57]},

        {label:'BAQ 3,4 CS (TEBSA)',capacity:null,fuel:'Gas/Bquilla',max:2880,rows:[60,61]},

        {label:'CANDELARIA 1, 2',capacity:null,fuel:'Gas/Cgena',max:13320,rows:[62]},

        {label:'FLORES IV CC (PRIME)',capacity:null,fuel:'Gas/Bquilla',max:10680,rows:[58]},

        {label:'FLORES I CC (PRIME)',capacity:null,fuel:'Gas/Bquilla',max:3840,rows:[59]},

        {label:'PROELÉCTRICA',capacity:null,fuel:'Gas/Cgena',max:2160,rows:[64,65]},

        {label:'GUAJIRA 1,2 (GECELCA)',capacity:null,fuel:'Gas - Carb/Mingueo',max:7104,rows:[66,67]},

        {label:'TESORITO (CELSIA)',capacity:null,fuel:'Gas/Sahagún',max:4800,rows:[75]},

        {label:'TERMONORTE',capacity:null,fuel:'Gas - Diésel/Sta Marta',max:2112,rows:[56]},

        {label:'TERMOCARIBE',capacity:null,fuel:'GLP/Gas Sta Rosa',max:1185.6,rows:[63]},

        {label:'CARTAGENA 1,2,3 (ENEL)',capacity:null,fuel:'Combustoleo/Cgena',max:4272,rows:[68,69,70]},

        {label:'GECELCA 3, 32 (GECELCA)',capacity:null,fuel:'Carbón/Pto Ltador',max:10488,rows:[71,72]},

        {label:'TERMOSIERRA (EPM)',capacity:428,fuel:'Gas/Pto Nare',max:10272,rows:[73]},

        {label:'MERIELEECTRIA (CELSIA)',capacity:164,fuel:'Gas/B/meja',max:3936,rows:[74]},

        {label:'TERMOVALLE (PRIME)',capacity:241,fuel:'Gas/Palmira',max:5773.2,rows:[77]},

        {label:'TERMOCENTRO',capacity:300,fuel:'Gas/Cimitarra',max:7200,rows:[76]}

      ];



      function despachoNumber(value){

        const number = Number(String(value).replace(/\s/g,'').replace(',', '.'));

        return Number.isFinite(number) ? number : 0;

      }



      function parseDespachoCsvLine(line){

        const values = [];

        let value = '', quoted = false;

        for(let index=0; index<line.length; index++){

          const char = line[index];

          if(char === '"'){

            if(quoted && line[index + 1] === '"'){ value += '"'; index++; }

            else quoted = !quoted;

          } else if(char === ',' && !quoted){ values.push(value.trim()); value = ''; }

          else value += char;

        }

        values.push(value.trim());

        return values;

      }



      function parseDespachoText(text){

        const records = [];

        String(text || '').split(/\r?\n/).map(line=>line.trim()).filter(Boolean).forEach(line=>{

          const values = parseDespachoCsvLine(line.replace(/^\uFEFF/, ''));

          if(values.length < 25) return;

          records.push({name:values[0],key:values[0].toUpperCase(),hours:values.slice(1,25).map(despachoNumber)});

        });

        if(!records.length) throw new Error('No se encontraron filas con 24 valores horarios.');

        return records;

      }



      function sumHours(hours){ return hours.reduce((sum,value)=>sum + value, 0); }

      function sumPlantHours(plants, byRow){

        return Array.from({length:24},(_,hour)=>plants.reduce((sum, row)=>sum + (byRow.get(row) || {hours:[]}).hours[hour], 0));

      }

      function formatExcelNumber(value, decimals=0){ return Number(value || 0).toLocaleString('es-CO',{minimumFractionDigits:decimals,maximumFractionDigits:decimals}); }

      function formatPercent(value){ return `${(Number(value || 0) * 100).toFixed(1)}%`; }

      function htmlEscape(value){ return String(value ?? '').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char])); }

      function plantByRow(records){

        const lookup = new Map(records.map(record=>[record.key,record]));

        return new Map(despachoPlants.map(plant=>[plant.row, lookup.get(plant.lookup) || {name:plant.lookup,hours:Array(24).fill(0)}]));

      }

      function calculatedPlants(records){

        const byRow = plantByRow(records);

        return new Map(despachoPlants.map(plant=>{

          const source = byRow.get(plant.row);

          const gas = source.hours.map(value=>value > 0 ? ((plant.heat * plant.factor) + 1) * value : 0);

          return [plant.row,{...plant,hours:source.hours,gas,total:sumHours(source.hours),gasTotal:sumHours(gas)}];

        }));

      }



      function renderTableOne(calculated){

        const header=['Térmica','Despacho Térmico Máx\n(MW h-h)','Despacho Térmico Máx\n(MW)','Despacho Diario Total (MWh)','¿Cómo salió el Despacho?','Consumo Gas día (Mbtu)'];

        const body=despachoTableOne.map(item=>{

          const total=item.rows.reduce((sum,row)=>sum + (calculated.get(row)?.total || 0),0);

          const gasTotal=item.rows.reduce((sum,row)=>sum + (calculated.get(row)?.gasTotal || 0),0);

          return [item.label,item.max/24,item.max,total,total/item.max,gasTotal];

        });

        return makeExcelTable(header,body,'first',excelTableTitle(),{tableOne:despachoTableOne,calculated});

      }



      function renderTableTwo(calculated){

        const byRow=calculated;

        const rows=despachoTableTwo.map(item=>{

          const plants=item.rows.map(row=>byRow.get(row));

          const max=item.max;

          const total=plants.reduce((sum,plant)=>sum+plant.total,0);

          const gas=plants.reduce((sum,plant)=>sum+plant.gasTotal,0);

          return [item.label,item.capacity === null ? max/24 : item.capacity,item.fuel,max,total,gas,max ? total/max : 0];

        });

        const coast=rows.slice(0,12), interior=rows.slice(12);

        const zoneRow=(label,group)=>[label,group.reduce((sum,row)=>sum+row[1],0),'',group.reduce((sum,row)=>sum+row[3],0),group.reduce((sum,row)=>sum+row[4],0),group.reduce((sum,row)=>sum+row[5],0),''];

        const body=[zoneRow('ZONA COSTA',coast),...coast,zoneRow('ZONA INTERIOR',interior),...interior];

        const table=makeExcelTable(['Planta','Capacidad (MW)','Combustible Ppal/ Ubicación','Despacho Térmico Máx\n(MWh)','Despacho Diario Total (MWh)','Consumo Equiv. Gas día (MBTUD)','¿Cómo salió el Despacho?'],body,'second',excelTableTitle());

        return table + makeFuelLegend();

      }



      function renderTableThree(calculated){

        const headers=['Térmica',...Array.from({length:24},(_,index)=>String(index+1)), 'Despacho Diario Total (MWh)','Heat Rate (MBTU/MWh)','Factor HHV',...Array.from({length:24},(_,index)=>`h${index+1}`),'Consumo día (MBTU)'];

        const body=despachoPlants.map(plant=>{ const item=calculated.get(plant.row); return [item.label,...item.hours,item.total,item.heat,item.factor,...item.gas,item.gasTotal]; });

        const totalHours=Array.from({length:24},(_,hour)=>despachoPlants.reduce((sum,plant)=>sum+calculated.get(plant.row).hours[hour],0));

        const totalGas=Array.from({length:24},(_,hour)=>despachoPlants.reduce((sum,plant)=>sum+calculated.get(plant.row).gas[hour],0));

        body.push(['TOTAL',...totalHours,sumHours(totalHours),'','',...totalGas,sumHours(totalGas)]);

        return makeExcelTable(headers,body,'third');

      }



      function renderRealData(records){

        const sorted=[...records].sort((a,b)=>a.name.localeCompare(b.name,'es',{sensitivity:'base'}));

        const headers=['Planta',...Array.from({length:24},(_,index)=>String(index+1)),'Suma diaria'];

        return makeExcelTable(headers,sorted.map(record=>[record.name,...record.hours,sumHours(record.hours)]),'real');

      }



      function excelTableTitle(){

        const tomorrow=new Date();

        tomorrow.setDate(tomorrow.getDate()+1);

        const parts=new Intl.DateTimeFormat('es-CO',{day:'2-digit',month:'short',year:'2-digit'}).formatToParts(tomorrow);

        const day=parts.find(part=>part.type === 'day').value;

        const month=parts.find(part=>part.type === 'month').value.replace('.', '');

        const year=parts.find(part=>part.type === 'year').value;

        const date=`${day} ${month}, ${year}`;

        return `Despacho Diario y Consumo de Gas Equivalente: ${date}`;

      }



      function statusClass(value){

        return Number(value) > 0.7 ? 'excel-status-blue' : Number(value) > 0.5 ? 'excel-status-black' : 'excel-status-red';

      }



      function technicalTerms(values){

        return values.map(value=>Number(value || 0).toLocaleString('es-CO',{minimumFractionDigits:2,maximumFractionDigits:2})).join(' + ');

      }



      function fuelClass(value){

        const fuel=String(value || '').toLowerCase();

        if(fuel.startsWith('glp')) return 'fuel-glp';

        if(fuel.startsWith('combustoleo')) return 'fuel-combustoleo';

        if(fuel.startsWith('carbón')) return 'fuel-carbon';

        if(fuel.includes('diésel')) return 'fuel-diesel';

        return fuel.startsWith('gas') ? 'fuel-gas' : '';

      }



      function makeFuelLegend(){

        return `<div class="excel-table-wrap"><table class="excel-table second excel-legend"><colgroup><col style="width:163px"><col style="width:164px"><col style="width:107px"><col style="width:103px"><col style="width:105px"><col style="width:84px"><col style="width:82px"></colgroup><tbody><tr><td class="legend-label" colspan="2">Informacion tomada de XM y calculos internos GEAM</td><td class="legend-gas">Gas</td><td class="legend-diesel">Diésel</td><td class="legend-glp">GLP</td><td class="legend-combustoleo">Combustoleo</td><td class="legend-carbon">Carbón</td></tr></tbody></table></div>`;

      }



      function excelFormula(type,rowIndex,columnIndex,row,context=null){

        if(type === 'first'){

          if(columnIndex === 1) return 'Despacho Térmico Máx (MW) / 24';

          if(columnIndex === 3 && context?.tableOne){

            const item=context.tableOne[rowIndex];

            const values=item.rows.flatMap(sourceRow=>context.calculated.get(sourceRow)?.hours || []);

            return `Suma del despacho horario (MWh): ${technicalTerms(values)}`;

          }

          if(columnIndex === 4) return 'Despacho Diario Total / Despacho Térmico Máx';

          if(columnIndex === 5 && context?.tableOne){

            const item=context.tableOne[rowIndex];

            const values=item.rows.flatMap(sourceRow=>context.calculated.get(sourceRow)?.gas || []);

            return `Suma del consumo de gas horario (MBTU): ${technicalTerms(values)}`;

          }

        }

        if(type === 'second'){

          if(row[0] === 'ZONA COSTA' || row[0] === 'ZONA INTERIOR') return columnIndex === 1 ? 'Suma de capacidades de las plantas de la zona' : columnIndex === 3 ? 'Suma de despachos térmicos máximos de la zona' : columnIndex === 4 ? 'Suma del despacho diario total de la zona' : columnIndex === 5 ? 'Suma del consumo equivalente de gas de la zona' : '';

          if(columnIndex === 1) return 'Despacho Térmico Máx (MWh) / 24';

          if(columnIndex === 4) return 'Suma del despacho horario de las plantas asociadas';

          if(columnIndex === 5) return 'Suma del consumo de gas de las plantas asociadas';

          if(columnIndex === 6) return 'Despacho Diario Total / Despacho Térmico Máx';

        }

        if(type === 'third'){

          if(row[0] === 'TOTAL'){

            if(columnIndex >= 1 && columnIndex <= 24) return 'Suma del despacho horario de todas las plantas';

            if(columnIndex === 25) return 'Suma de los despachos diarios de todas las plantas';

            if(columnIndex >= 28 && columnIndex <= 51) return 'Suma del consumo de gas horario de todas las plantas';

            if(columnIndex === 52) return 'Suma del consumo de gas diario de todas las plantas';

          }

          if(columnIndex >= 1 && columnIndex <= 24) return 'Valor horario de la planta tomado del TXT';

          if(columnIndex === 25) return 'Suma del despacho horario de la planta (horas 1 a 24)';

          if(columnIndex >= 28 && columnIndex <= 51) return 'Si el despacho horario es mayor que 0: ((Heat Rate × Factor HHV) + 1) × Despacho horario';

          if(columnIndex === 52) return 'Suma del consumo de gas horario (horas 1 a 24)';

        }

        return '';

      }



      function makeExcelTable(headers,body,type,title='',context=null){

        const baseWidths=[23.33,23.44,15.22,14.78,15,12,11.78,9.78,8,13.89,9.78,11.78,10.22,9.78,13.55,9.78,...Array(10).fill(13)];

        const widths=type === 'first' ? baseWidths.slice(0,6) : type === 'second' ? baseWidths.slice(0,7) : type === 'third' ? [baseWidths[0],...baseWidths.slice(1,25),11.44,13.44,13,...Array(24).fill(13),13] : [baseWidths[0],...Array(24).fill(13),13];

        const colgroup=`<colgroup>${headers.map((_,index)=>`<col style="width:${Math.round((widths[index] || 13) * 7)}px">`).join('')}</colgroup>`;

        const titleRow=title ? `<tr><th class="excel-title" colspan="${headers.length}">${htmlEscape(title)}</th></tr>` : '';

        const header=`<thead>${titleRow}<tr>${headers.map((header,index)=>`<th class="${type === 'third' ? 'excel-blue-header' : 'excel-header'}">${htmlEscape(header)}</th>`).join('')}</tr></thead>`;

        const rows=body.map((row,rowIndex)=>{ const sectionRow=typeof row[0] === 'string' && row[0].startsWith('ZONA '); const tesoritoRow=type === 'second' && String(row[0]).toUpperCase().startsWith('TESORITO'); const totalRow=type === 'third' && row[0] === 'TOTAL'; return `<tr class="${sectionRow ? 'excel-section-row' : ''} ${tesoritoRow ? 'tesorito-row' : ''} ${totalRow ? 'processing-total' : ''}">${row.map((value,index)=>{ const section=typeof value === 'string' && value.startsWith('ZONA '); const percent=((type === 'first' && index === 4) || (type === 'second' && index === 6)) && typeof value === 'number'; const text=percent ? formatPercent(value) : (typeof value === 'number' ? formatExcelNumber(value,index === 1 && type === 'third' ? 4 : 0) : value); const status=percent ? statusClass(value) : ''; const fuel=type === 'second' && index === 2 ? fuelClass(value) : ''; const formula=excelFormula(type,rowIndex,index,row,context); const formulaClass=formula ? 'excel-formula-cell' : ''; return `<td class="${section ? 'excel-section' : ''} ${index === 0 ? 'excel-label' : ''} ${percent ? 'excel-percent' : ''} ${status} ${fuel} ${formulaClass}"${formula ? ` title="${htmlEscape(formula)}"` : ''}>${htmlEscape(text)}</td>`; }).join('')}</tr>`; }).join('');

        return `<div class="excel-table-wrap"><table class="excel-table ${type}">${colgroup}${header}<tbody>${rows}</tbody></table></div>`;

      }



      function processDespacho(){

        const status=document.getElementById('despacho-status');

        try{

          const records=parseDespachoText(document.getElementById('despacho-text').value);

          const calculated=calculatedPlants(records);

          document.getElementById('despacho-table-one').innerHTML=renderTableOne(calculated);

          document.getElementById('despacho-table-two').innerHTML=renderTableTwo(calculated);

          document.getElementById('despacho-table-three').innerHTML=renderTableThree(calculated);

          document.getElementById('despacho-real-data').innerHTML=renderRealData(records);

          document.getElementById('despacho-results').hidden=false;

          document.getElementById('despacho-date').innerText=`Despacho Diario y Consumo de Gas Equivalente — ${new Date().toLocaleDateString('es-CO')}`;

          document.getElementById('despacho-download-one').disabled=false;

          document.getElementById('despacho-download-two').disabled=false;

          document.getElementById('despacho-share-one').disabled=false;

          document.getElementById('despacho-share-two').disabled=false;

          status.innerText=`Estado: procesado (${records.length} plantas del TXT)`;

        }catch(error){

          status.innerText=`Estado: error — ${error.message}`;

        }

      }

      document.getElementById('despacho-process').addEventListener('click', processDespacho);



      // Acepta un id o un elemento: lo reutilizan Despacho (descargar/compartir) y Multidespacho (ZIP).

      async function renderDespachoCanvas(container){

        if(typeof html2canvas !== 'function') throw new Error('No se pudo cargar el capturador de imagenes.');

        const target=typeof container === 'string' ? document.getElementById(container) : container;

        if(!target) throw new Error('No se encontro la tabla para exportar.');

        const tables=[...target.querySelectorAll('.excel-table')];

        if(!tables.length) throw new Error('Primero procesa el TXT.');

        const contentWidth=Math.max(...tables.map(table=>table.getBoundingClientRect().width));

        const wrappers=[...target.querySelectorAll('.excel-table-wrap')];

        const previousWidth=target.style.width;

        const previousMinWidth=target.style.minWidth;

        const previousOverflow=wrappers.map(wrapper=>wrapper.style.overflow);

        target.style.width=`${Math.ceil(contentWidth)}px`;

        target.style.minWidth='0';

        wrappers.forEach(wrapper=>wrapper.style.overflow='visible');

        try{

          return await html2canvas(target,{backgroundColor:'#ffffff',scale:1.25,useCORS:true,width:Math.ceil(contentWidth),windowWidth:Math.ceil(contentWidth)});

        }finally{

          wrappers.forEach((wrapper,index)=>wrapper.style.overflow=previousOverflow[index]);

          target.style.width=previousWidth;

          target.style.minWidth=previousMinWidth;

        }

      }



      async function downloadDespachoImage(containerId, filename){

        const status=document.getElementById('despacho-share-status');

        try{

          const canvas=await renderDespachoCanvas(containerId);

          downloadBlob(await canvasToBlob(canvas), filename);

          flash(status, 'Imagen descargada: ' + filename);

        }catch(error){ flash(status, error.message, 'error'); }

      }

      document.getElementById('despacho-download-one').addEventListener('click',()=>downloadDespachoImage('despacho-table-one','despacho-nal-ties-tabla-1.png'));

      document.getElementById('despacho-download-two').addEventListener('click',()=>downloadDespachoImage('despacho-table-two','despacho-nal-ties-tabla-2-con-leyenda.png'));



      async function shareDespachoTable(containerId, filename, caption, buttonId){

        const status=document.getElementById('despacho-share-status');

        const button=document.getElementById(buttonId);

        button.disabled=true;

        flash(status, 'Preparando imagen...', 'muted'); // el boton solo tiene iconos: el aviso va abajo

        try{

          const canvas=await renderDespachoCanvas(containerId);

          const blob=await canvasToBlob(canvas);

          const fecha=new Date().toLocaleDateString('es-CO');

          await shareToWhatsApp({blob, filename, text:`${caption} — ${fecha}`, status});

        }catch(error){ flash(status, error.message, 'error'); }

        finally{ button.disabled=false; }

      }

      document.getElementById('despacho-share-one').addEventListener('click',()=>shareDespachoTable('despacho-table-one','despacho-nal-ties-tabla-1.png','Despacho Nal_Ties — Tabla 1','despacho-share-one'));

      document.getElementById('despacho-share-two').addEventListener('click',()=>shareDespachoTable('despacho-table-two','despacho-nal-ties-tabla-2-con-leyenda.png','Despacho Nal_Ties — Tabla 2','despacho-share-two'));



      let multidespachoData = [];



      function multidespachoDateFromName(filename, year){

        const match=filename.match(/(?:^|[\\/])d[A-Z]{3}(\d{2})(\d{2})(?:_|\.)/i);

        if(!match) return null;

        const month=Number(match[1]) - 1;

        const day=Number(match[2]);

        if(month < 0 || month > 11 || day < 1 || day > 31) return null;

        const parsed=new Date(Number(year),month,day);

        return parsed.getFullYear() === Number(year) && parsed.getMonth() === month && parsed.getDate() === day

          ? `${year}-${String(month + 1).padStart(2,'0')}-${String(day).padStart(2,'0')}` : null;

      }



      
      
      /* ==========================================================================
         EJECUCIÓN DE CONTRATOS (VENTA Y COMPRA)
         Generación oficial de archivos planos CSV para SEGAS (BMC)
         ========================================================================== */

      const DEFAULT_CONTRATOS_CONFIG = {
  "version": "1.2",
  "descripcion": "Configuración de Contratos de Venta y Compra para Reporte de Ejecución (SEGAS / BMC)",
  "reglas": {
    "distribucion_cantidad": {
      "MAUREL": 0.61,
      "MKMS": 0.39
    },
    "distribucion_uf_gc_surti": {
      "CARTAGENA CONEXION": {
        "nit": "890400869",
        "nombre": "SURTIDORA DE GAS DEL CARIBE S.A. (SURTIGAS)",
        "porcentaje": 0.5,
        "cod_punto_salida": 992
      },
      "LA MAMI CONEXION": {
        "nit": "890101691",
        "nombre": "GASES DEL CARIBE S.A.",
        "porcentaje": 0.5,
        "cod_punto_salida": 993
      }
    },
    "distribucion_uf_epm": {
      "LA MAMI CONEXION": {
        "nit": "890904996",
        "nombre": "EMPRESAS PÚBLICAS DE MEDELLÍN (EPM)",
        "porcentaje": 1.0,
        "cod_punto_salida": 993
      }
    },
    "valores_uf_defecto": {
      "cod_demanda": 2,
      "desc_demanda": "No Regulado",
      "cod_sector_consumo": 2,
      "desc_sector_consumo": "Industrial",
      "cod_mercado_relevante": 0
    }
  },
  "contratos_venta": [
    {
      "id_interno": "V1",
      "operacion": 140007,
      "id": 189568,
      "punto_entrega": "JOBO",
      "cod_punto_entrega": 45,
      "cantidad_contrato": 5000,
      "precio": 12.30,
      "cliente_asociado": "EPM",
      "regla_calculo": "EPM",
      "activo": true
    },
    {
      "id_interno": "V2",
      "operacion": 140012,
      "id": 189574,
      "punto_entrega": "JOBO",
      "cod_punto_entrega": 45,
      "cantidad_contrato": 4000,
      "precio": 8.37,
      "cliente_asociado": "GASCARIBE/SURTIGAS",
      "regla_calculo": "GC_SURTI_50",
      "activo": true
    },
    {
      "id_interno": "V3",
      "operacion": 140015,
      "id": 189577,
      "punto_entrega": "JOBO",
      "cod_punto_entrega": 45,
      "cantidad_contrato": 4000,
      "precio": 8.37,
      "cliente_asociado": "GASCARIBE/SURTIGAS",
      "regla_calculo": "GC_SURTI_50",
      "activo": true
    }
  ],
  "contratos_compra": [
    {
      "id_interno": "C1",
      "id": 173076,
      "empresa": "MAUREL",
      "operacion": 103123,
      "punto_entrega": "sinu-9",
      "cod_punto_entrega": 495,
      "cantidad_capacidad": 4000,
      "cantidad_defecto": 4000,
      "precio": 6.13,
      "grupo": "GC_SURTI",
      "tipo_demanda": 2,
      "sector_consumo": 2,
      "cod_mercado_rel": 0,
      "ufs": [
        {
          "punto_salida": "LA MAMI CONEXION",
          "cod_punto_salida": 993,
          "nit": "890101691",
          "nombre": "GASES DEL CARIBE",
          "cantidad": 3900
        },
        {
          "punto_salida": "CARTAGENA CONEXION",
          "cod_punto_salida": 992,
          "nit": "890400869",
          "nombre": "SURTIGAS",
          "cantidad": 100
        }
      ]
    },
    {
      "id_interno": "C2",
      "id": 173077,
      "empresa": "MKMS",
      "operacion": 103123,
      "punto_entrega": "sinu-9",
      "cod_punto_entrega": 495,
      "cantidad_capacidad": 1100,
      "cantidad_defecto": 1100,
      "precio": 6.13,
      "grupo": "GC_SURTI",
      "tipo_demanda": 2,
      "sector_consumo": 2,
      "cod_mercado_rel": 0,
      "ufs": [
        {
          "punto_salida": "LA MAMI CONEXION",
          "cod_punto_salida": 993,
          "nit": "890101691",
          "nombre": "GASES DEL CARIBE",
          "cantidad": 1100
        }
      ]
    },
    {
      "id_interno": "C3",
      "id": 173079,
      "empresa": "MAUREL",
      "operacion": 103340,
      "punto_entrega": "sinu-9",
      "cod_punto_entrega": 495,
      "cantidad_capacidad": 600,
      "cantidad_defecto": 600,
      "precio": 6.13,
      "grupo": "GC_SURTI",
      "tipo_demanda": 2,
      "sector_consumo": 2,
      "cod_mercado_rel": 0,
      "ufs": [
        {
          "punto_salida": "CARTAGENA CONEXION",
          "cod_punto_salida": 992,
          "nit": "890400869",
          "nombre": "SURTIGAS",
          "cantidad": 600
        }
      ]
    },
    {
      "id_interno": "C4",
      "id": 173080,
      "empresa": "MKMS",
      "operacion": 103340,
      "punto_entrega": "sinu-9",
      "cod_punto_entrega": 495,
      "cantidad_capacidad": 2800,
      "cantidad_defecto": 2800,
      "precio": 6.13,
      "grupo": "GC_SURTI",
      "tipo_demanda": 2,
      "sector_consumo": 2,
      "cod_mercado_rel": 0,
      "ufs": [
        {
          "punto_salida": "CARTAGENA CONEXION",
          "cod_punto_salida": 992,
          "nit": "890400869",
          "nombre": "SURTIGAS",
          "cantidad": 2800
        }
      ]
    },
    {
      "id_interno": "C5",
      "id": 173082,
      "empresa": "MAUREL",
      "operacion": 103340,
      "punto_entrega": "sinu-9",
      "cod_punto_entrega": 495,
      "cantidad_capacidad": 1500,
      "cantidad_defecto": 1500,
      "precio": 6.13,
      "grupo": "GC_SURTI",
      "tipo_demanda": 2,
      "sector_consumo": 2,
      "cod_mercado_rel": 0,
      "ufs": [
        {
          "punto_salida": "CARTAGENA CONEXION",
          "cod_punto_salida": 992,
          "nit": "890400869",
          "nombre": "SURTIGAS",
          "cantidad": 1500
        }
      ]
    },
    {
      "id_interno": "C6",
      "id": 173066,
      "empresa": "MAUREL",
      "operacion": 103120,
      "punto_entrega": "sinu-9",
      "cod_punto_entrega": 495,
      "cantidad_capacidad": 2000,
      "cantidad_defecto": 2000,
      "precio": 9.27,
      "grupo": "EPM",
      "tipo_demanda": 2,
      "sector_consumo": 2,
      "cod_mercado_rel": 0,
      "ufs": [
        {
          "punto_salida": "LA MAMI CONEXION",
          "cod_punto_salida": 993,
          "nit": "890904996",
          "nombre": "EPM",
          "cantidad": 2000
        }
      ]
    },
    {
      "id_interno": "C7",
      "id": 173067,
      "empresa": "MKMS",
      "operacion": 103120,
      "punto_entrega": "sinu-9",
      "cod_punto_entrega": 495,
      "cantidad_capacidad": 550,
      "cantidad_defecto": 550,
      "precio": 9.27,
      "grupo": "EPM",
      "tipo_demanda": 2,
      "sector_consumo": 2,
      "cod_mercado_rel": 0,
      "ufs": [
        {
          "punto_salida": "LA MAMI CONEXION",
          "cod_punto_salida": 993,
          "nit": "890904996",
          "nombre": "EPM",
          "cantidad": 550
        }
      ]
    },
    {
      "id_interno": "C8",
      "id": 173070,
      "empresa": "MKMS",
      "operacion": 103230,
      "punto_entrega": "sinu-9",
      "cod_punto_entrega": 495,
      "cantidad_capacidad": 1400,
      "cantidad_defecto": 1400,
      "precio": 9.27,
      "grupo": "EPM",
      "tipo_demanda": 2,
      "sector_consumo": 2,
      "cod_mercado_rel": 0,
      "ufs": [
        {
          "punto_salida": "LA MAMI CONEXION",
          "cod_punto_salida": 993,
          "nit": "890904996",
          "nombre": "EPM",
          "cantidad": 1400
        }
      ]
    },
    {
      "id_interno": "C9",
      "id": 173072,
      "empresa": "MAUREL",
      "operacion": 103230,
      "punto_entrega": "sinu-9",
      "cod_punto_entrega": 495,
      "cantidad_capacidad": 750,
      "cantidad_defecto": 750,
      "precio": 9.27,
      "grupo": "EPM",
      "tipo_demanda": 2,
      "sector_consumo": 2,
      "cod_mercado_rel": 0,
      "ufs": [
        {
          "punto_salida": "LA MAMI CONEXION",
          "cod_punto_salida": 993,
          "nit": "890904996",
          "nombre": "EPM",
          "cantidad": 750
        }
      ]
    },
    {
      "id_interno": "C10",
      "id": 173069,
      "empresa": "MAUREL",
      "operacion": 103230,
      "punto_entrega": "sinu-9",
      "cod_punto_entrega": 495,
      "cantidad_capacidad": 300,
      "cantidad_defecto": 300,
      "precio": 9.27,
      "grupo": "EPM",
      "tipo_demanda": 2,
      "sector_consumo": 2,
      "cod_mercado_rel": 0,
      "ufs": [
        {
          "punto_salida": "LA MAMI CONEXION",
          "cod_punto_salida": 993,
          "nit": "890904996",
          "nombre": "EPM",
          "cantidad": 300
        }
      ]
    }
  ]
};

      let ejecucionConfig = null;
      let ejecucionState = {
        fecha: '',
        l2: 10000,
        l11: 5000,
        activeTab: 'base',
        ventaCSV: '',
        compraBaseCSV: '',
        compraUfCSV: '',
        pendientes: {venta: [], base: [], uf: []},
        fechaFormatoNom: '',
        fechaFormatoSlash: ''
      };

      // Contratos de venta de diciembre 2026: nuevo Id Registro, operacion y precio (el punto sigue en
      // JOBO). Una configuracion guardada en el navegador antes de la version 1.2 se actualiza una sola
      // vez (por el Id viejo o por el nuevo); lo demas queda como estaba y despues se puede editar.
      // La "version 1.1" la dejo un cambio que se revirtio (punto SINU-9): esa venta vuelve a la de fabrica.
      const EJEC_VENTA_2027 = [
        {ids: [168440, 189568], id: 189568, operacion: 140007, precio: 12.30},
        {ids: [172100, 189574], id: 189574, operacion: 140012, precio: 8.37},
        {ids: [172101, 189577], id: 189577, operacion: 140015, precio: 8.37}
      ];
      function ejecucionActualizarVenta(config){
        if(!config || !Array.isArray(config.contratos_venta) || config.version === DEFAULT_CONTRATOS_CONFIG.version) return false;
        if(config.version === '1.1'){
          config.contratos_venta = JSON.parse(JSON.stringify(DEFAULT_CONTRATOS_CONFIG.contratos_venta));
        }else{
          config.contratos_venta.forEach(cv => {
            const nuevo = EJEC_VENTA_2027.find(n => n.ids.includes(Number(cv.id)));
            if(nuevo) Object.assign(cv, {id: nuevo.id, operacion: nuevo.operacion, precio: nuevo.precio});
          });
        }
        config.version = DEFAULT_CONTRATOS_CONFIG.version;
        return true;
      }

      function ejecucionContratosCargarConfig(){
        try {
          const saved = localStorage.getItem('geam_contratos_config');
          if(saved) {
            ejecucionConfig = JSON.parse(saved);
            if(ejecucionActualizarVenta(ejecucionConfig)){
              localStorage.setItem('geam_contratos_config', JSON.stringify(ejecucionConfig));
            }
            // Si el localStorage guardado contiene contratos de OTROS, borrarlos completamente
            if(ejecucionConfig && Array.isArray(ejecucionConfig.contratos_venta)){
              const prevLen = ejecucionConfig.contratos_venta.length;
              ejecucionConfig.contratos_venta = ejecucionConfig.contratos_venta.filter(
                cv => cv.cliente_asociado !== 'OTROS' && cv.cliente_asociado !== 'OTRO'
              );
              ejecucionConfig.contratos_venta.forEach((cv, idx) => {
                cv.id_interno = `V${idx + 1}`;
              });
              if(ejecucionConfig.contratos_venta.length !== prevLen){
                localStorage.setItem('geam_contratos_config', JSON.stringify(ejecucionConfig));
              }
            }
          } else {
            ejecucionConfig = JSON.parse(JSON.stringify(DEFAULT_CONTRATOS_CONFIG));
          }
        } catch(e) {
          console.error('Error cargando config de contratos:', e);
          ejecucionConfig = JSON.parse(JSON.stringify(DEFAULT_CONTRATOS_CONFIG));
        }
      }

      function getAyerFechaString(){
        const ayer = new Date(Date.now() - 864e5);
        const y = ayer.getFullYear();
        const m = String(ayer.getMonth() + 1).padStart(2, '0');
        const d = String(ayer.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
      }

      // El gas no se parte: SEGAS solo recibe cantidades enteras. Cuando el porcentaje no da un numero entero
      // sobra 1 MBTUD y la herramienta pregunta a quien se le pone. La respuesta vale para esa fecha y esa cantidad.
      const ejecucionExcedentes = {};
      function ejecucionRepartir(clave, titulo, total, porcentajes){
        const partes = Object.keys(porcentajes).map(nombre => {
          const exacta = Math.round(total * porcentajes[nombre] * 100) / 100;
          return {nombre, exacta, base: Math.floor(exacta)};
        });
        const entero = Number.isInteger(total);
        const sobrante = entero ? total - partes.reduce((s, p) => s + p.base, 0) : 0;
        const llave = `${clave}|${ejecucionState.fecha}|${total}`;
        const elegido = ejecucionExcedentes[llave] || '';
        const pendiente = !entero || (sobrante > 0 && !elegido);
        const con = quien => Object.fromEntries(partes.map(p => [p.nombre, p.base + (p.nombre === quien ? sobrante : 0)]));
        // Mientras falte la respuesta quedan las cantidades con decimales: solo se muestran, no salen en los planos.
        const cantidades = pendiente ? Object.fromEntries(partes.map(p => [p.nombre, p.exacta])) : con(elegido);
        return {titulo, total, partes, entero, sobrante, llave, elegido, pendiente, con, cantidades};
      }

      function ejecucionPonerExcedente(llave, nombre){
        ejecucionExcedentes[llave] = nombre;
        ejecucionRecalcular();
      }

      function ejecucionRenderExcedentes(repartos){
        const texto = cantidades => Object.keys(cantidades).map(n => `${n} ${cantidades[n].toLocaleString()}`).join(' · ');
        const html = repartos.filter(r => !r.entero || r.sobrante > 0).map(r => {
          if(!r.entero){
            return `<div class="ejec-excedente-item"><strong>${r.titulo}: la cantidad (${r.total.toLocaleString()}) debe ser un número entero.</strong>
              <span>El gas no se puede partir. Corrígela para generar los planos.</span></div>`;
          }
          const exactas = Object.fromEntries(r.partes.map(p => [p.nombre, p.exacta]));
          return `<div class="ejec-excedente-item${r.elegido ? ' listo' : ''}">
              <strong>${r.elegido ? `${r.titulo}: el excedente queda en ${r.elegido}` : `${r.titulo}: ¿a quién se le pone el excedente de ${r.sobrante} MBTUD?`}</strong>
              <span>${r.total.toLocaleString()} no se reparte en números enteros: ${texto(exactas)}</span>
              <div class="ejec-excedente-opciones">${r.partes.map(p => `
                <button type="button" class="${r.elegido === p.nombre ? 'activo' : ''}" aria-pressed="${r.elegido === p.nombre}" onclick="ejecucionPonerExcedente('${r.llave}','${p.nombre}')">
                  <b>A ${p.nombre}</b><small>${texto(r.con(p.nombre))}</small>
                </button>`).join('')}
              </div></div>`;
        }).join('');
        ['', 'segas-'].forEach(pfx => {
          const caja = document.getElementById(pfx + 'ejec-excedente');
          if(!caja) return;
          caja.innerHTML = html;
          caja.hidden = !html;
        });
      }

      // Si falta repartir algun excedente, el plano no sale: avisa y lleva a la pregunta.
      function ejecucionFaltaExcedente(...planos){
        const falta = planos.flatMap(p => ejecucionState.pendientes[p]);
        if(!falta.length) return false;
        ['', 'segas-'].forEach(pfx => {
          const card = document.getElementById(pfx + 'ejec-card-parametros');
          if(!card || card.offsetParent === null) return;
          card.classList.remove('collapsed');
          document.getElementById(pfx + 'ejec-excedente').scrollIntoView({block: 'center'});
        });
        alert(falta[0].entero
          ? `Antes de generar el plano, escoge a quién se le pone el excedente de ${falta[0].titulo}.`
          : `La cantidad de ${falta[0].titulo} debe ser un número entero. Corrígela para generar el plano.`);
        return true;
      }

      function formatMbtu(val){
        const rounded = Math.round(val * 100) / 100;
        return Number.isInteger(rounded) ? rounded.toString() : rounded.toFixed(2);
      }

      function formatValorFacturado(val){
        const rounded = Math.round(val * 100) / 100;
        return Number.isInteger(rounded) ? rounded.toString() : rounded.toFixed(2);
      }

      function segasSwitchTab(tabName){
        ['ejecucion', 'cantidades', 'registro'].forEach(t => {
          const btn = document.getElementById(`tab-btn-segas-${t}`);
          const pane = document.getElementById(`pane-segas-${t}`);
          if(btn) btn.classList.toggle('active', t === tabName);
          if(pane) pane.hidden = (t !== tabName);
        });
        if(tabName === 'ejecucion'){
          ejecucionRecalcular();
        } else if(tabName === 'registro'){
          if(segasRegEmpresa){
            segasRegActualizar();
          }
        }
      }

      function segasEjecucionSwitchTab(tabName){
        const btnBase = document.getElementById('segas-tab-btn-compra-base');
        const btnUf = document.getElementById('segas-tab-btn-compra-uf');
        const paneBase = document.getElementById('segas-pane-compra-base');
        const paneUf = document.getElementById('segas-pane-compra-uf');
        if(btnBase) btnBase.classList.toggle('active', tabName === 'base');
        if(btnUf) btnUf.classList.toggle('active', tabName === 'uf');
        if(paneBase) paneBase.hidden = (tabName !== 'base');
        if(paneUf) paneUf.hidden = (tabName !== 'uf');
      }

      function ejecucionContratosIniciar(){
        if(!ejecucionConfig) {
          ejecucionContratosCargarConfig();
        }

        const ayer = getAyerFechaString();
        ['', 'segas-'].forEach(p => {
          const inputFecha = document.getElementById(p + 'ejec-fecha');
          if(inputFecha && !inputFecha.value){
            inputFecha.value = ayer;
          }

          [p + 'ejec-fecha', p + 'ejec-l2', p + 'ejec-l11'].forEach(id => {
            const el = document.getElementById(id);
            if(el && !el.dataset.bound){
              el.dataset.bound = 'true';
              const handler = (e) => {
                const siblingId = (p === '') ? 'segas-' + id : id.replace(/^segas-/, '');
                const sib = document.getElementById(siblingId);
                if(sib) sib.value = e.target.value;
                ejecucionRecalcular();
              };
              el.addEventListener('input', handler);
              el.addEventListener('change', handler);
            }
          });

          const btnZip = document.getElementById(p + 'btn-ejec-zip-all');
          if(btnZip && !btnZip.dataset.bound){
            btnZip.dataset.bound = 'true';
            btnZip.addEventListener('click', ejecucionDescargarZip);
          }

          const btnVenta = document.getElementById(p + 'btn-ejec-descargar-venta');
          if(btnVenta && !btnVenta.dataset.bound){
            btnVenta.dataset.bound = 'true';
            btnVenta.addEventListener('click', ejecucionDescargarVenta);
          }

          const btnBase = document.getElementById(p + 'btn-ejec-descargar-base');
          if(btnBase && !btnBase.dataset.bound){
            btnBase.dataset.bound = 'true';
            btnBase.addEventListener('click', ejecucionDescargarCompraBase);
          }

          const btnUf = document.getElementById(p + 'btn-ejec-descargar-uf');
          if(btnUf && !btnUf.dataset.bound){
            btnUf.dataset.bound = 'true';
            btnUf.addEventListener('click', ejecucionDescargarCompraUF);
          }

          const btnCpVenta = document.getElementById(p + 'btn-ejec-copiar-venta');
          if(btnCpVenta && !btnCpVenta.dataset.bound){
            btnCpVenta.dataset.bound = 'true';
            btnCpVenta.addEventListener('click', ()=>ejecucionCopiarTexto('venta', btnCpVenta));
          }

          const btnCpBase = document.getElementById(p + 'btn-ejec-copiar-base');
          if(btnCpBase && !btnCpBase.dataset.bound){
            btnCpBase.dataset.bound = 'true';
            btnCpBase.addEventListener('click', ()=>ejecucionCopiarTexto('base', btnCpBase));
          }

          const btnCpUf = document.getElementById(p + 'btn-ejec-copiar-uf');
          if(btnCpUf && !btnCpUf.dataset.bound){
            btnCpUf.dataset.bound = 'true';
            btnCpUf.addEventListener('click', ()=>ejecucionCopiarTexto('uf', btnCpUf));
          }

          const btnVVer = document.getElementById(p + 'btn-ejec-ver-venta');
          if(btnVVer && !btnVVer.dataset.bound){
            btnVVer.dataset.bound = 'true';
            btnVVer.addEventListener('click', ()=>{
              const box = document.getElementById(p + 'ejec-preview-venta');
              if(box){
                box.hidden = !box.hidden;
                btnVVer.textContent = box.hidden ? 'Ver CSV Venta ▾' : 'Ocultar CSV Venta ▴';
              }
            });
          }

          const btnBVer = document.getElementById(p + 'btn-ejec-ver-base');
          if(btnBVer && !btnBVer.dataset.bound){
            btnBVer.dataset.bound = 'true';
            btnBVer.addEventListener('click', ()=>{
              const box = document.getElementById(p + 'ejec-preview-base');
              if(box){
                box.hidden = !box.hidden;
                btnBVer.textContent = box.hidden ? 'Ver CSV Base ▾' : 'Ocultar CSV Base ▴';
              }
            });
          }

          const btnUVer = document.getElementById(p + 'btn-ejec-ver-uf');
          if(btnUVer && !btnUVer.dataset.bound){
            btnUVer.dataset.bound = 'true';
            btnUVer.addEventListener('click', ()=>{
              const box = document.getElementById(p + 'ejec-preview-uf');
              if(box){
                box.hidden = !box.hidden;
                btnUVer.textContent = box.hidden ? 'Ver CSV UF ▾' : 'Ocultar CSV UF ▴';
              }
            });
          }

          const btnGuardar = document.getElementById(p + 'btn-ejec-guardar-config');
          if(btnGuardar && !btnGuardar.dataset.bound){
            btnGuardar.dataset.bound = 'true';
            btnGuardar.addEventListener('click', ()=>ejecucionGuardarConfigDesdeTabla(p));
          }

          const btnDescJson = document.getElementById(p + 'btn-ejec-descargar-json');
          if(btnDescJson && !btnDescJson.dataset.bound){
            btnDescJson.dataset.bound = 'true';
            btnDescJson.addEventListener('click', ejecucionDescargarConfigJson);
          }

          const inputJson = document.getElementById(p + 'input-ejec-cargar-json');
          if(inputJson && !inputJson.dataset.bound){
            inputJson.dataset.bound = 'true';
            inputJson.addEventListener('change', (e)=>{
              if(e.target.files && e.target.files[0]){
                ejecucionImportarConfigJson(e.target.files[0]);
              }
            });
          }

          const btnReset = document.getElementById(p + 'btn-ejec-reset-config');
          if(btnReset && !btnReset.dataset.bound){
            btnReset.dataset.bound = 'true';
            btnReset.addEventListener('click', ()=>{
              if(confirm('¿Restablecer toda la configuración de contratos a los valores iniciales de fábrica?')){
                localStorage.removeItem('geam_contratos_config');
                ejecucionConfig = JSON.parse(JSON.stringify(DEFAULT_CONTRATOS_CONFIG));
                ejecucionRecalcular();
                ejecucionRenderConfiguracion();
                alert('Configuración restablecida exitosamente.');
              }
            });
          }
        });

        ejecucionRecalcular();
        ejecucionRenderConfiguracion();
      }

      function ejecucionSwitchTab(tabName){
        ejecucionState.activeTab = tabName;
        document.getElementById('tab-btn-compra-base').classList.toggle('active', tabName === 'base');
        document.getElementById('tab-btn-compra-uf').classList.toggle('active', tabName === 'uf');

        document.getElementById('pane-compra-base').hidden = (tabName !== 'base');
        document.getElementById('pane-compra-uf').hidden = (tabName !== 'uf');
      }

      function ejecucionRecalcular(){
        if(!ejecucionConfig) return;

        const inputFecha = document.getElementById('ejec-fecha');
        const segasFecha = document.getElementById('segas-ejec-fecha');
        const fechaVal = (inputFecha && inputFecha.value) || (segasFecha && segasFecha.value) || getAyerFechaString();
        if(inputFecha && !inputFecha.value) inputFecha.value = fechaVal;
        if(segasFecha && !segasFecha.value) segasFecha.value = fechaVal;

        const elL2 = document.getElementById('ejec-l2');
        const elSegasL2 = document.getElementById('segas-ejec-l2');
        const L2 = (elL2 && elL2.value !== '') ? Number(elL2.value) : ((elSegasL2 && elSegasL2.value !== '') ? Number(elSegasL2.value) : 10000);
        if(elL2 && elSegasL2 && elL2.value !== elSegasL2.value){
          if(document.activeElement === elSegasL2) elL2.value = elSegasL2.value;
          else elSegasL2.value = elL2.value;
        }

        const elL11 = document.getElementById('ejec-l11');
        const elSegasL11 = document.getElementById('segas-ejec-l11');
        const L11 = (elL11 && elL11.value !== '') ? Number(elL11.value) : ((elSegasL11 && elSegasL11.value !== '') ? Number(elSegasL11.value) : 5000);
        if(elL11 && elSegasL11 && elL11.value !== elSegasL11.value){
          if(document.activeElement === elSegasL11) elL11.value = elSegasL11.value;
          else elSegasL11.value = elL11.value;
        }

        ejecucionState.fecha = fechaVal;
        ejecucionState.l2 = L2;
        ejecucionState.l11 = L11;

        const parts = fechaVal.split('-');
        const yyyy = parts[0];
        const mm = parts[1];
        const dd = parts[2];
        const fechaNom = `${yyyy}${mm}${dd}`;
        const fechaSlash = `${yyyy}/${mm}/${dd}`;
        ejecucionState.fechaFormatoNom = fechaNom;
        ejecucionState.fechaFormatoSlash = fechaSlash;

        // Reparto en numeros enteros (pregunta por el excedente cuando el porcentaje da decimales)
        const repGC = ejecucionRepartir('GC_SURTI', 'GasCaribe y Surtigas (compra)', L2, {MAUREL: 0.61, MKMS: 0.39});
        const repEPM = ejecucionRepartir('EPM', 'EPM (compra)', L11, {MAUREL: 0.61, MKMS: 0.39});
        const repUF = ejecucionRepartir('GC_SURTI_50', 'GasCaribe y Surtigas (venta y usuarios finales)', L2, {'SURTIGAS': 0.5, 'GASES DEL CARIBE': 0.5});
        ejecucionState.pendientes = {
          venta: [repUF].filter(r => r.pendiente).concat(repEPM.entero ? [] : [repEPM]),
          base: [repGC, repEPM].filter(r => r.pendiente),
          uf: [repGC, repEPM, repUF].filter(r => r.pendiente)
        };
        ejecucionRenderExcedentes(repGC.entero ? [repGC, repUF, repEPM] : [repGC, repEPM]);

        // 1. Calculate Ventas
        const ventasCalculadas = [];
        let ordenGcSurti = 0;
        let totalVentaMBTU = 0;
        let totalVentaValor = 0;

        ejecucionConfig.contratos_venta.forEach(cv => {
          let cantAut = 0;
          if(cv.activo === false){
            cantAut = 0;
          } else if(cv.regla_calculo === 'EPM'){
            cantAut = L11;
          } else if(cv.regla_calculo === 'GC_SURTI_50'){
            // El primer contrato es el de Surtigas (operacion 140012) y el segundo el de Gases del Caribe (140015)
            cantAut = repUF.cantidades[ordenGcSurti === 0 ? 'SURTIGAS' : 'GASES DEL CARIBE'];
          } else {
            cantAut = 0;
          }
          if(cv.regla_calculo === 'GC_SURTI_50') ordenGcSurti++;
          const valFact = cantAut * cv.precio;
          if(cv.activo !== false && cantAut > 0){
            totalVentaMBTU += cantAut;
            totalVentaValor += valFact;
          }
          ventasCalculadas.push({
            ...cv,
            cantidad_autorizada: cantAut,
            valor_facturado: valFact
          });
        });

        // 2. Calculate Compras (Regla: Primero contratos con capacidades más altas, hasta llenarlas)
        const targetMaurelGC = repGC.cantidades.MAUREL;
        const targetMkmsGC = repGC.cantidades.MKMS;
        const targetMaurelEPM = repEPM.cantidades.MAUREL;
        const targetMkmsEPM = repEPM.cantidades.MKMS;

        // Clone contracts to allocate
        const allCompraContracts = ejecucionConfig.contratos_compra.map(c => ({
          ...c,
          cantidad_asignada: 0,
          valor_facturado: 0
        }));

        // Helper: allocate target into contracts sorted descending by capacity
        function allocateGreedy(groupName, empresaName, targetAmount){
          let remaining = targetAmount;
          const candidates = allCompraContracts
            .filter(c => c.grupo === groupName && c.empresa === empresaName)
            .sort((a, b) => b.cantidad_capacidad - a.cantidad_capacidad);

          for(const c of candidates){
            if(remaining <= 0) break;
            const alloc = Math.min(c.cantidad_capacidad, remaining);
            c.cantidad_asignada = Math.round(alloc * 100) / 100;
            c.valor_facturado = Math.round(c.cantidad_asignada * c.precio * 100) / 100;
            remaining = Math.round((remaining - alloc) * 100) / 100;
          }
        }

        allocateGreedy('GC_SURTI', 'MAUREL', targetMaurelGC);
        allocateGreedy('GC_SURTI', 'MKMS', targetMkmsGC);
        allocateGreedy('EPM', 'MAUREL', targetMaurelEPM);
        allocateGreedy('EPM', 'MKMS', targetMkmsEPM);

        // Calculate checks
        const sumaMaurelGC = allCompraContracts
          .filter(c => c.grupo === 'GC_SURTI' && c.empresa === 'MAUREL')
          .reduce((acc, c) => acc + c.cantidad_asignada, 0);
        const sumaMkmsGC = allCompraContracts
          .filter(c => c.grupo === 'GC_SURTI' && c.empresa === 'MKMS')
          .reduce((acc, c) => acc + c.cantidad_asignada, 0);

        const sumaMaurelEPM = allCompraContracts
          .filter(c => c.grupo === 'EPM' && c.empresa === 'MAUREL')
          .reduce((acc, c) => acc + c.cantidad_asignada, 0);
        const sumaMkmsEPM = allCompraContracts
          .filter(c => c.grupo === 'EPM' && c.empresa === 'MKMS')
          .reduce((acc, c) => acc + c.cantidad_asignada, 0);

        const diffR2 = Math.round((targetMaurelGC - sumaMaurelGC) * 100) / 100;
        const diffR3 = Math.round((targetMkmsGC - sumaMkmsGC) * 100) / 100;
        const diffR11 = Math.round((sumaMaurelEPM - targetMaurelEPM) * 100) / 100;
        const diffR12 = Math.round((sumaMkmsEPM - targetMkmsEPM) * 100) / 100;

        // 3. Build Active Base and UF Rows (Eliminando filas innecesarias con cantidad = 0)
        const activeCompraContracts = allCompraContracts.filter(c => c.cantidad_asignada > 0);

        // Calculate UF quantities for GC & Surti (50% Cartagena, 50% La Mami):
        const c1 = allCompraContracts.find(c => c.id === 173076);
        const c3 = allCompraContracts.find(c => c.id === 173079);
        const c4 = allCompraContracts.find(c => c.id === 173080);
        const c5 = allCompraContracts.find(c => c.id === 173082);

        const c1Qty = c1 ? c1.cantidad_asignada : 0;
        const c3Qty = c3 ? c3.cantidad_asignada : 0;
        const c4Qty = c4 ? c4.cantidad_asignada : 0;
        const c5Qty = c5 ? c5.cantidad_asignada : 0;

        const cartagenaTarget = repUF.cantidades.SURTIGAS;
        const cartagenaOthers = c3Qty + c4Qty + c5Qty;
        const c1Cartagena = Math.max(0, Math.min(c1Qty, cartagenaTarget - cartagenaOthers));
        const c1LaMami = Math.round((c1Qty - c1Cartagena) * 100) / 100;

        let consecutivoBase = 0;
        const baseRows = [];
        const ufRows = [];

        let totalCartagenaUf = 0;
        let totalLaMamiUf = 0;
        let totalEpmUf = 0;

        activeCompraContracts.forEach(c => {
          consecutivoBase++;
          baseRows.push({
            consecutivo: consecutivoBase,
            id: c.id,
            fecha: fechaSlash,
            cod_punto_entrega: c.cod_punto_entrega,
            cantidad: c.cantidad_asignada,
            valor_facturado: c.valor_facturado
          });

          if(c.id === 173076){
            if(c1LaMami > 0){
              ufRows.push({
                consecutivo: consecutivoBase,
                cod_demanda: c.tipo_demanda,
                cod_sector_cons: c.sector_consumo,
                cod_punto_salida: 993,
                punto_salida: 'LA MAMI CONEXION',
                nit: '890101691',
                cliente: 'GASES DEL CARIBE',
                cod_mercado_rel: c.cod_mercado_rel,
                cantidad_usuario: c1LaMami
              });
              totalLaMamiUf += c1LaMami;
            }
            if(c1Cartagena > 0){
              ufRows.push({
                consecutivo: consecutivoBase,
                cod_demanda: c.tipo_demanda,
                cod_sector_cons: c.sector_consumo,
                cod_punto_salida: 992,
                punto_salida: 'CARTAGENA CONEXION',
                nit: '890400869',
                cliente: 'SURTIGAS',
                cod_mercado_rel: c.cod_mercado_rel,
                cantidad_usuario: c1Cartagena
              });
              totalCartagenaUf += c1Cartagena;
            }
          } else if(c.id === 173077){
            ufRows.push({
              consecutivo: consecutivoBase,
              cod_demanda: c.tipo_demanda,
              cod_sector_cons: c.sector_consumo,
              cod_punto_salida: 993,
              punto_salida: 'LA MAMI CONEXION',
              nit: '890101691',
              cliente: 'GASES DEL CARIBE',
              cod_mercado_rel: c.cod_mercado_rel,
              cantidad_usuario: c.cantidad_asignada
            });
            totalLaMamiUf += c.cantidad_asignada;
          } else if(c.grupo === 'GC_SURTI'){
            ufRows.push({
              consecutivo: consecutivoBase,
              cod_demanda: c.tipo_demanda,
              cod_sector_cons: c.sector_consumo,
              cod_punto_salida: 992,
              punto_salida: 'CARTAGENA CONEXION',
              nit: '890400869',
              cliente: 'SURTIGAS',
              cod_mercado_rel: c.cod_mercado_rel,
              cantidad_usuario: c.cantidad_asignada
            });
            totalCartagenaUf += c.cantidad_asignada;
          } else if(c.grupo === 'EPM'){
            ufRows.push({
              consecutivo: consecutivoBase,
              cod_demanda: c.tipo_demanda,
              cod_sector_cons: c.sector_consumo,
              cod_punto_salida: 993,
              punto_salida: 'LA MAMI CONEXION',
              nit: '890904996',
              cliente: 'EPM',
              cod_mercado_rel: c.cod_mercado_rel,
              cantidad_usuario: c.cantidad_asignada
            });
            totalEpmUf += c.cantidad_asignada;
          }
        });

        // 4. Update UI Badges & Status Cards
        const updateCheckBadge = (cardId, txtId, badgeId, target, actual, diff, reparto) => {
          ['', 'segas-'].forEach(pfx => {
            const card = document.getElementById(pfx + cardId);
            const txt = document.getElementById(pfx + txtId);
            const badge = document.getElementById(pfx + badgeId);
            if(!card || !txt || !badge) return;

            txt.textContent = `Obj: ${target.toLocaleString()} | Asig: ${actual.toLocaleString()}`;
            if(reparto.pendiente){
              card.className = 'ejec-check-card aviso';
              badge.className = 'ejec-badge aviso';
              badge.textContent = reparto.entero ? 'Pendiente' : 'No es entero';
            } else if(diff === 0){
              card.className = 'ejec-check-card ok';
              badge.className = 'ejec-badge ok';
              badge.textContent = 'Dif: 0 ✓';
            } else {
              card.className = 'ejec-check-card error';
              badge.className = 'ejec-badge error';
              badge.textContent = `Dif: ${diff > 0 ? '+' : ''}${diff} ⚠️`;
            }
          });
        };

        updateCheckBadge('card-check-r2', 'txt-check-r2', 'badge-check-r2', targetMaurelGC, sumaMaurelGC, diffR2, repGC);
        updateCheckBadge('card-check-r3', 'txt-check-r3', 'badge-check-r3', targetMkmsGC, sumaMkmsGC, diffR3, repGC);
        updateCheckBadge('card-check-r11', 'txt-check-r11', 'badge-check-r11', targetMaurelEPM, sumaMaurelEPM, diffR11, repEPM);
        updateCheckBadge('card-check-r12', 'txt-check-r12', 'badge-check-r12', targetMkmsEPM, sumaMkmsEPM, diffR12, repEPM);

        // Update UF cards & button labels across both views
        ['', 'segas-'].forEach(pfx => {
          const txtUfCart = document.getElementById(pfx + 'txt-uf-cartagena');
          if(txtUfCart) txtUfCart.textContent = `${totalCartagenaUf.toLocaleString()} MBTU`;
          const txtUfMami = document.getElementById(pfx + 'txt-uf-lamami');
          if(txtUfMami) txtUfMami.textContent = `${totalLaMamiUf.toLocaleString()} MBTU`;
          const txtUfEpm = document.getElementById(pfx + 'txt-uf-epm');
          if(txtUfEpm) txtUfEpm.textContent = `${totalEpmUf.toLocaleString()} MBTU`;
        });

        // 5. Generate CSV Files Strings (Exact matching)
        // Venta CSV:
        const lineasVenta = [];
        let consVenta = 0;
        ventasCalculadas.filter(v => v.activo !== false && v.cantidad_autorizada > 0 && v.id).forEach(v => {
          consVenta++;
          lineasVenta.push([
            consVenta,
            v.id,
            fechaSlash,
            v.cod_punto_entrega,
            formatMbtu(v.cantidad_autorizada),
            formatValorFacturado(v.valor_facturado)
          ].join(','));
        });
        ejecucionState.ventaCSV = ejecucionState.pendientes.venta.length ? '' : lineasVenta.join('\r\n');

        // Compra Base CSV:
        const lineasCompraBase = baseRows.map(b => [
          b.consecutivo,
          b.id,
          b.fecha,
          b.cod_punto_entrega,
          formatMbtu(b.cantidad),
          formatValorFacturado(b.valor_facturado)
        ].join(','));
        ejecucionState.compraBaseCSV = ejecucionState.pendientes.base.length ? '' : lineasCompraBase.join('\r\n');

        // Compra UF CSV:
        const lineasCompraUF = ufRows.map(u => [
          u.consecutivo,
          u.cod_demanda,
          u.cod_sector_cons,
          u.cod_punto_salida,
          u.nit,
          u.cod_mercado_rel,
          formatMbtu(u.cantidad_usuario)
        ].join(','));
        ejecucionState.compraUfCSV = ejecucionState.pendientes.uf.length ? '' : lineasCompraUF.join('\r\n');

        // 6. Update Buttons labels & Previews
        const vacio = (plano, texto) => ejecucionState.pendientes[plano].length ? '(Pendiente: falta repartir el excedente en números enteros)' : texto;
        ['', 'segas-'].forEach(pfx => {
          const lblVenta = document.getElementById(pfx + 'lbl-ejec-archivo-venta');
          if(lblVenta) lblVenta.textContent = `${fechaNom}.csv`;
          const lblBase = document.getElementById(pfx + 'lbl-ejec-archivo-base');
          if(lblBase) lblBase.textContent = `${fechaNom}.csv`;
          const lblUf = document.getElementById(pfx + 'lbl-ejec-archivo-uf');
          if(lblUf) lblUf.textContent = `${fechaNom}_UF.csv`;

          const prevVenta = document.getElementById(pfx + 'ejec-preview-venta-texto');
          if(prevVenta) prevVenta.textContent = ejecucionState.ventaCSV || vacio('venta', '(Sin registros autorizados)');
          const prevBase = document.getElementById(pfx + 'ejec-preview-base-texto');
          if(prevBase) prevBase.textContent = ejecucionState.compraBaseCSV || vacio('base', '(Sin registros)');
          const prevUf = document.getElementById(pfx + 'ejec-preview-uf-texto');
          if(prevUf) prevUf.textContent = ejecucionState.compraUfCSV || vacio('uf', '(Sin registros)');
        });

        // 7. Render Tables
        ejecucionRenderVentas(ventasCalculadas, totalVentaMBTU, totalVentaValor);
        ejecucionRenderPlanosCompra(baseRows, ufRows);
      }

      function ejecucionFilaPendiente(columnas){
        return `<tr><td colspan="${columnas}" style="text-align:center;color:#92400e;background:#fffbeb;padding:12px">Pendiente: falta repartir el excedente en números enteros (arriba, en Parámetros del Reporte)</td></tr>`;
      }

      function ejecucionRenderVentas(ventas, totalMBTU, totalValor){
        const ventasActivas = ventas.filter(v => v.activo !== false && v.cantidad_autorizada > 0);
        const rowsHtml = ejecucionState.pendientes.venta.length ? ejecucionFilaPendiente(9) : (ventasActivas.length === 0)
          ? `<tr><td colspan="9" style="text-align:center;color:#64748b;padding:12px">No hay contratos de venta activos</td></tr>`
          : ventasActivas.map(v => `
            <tr style="font-weight:600">
              <td>${v.operacion}</td>
              <td>${v.id || '—'}</td>
              <td>${v.punto_entrega}</td>
              <td>${v.cod_punto_entrega}</td>
              <td style="text-align:right">${v.cantidad_contrato.toLocaleString()}</td>
              <td style="text-align:right;color:#0284c7">${v.cantidad_autorizada.toLocaleString()}</td>
              <td style="text-align:right">$${v.precio.toFixed(2)}</td>
              <td style="text-align:right">$${formatValorFacturado(v.valor_facturado)}</td>
              <td><span style="font-size:11.5px;padding:2px 6px;border-radius:4px;background:#f1f5f9">${v.cliente_asociado}</span></td>
            </tr>
          `).join('');

        const tfootHtml = `
          <tr>
            <td colspan="5">TOTALES VENTA AUTORIZADA:</td>
            <td style="text-align:right;color:#0284c7">${totalMBTU.toLocaleString()} MBTU</td>
            <td></td>
            <td style="text-align:right">$${formatValorFacturado(totalValor)}</td>
            <td></td>
          </tr>
        `;

        ['tbody-ejec-venta', 'segas-tbody-ejec-venta'].forEach(id => {
          const el = document.getElementById(id);
          if(el) el.innerHTML = rowsHtml;
        });
        ['tfoot-ejec-venta', 'segas-tfoot-ejec-venta'].forEach(id => {
          const el = document.getElementById(id);
          if(el) el.innerHTML = tfootHtml;
        });
      }

      function ejecucionRenderPlanosCompra(baseRows, ufRows){
        const baseHtml = ejecucionState.pendientes.base.length ? ejecucionFilaPendiente(6) : baseRows.map(b => `
          <tr>
            <td><strong>${b.consecutivo}</strong></td>
            <td>${b.id}</td>
            <td>${b.fecha}</td>
            <td>${b.cod_punto_entrega}</td>
            <td style="text-align:right;font-weight:700;color:#0284c7">${formatMbtu(b.cantidad)}</td>
            <td style="text-align:right">$${formatValorFacturado(b.valor_facturado)}</td>
          </tr>
        `).join('');

        const ufHtml = ejecucionState.pendientes.uf.length ? ejecucionFilaPendiente(9) : ufRows.map(u => `
          <tr>
            <td><strong>${u.consecutivo}</strong></td>
            <td>${u.cod_demanda}</td>
            <td>${u.cod_sector_cons}</td>
            <td>${u.cod_punto_salida}</td>
            <td>${u.punto_salida}</td>
            <td><code>${u.nit}</code></td>
            <td>${u.cliente}</td>
            <td>${u.cod_mercado_rel}</td>
            <td style="text-align:right;font-weight:700;color:#0284c7">${formatMbtu(u.cantidad_usuario)}</td>
          </tr>
        `).join('');

        ['tbody-ejec-plano-base', 'segas-tbody-ejec-plano-base'].forEach(id => {
          const el = document.getElementById(id);
          if(el) el.innerHTML = baseHtml;
        });
        ['tbody-ejec-plano-uf', 'segas-tbody-ejec-plano-uf'].forEach(id => {
          const el = document.getElementById(id);
          if(el) el.innerHTML = ufHtml;
        });
      }
      function ejecucionDescargarArchivo(nombre, contenido, mimeType = 'text/csv;charset=utf-8;'){
        const blob = new Blob([contenido], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = nombre;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }

      function ejecucionDescargarVenta(){
        if(ejecucionFaltaExcedente('venta')) return;
        if(!ejecucionState.ventaCSV){
          alert('No hay registros de venta para exportar.');
          return;
        }
        const nombre = `${ejecucionState.fechaFormatoNom}.csv`;
        ejecucionDescargarArchivo(nombre, ejecucionState.ventaCSV);
      }

      function ejecucionDescargarCompraBase(){
        if(ejecucionFaltaExcedente('base')) return;
        if(!ejecucionState.compraBaseCSV){
          alert('No hay registros de compra para exportar.');
          return;
        }
        const nombre = `${ejecucionState.fechaFormatoNom}.csv`;
        ejecucionDescargarArchivo(nombre, ejecucionState.compraBaseCSV);
      }

      function ejecucionDescargarCompraUF(){
        if(ejecucionFaltaExcedente('uf')) return;
        if(!ejecucionState.compraUfCSV){
          alert('No hay registros de usuarios finales para exportar.');
          return;
        }
        const nombre = `${ejecucionState.fechaFormatoNom}_UF.csv`;
        ejecucionDescargarArchivo(nombre, ejecucionState.compraUfCSV);
      }

      async function ejecucionDescargarZip(){
        if(ejecucionFaltaExcedente('venta', 'base', 'uf')) return;
        if(typeof JSZip === 'undefined'){
          alert('Error: La librería JSZip no está disponible.');
          return;
        }

        const zip = new JSZip();
        const fName = ejecucionState.fechaFormatoNom;

        if(ejecucionState.ventaCSV){
          zip.folder('VENTA').file(`${fName}.csv`, ejecucionState.ventaCSV);
          zip.file(`VENTA_${fName}.csv`, ejecucionState.ventaCSV);
        }

        if(ejecucionState.compraBaseCSV){
          zip.folder('COMPRA').file(`${fName}.csv`, ejecucionState.compraBaseCSV);
          zip.file(`COMPRA_${fName}.csv`, ejecucionState.compraBaseCSV);
        }
        if(ejecucionState.compraUfCSV){
          zip.folder('COMPRA').file(`${fName}_UF.csv`, ejecucionState.compraUfCSV);
          zip.file(`COMPRA_${fName}_UF.csv`, ejecucionState.compraUfCSV);
        }

        const blob = await zip.generateAsync({ type: 'blob' });
        const zipName = `REPORTE_EJECUCION_${fName}.zip`;
        ejecucionDescargarArchivo(zipName, blob, 'application/zip');
      }

      function ejecucionCopiarTexto(tipo, btn){
        if(ejecucionFaltaExcedente(tipo)) return;
        let texto = '';
        if(tipo === 'venta') texto = ejecucionState.ventaCSV;
        else if(tipo === 'base') texto = ejecucionState.compraBaseCSV;
        else if(tipo === 'uf') texto = ejecucionState.compraUfCSV;

        if(!texto){
          alert('No hay contenido para copiar.');
          return;
        }

        navigator.clipboard.writeText(texto).then(()=>{
          if(btn){
            btn.classList.add('copiado');
            setTimeout(()=>btn.classList.remove('copiado'), 2000);
          }
        }).catch(e=>{
          alert('Error copiando al portapapeles: ' + e.message);
        });
      }

      // Config Editor in Browser
      function ejecucionRenderConfiguracion(){
        if(!ejecucionConfig) return;

        ['', 'segas-'].forEach(p => {
          // Venta
          const tbodyV = document.getElementById(p + 'tbody-config-venta');
          if(tbodyV){
            tbodyV.innerHTML = ejecucionConfig.contratos_venta.map((cv, i) => `
              <tr>
                <td><strong>${cv.id_interno}</strong></td>
                <td><input type="number" id="${p}cfg-v-op-${i}" value="${cv.operacion}" style="width:90px" /></td>
                <td><input type="text" id="${p}cfg-v-id-${i}" value="${cv.id !== null ? cv.id : ''}" placeholder="Sin ID" style="width:90px" /></td>
                <td><input type="text" id="${p}cfg-v-punto-${i}" value="${cv.punto_entrega}" style="width:110px" /></td>
                <td><input type="number" id="${p}cfg-v-cod-${i}" value="${cv.cod_punto_entrega}" style="width:70px" /></td>
                <td><input type="number" id="${p}cfg-v-cant-${i}" value="${cv.cantidad_contrato}" style="width:90px" /></td>
                <td><input type="number" step="0.01" id="${p}cfg-v-precio-${i}" value="${cv.precio}" style="width:80px" /></td>
                <td><span style="font-size:11px">${cv.regla_calculo}</span></td>
                <td><input type="checkbox" id="${p}cfg-v-act-${i}" ${cv.activo ? 'checked' : ''} /></td>
              </tr>
            `).join('');
          }

          // Compra
          const tbodyC = document.getElementById(p + 'tbody-config-compra');
          if(tbodyC){
            tbodyC.innerHTML = ejecucionConfig.contratos_compra.map((cc, i) => `
              <tr>
                <td><strong>${cc.id_interno}</strong></td>
                <td><input type="number" id="${p}cfg-c-id-${i}" value="${cc.id}" style="width:90px" /></td>
                <td>
                  <select id="${p}cfg-c-emp-${i}" style="width:95px">
                    <option value="MAUREL" ${cc.empresa === 'MAUREL' ? 'selected' : ''}>MAUREL</option>
                    <option value="MKMS" ${cc.empresa === 'MKMS' ? 'selected' : ''}>MKMS</option>
                  </select>
                </td>
                <td><input type="number" id="${p}cfg-c-op-${i}" value="${cc.operacion}" style="width:90px" /></td>
                <td><input type="text" id="${p}cfg-c-punto-${i}" value="${cc.punto_entrega}" style="width:100px" /></td>
                <td><input type="number" id="${p}cfg-c-cod-${i}" value="${cc.cod_punto_entrega}" style="width:70px" /></td>
                <td><input type="number" id="${p}cfg-c-cant-${i}" value="${cc.cantidad_capacidad}" style="width:90px" /></td>
                <td><input type="number" step="0.01" id="${p}cfg-c-precio-${i}" value="${cc.precio}" style="width:80px" /></td>
                <td><span class="ejec-badge ${cc.grupo === 'GC_SURTI' ? 'ok' : 'error'}">${cc.grupo}</span></td>
              </tr>
            `).join('');
          }
        });
      }

      function ejecucionGuardarConfigDesdeTabla(p = ''){
        if(!ejecucionConfig) return;

        // Venta
        ejecucionConfig.contratos_venta.forEach((cv, i) => {
          const op = document.getElementById(`${p}cfg-v-op-${i}`);
          const id = document.getElementById(`${p}cfg-v-id-${i}`);
          const punto = document.getElementById(`${p}cfg-v-punto-${i}`);
          const cod = document.getElementById(`${p}cfg-v-cod-${i}`);
          const cant = document.getElementById(`${p}cfg-v-cant-${i}`);
          const precio = document.getElementById(`${p}cfg-v-precio-${i}`);
          const act = document.getElementById(`${p}cfg-v-act-${i}`);

          if(op) cv.operacion = Number(op.value) || 0;
          if(id) cv.id = id.value.trim() ? Number(id.value) : null;
          if(punto) cv.punto_entrega = punto.value.trim();
          if(cod) cv.cod_punto_entrega = Number(cod.value) || 0;
          if(cant) cv.cantidad_contrato = Number(cant.value) || 0;
          if(precio) cv.precio = Number(precio.value) || 0;
          if(act) cv.activo = act.checked;
        });

        // Compra
        ejecucionConfig.contratos_compra.forEach((cc, i) => {
          const id = document.getElementById(`${p}cfg-c-id-${i}`);
          const emp = document.getElementById(`${p}cfg-c-emp-${i}`);
          const op = document.getElementById(`${p}cfg-c-op-${i}`);
          const punto = document.getElementById(`${p}cfg-c-punto-${i}`);
          const cod = document.getElementById(`${p}cfg-c-cod-${i}`);
          const cant = document.getElementById(`${p}cfg-c-cant-${i}`);
          const precio = document.getElementById(`${p}cfg-c-precio-${i}`);

          if(id) cc.id = Number(id.value) || 0;
          if(emp) cc.empresa = emp.value;
          if(op) cc.operacion = Number(op.value) || 0;
          if(punto) cc.punto_entrega = punto.value.trim();
          if(cod) cc.cod_punto_entrega = Number(cod.value) || 0;
          if(cant) cc.cantidad_capacidad = Number(cant.value) || 0;
          if(precio) cc.precio = Number(precio.value) || 0;
        });

        localStorage.setItem('geam_contratos_config', JSON.stringify(ejecucionConfig));
        ejecucionRecalcular();
        ejecucionRenderConfiguracion();
        alert('Configuración guardada exitosamente en el navegador.');
      }
      function ejecucionDescargarConfigJson(){
        if(!ejecucionConfig) return;
        const jsonStr = JSON.stringify(ejecucionConfig, null, 2);
        ejecucionDescargarArchivo('contratos_config.json', jsonStr, 'application/json');
      }

      function ejecucionImportarConfigJson(file){
        const reader = new FileReader();
        reader.onload = function(e){
          try {
            const imported = JSON.parse(e.target.result);
            if(imported && imported.contratos_venta && imported.contratos_compra){
              ejecucionActualizarVenta(imported);
              // Filtrar posibles contratos OTROS en importaciones
              imported.contratos_venta = imported.contratos_venta.filter(
                cv => cv.cliente_asociado !== 'OTROS' && cv.cliente_asociado !== 'OTRO'
              );
              imported.contratos_venta.forEach((cv, idx) => {
                cv.id_interno = `V${idx + 1}`;
              });
              ejecucionConfig = imported;
              localStorage.setItem('geam_contratos_config', JSON.stringify(ejecucionConfig));
              ejecucionRecalcular();
              ejecucionRenderConfiguracion();
              alert('Configuración JSON importada y aplicada exitosamente.');
            } else {
              alert('El archivo JSON no tiene la estructura requerida.');
            }
          } catch(err){
            alert('Error leyendo archivo JSON: ' + err.message);
          }
        };
        reader.readAsText(file);
      }

      function toggleCardCollapse(cardId){
        const card = document.getElementById(cardId);
        if(!card) return;
        card.classList.toggle('collapsed');
      }

      function multidespachoSelectAllPlants(all){
        const sel = document.getElementById('multidespacho-plant');
        if(!sel) return;
        if(all){
          for(let i=0; i<sel.options.length; i++){
            sel.options[i].selected = (sel.options[i].value === '');
          }
        } else {
          for(let i=0; i<sel.options.length; i++){
            sel.options[i].selected = false;
          }
        }
        sel.dispatchEvent(new Event('change'));
      }

      function multidespachoSelectAllMetrics(all){
        const sel = document.getElementById('multidespacho-metric');
        if(!sel) return;
        for(let i=0; i<sel.options.length; i++){
          sel.options[i].selected = !!all;
        }
        sel.dispatchEvent(new Event('change'));
      }

      function multidespachoSelectMetricOnly(val){
        const sel = document.getElementById('multidespacho-metric');
        if(!sel) return;
        for(let i=0; i<sel.options.length; i++){
          sel.options[i].selected = (sel.options[i].value === val);
        }
        sel.dispatchEvent(new Event('change'));
      }

      // Feedback for multidespacho ZIP selection
      const multiZipInput = document.getElementById('multidespacho-zip');
      if(multiZipInput){
        multiZipInput.addEventListener('change', ()=>{
          if(multiZipInput.files && multiZipInput.files[0]){
            const f = multiZipInput.files[0];
            const statusEl = document.getElementById('multidespacho-status');
            if(statusEl) statusEl.textContent = 'ZIP: ' + f.name + ' (' + (f.size/1024).toFixed(1) + ' KB) — Listo';
          }
        });
      }

      function multidespachoPlantOptions(){

        const select=document.getElementById('multidespacho-plant');

        despachoPlants.forEach(plant=>{

          const option=document.createElement('option');

          option.value=String(plant.row);

          option.textContent=plant.label;

          select.appendChild(option);

        });

      }



      function filteredMultidespachoRows(){

        const start=document.getElementById('multidespacho-start').value;

        const end=document.getElementById('multidespacho-end').value;

        const selectedPlants=[...document.getElementById('multidespacho-plant').selectedOptions].map(option=>option.value);

        const selectedMetrics=[...document.getElementById('multidespacho-metric').selectedOptions].map(option=>option.value);

        const plants=selectedPlants.includes('') || !selectedPlants.length ? despachoPlants : despachoPlants.filter(plant=>selectedPlants.includes(String(plant.row)));

        const rows=[];

        multidespachoData.filter(item=>(!start || item.date >= start) && (!end || item.date <= end)).forEach(item=>{

          plants.forEach(plant=>{

            const calculated=item.calculated.get(plant.row);

            rows.push([item.date,plant.label,selectedMetrics.includes('total') ? calculated.total : null,selectedMetrics.includes('gas') ? calculated.gasTotal : null]);

          });

        });

        return {rows,metrics:selectedMetrics};

      }



      function renderMultidespacho(){

        const {rows,metrics}=filteredMultidespachoRows();

        const metricLabels={total:'Despacho Diario Total (MWh)',gas:'Consumo Gas día (Mbtu)'};

        const headers=['Fecha','Planta',...metrics.map(metric=>metricLabels[metric])];

        const tableRows=rows.map(row=>[row[0],row[1],...metrics.map(metric=>formatExcelNumber(row[metric === 'total' ? 2 : 3],2))]);

        document.getElementById('multidespacho-table-title').textContent=metrics.length ? metrics.map(metric=>metricLabels[metric]).join(' / ') : 'Resultados';

        document.getElementById('multidespacho-table').innerHTML=makeExcelTable(headers,tableRows,'real');

        const totals=metrics.map(metric=>rows.reduce((sum,row)=>sum + row[metric === 'total' ? 2 : 3],0));

        document.getElementById('multidespacho-summary').innerHTML=`<span><strong>Días:</strong> ${new Set(rows.map(row=>row[0])).size}</span><span><strong>Filas:</strong> ${rows.length}</span>${metrics.map((metric,index)=>`<span><strong>Total ${metricLabels[metric]}:</strong> ${formatExcelNumber(totals[index],2)}</span>`).join('')}`;

      }



      async function processMultidespacho(){

        const status=document.getElementById('multidespacho-status');

        const file=document.getElementById('multidespacho-zip').files[0];

        const year=Number(document.getElementById('multidespacho-year').value);

        if(!file) { status.textContent='Estado: selecciona un archivo ZIP.'; return; }

        if(!Number.isInteger(year) || year < 2000 || year > 2100) { status.textContent='Estado: introduce un año válido.'; return; }

        try{

          status.textContent='Estado: leyendo ZIP local...';

          const archive=await JSZip.loadAsync(file);

          const entries=Object.values(archive.files).filter(entry=>!entry.dir && entry.name.toLowerCase().endsWith('.txt'));

          if(!entries.length) throw new Error('El ZIP no contiene archivos .txt.');

          const processed=[];

          const ignored=[];

          for(const entry of entries){

            const parsedDate=multidespachoDateFromName(entry.name,year);

            if(!parsedDate){ ignored.push(entry.name); continue; }

            const records=parseDespachoText(await entry.async('text'));

            processed.push({date:parsedDate,sourceName:entry.name.split(/[\\/]/).pop(),calculated:calculatedPlants(records)});

          }

          if(!processed.length) throw new Error('No se encontraron nombres con formato dMMMdd en el ZIP.');

          multidespachoData=processed.sort((first,second)=>first.date.localeCompare(second.date));

          const dates=multidespachoData.map(item=>item.date);

          document.getElementById('multidespacho-start').value=dates[0];

          document.getElementById('multidespacho-end').value=dates[dates.length - 1];

          document.getElementById('multidespacho-results').hidden=false;

          document.getElementById('multidespacho-export').disabled=false;

          document.getElementById('multidespacho-export-zip').disabled=false;

          renderMultidespacho();

          status.textContent=`Estado: ${processed.length} TXT procesados${ignored.length ? `, ${ignored.length} ignorados` : ''}.`;

        }catch(error){

          multidespachoData=[];

          document.getElementById('multidespacho-export').disabled=true;

          document.getElementById('multidespacho-export-zip').disabled=true;

          status.textContent=`Estado: error — ${error.message}`;

        }

      }



      function exportMultidespacho(){

        const {rows,metrics}=filteredMultidespachoRows();

        if(!rows.length || !metrics.length){ alert('Selecciona al menos una planta y una métrica con datos.'); return; }

        const metricLabels={total:'Despacho Diario Total (MWh)',gas:'Consumo Gas día (Mbtu)'};

        const headers=['Fecha','Planta',...metrics.map(metric=>metricLabels[metric])];

        const exportRows=rows.map(row=>[row[0],row[1],...metrics.map(metric=>row[metric === 'total' ? 2 : 3])]);

        const worksheet=XLSX.utils.aoa_to_sheet([['Multidespacho'],headers,...exportRows]);

        worksheet['!cols']=[{wch:14},{wch:24},...metrics.map(()=>({wch:28}))];

        const workbook=XLSX.utils.book_new();

        XLSX.utils.book_append_sheet(workbook,worksheet,'Multidespacho');

        XLSX.writeFile(workbook,`multidespacho-${new Date().toISOString().slice(0,10)}.xlsx`);

      }



      function multidespachoSafeName(value){

        return String(value || 'archivo').replace(/\.txt$/i,'').replace(/[^a-zA-Z0-9._-]+/g,'-').replace(/^-+|-+$/g,'') || 'archivo';

      }



      function multidespachoTemporaryTable(html){

        const container=document.createElement('div');

        container.innerHTML=html;

        container.style.position='fixed';

        container.style.left='-100000px';

        container.style.top='0';

        container.style.background='#fff';

        container.style.width='max-content';

        document.body.appendChild(container);

        return container;

      }



      async function exportMultidespachoZip(){

        if(typeof JSZip !== 'function' || typeof html2canvas !== 'function'){

          alert('No se pudieron cargar las herramientas de exportación.');

          return;

        }

        if(!multidespachoData.length){ alert('Primero procesa el ZIP.'); return; }

        const status=document.getElementById('multidespacho-status');

        const button=document.getElementById('multidespacho-export-zip');

        const archive=new JSZip();

        button.disabled=true;

        try{

          for(let index=0; index<multidespachoData.length; index++){

            const item=multidespachoData[index];

            status.textContent=`Estado: generando tablas ${index + 1}/${multidespachoData.length}...`;

            const safeBase=`${item.date}-${multidespachoSafeName(item.sourceName)}`;

            const first=multidespachoTemporaryTable(renderTableOne(item.calculated));

            const second=multidespachoTemporaryTable(renderTableTwo(item.calculated));

            try{

              const firstPng=(await renderDespachoCanvas(first)).toDataURL('image/png');

              const secondPng=(await renderDespachoCanvas(second)).toDataURL('image/png');

              archive.file(`${safeBase}-tabla-1.png`,firstPng.split(',',2)[1],{base64:true});

              archive.file(`${safeBase}-tabla-2-con-leyenda.png`,secondPng.split(',',2)[1],{base64:true});

            }finally{

              first.remove();

              second.remove();

            }

          }

          const blob=await archive.generateAsync({type:'blob'});

          const link=document.createElement('a');

          link.download=`multidespacho-tablas-${new Date().toISOString().slice(0,10)}.zip`;

          link.href=URL.createObjectURL(blob);

          link.click();

          URL.revokeObjectURL(link.href);

          status.textContent=`Estado: ZIP generado con ${multidespachoData.length * 2} tablas.`;

        }catch(error){

          status.textContent=`Estado: error al generar ZIP — ${error.message}`;

        }finally{

          button.disabled=false;

        }

      }



      document.getElementById('multidespacho-process').addEventListener('click',processMultidespacho);

      document.getElementById('multidespacho-export').addEventListener('click',exportMultidespacho);

      document.getElementById('multidespacho-export-zip').addEventListener('click',exportMultidespachoZip);

      ['multidespacho-start','multidespacho-end','multidespacho-plant','multidespacho-metric'].forEach(id=>document.getElementById(id).addEventListener('change',()=>{ if(multidespachoData.length) renderMultidespacho(); }));

      multidespachoPlantOptions();



      // Precio manual handlers

      function savePrecioLocal(){

        const val = parseFloat(document.getElementById('precio-manual-input').value);

        const status = document.getElementById('precio-manual-status');

        if(isNaN(val)){ alert('Introduce un precio válido'); return; }

        const payload = { date: new Date().toISOString().slice(0,10), precio_escasez: val };

        try{

          // Save to localStorage for persistence across page loads

          localStorage.setItem('precio_escasez_manual', JSON.stringify(payload));

          // append to history

          const hist = JSON.parse(localStorage.getItem('precio_escasez_history')||'[]'); hist.push(payload); localStorage.setItem('precio_escasez_history', JSON.stringify(hist));

          status.innerText = 'Estado: guardado localmente';

        }catch(e){ status.innerText = 'Estado: error al guardar'; alert('No se pudo guardar localmente: '+e.message); }

      }



      function downloadPrecioJSON(){

        const val = parseFloat(document.getElementById('precio-manual-input').value);

        if(isNaN(val)){ alert('Introduce un precio válido'); return; }

        const payload = { date: new Date().toISOString().slice(0,10), precio_escasez: val };

        const blob = new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='precio_escasez.json'; a.click(); URL.revokeObjectURL(url);

      }



      async function savePrecioServer(){

        const val = parseFloat(document.getElementById('precio-manual-input').value);

        const status = document.getElementById('precio-manual-status');

        if(isNaN(val)){ alert('Introduce un precio válido'); return; }

        status.innerText = 'Estado: enviando al servidor...';

        try{

          const url = `${API_BASE_URL}/api/save_price`;

          const resp = await fetch(url, {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({date:new Date().toISOString().slice(0,10), precio_escasez: val})});

          if(!resp.ok){ const t = await resp.text().catch(()=>resp.statusText||'error'); throw new Error(t||'Error'); }

          const j = await resp.json(); status.innerText = 'Estado: guardado en servidor'; alert('Servidor respondió: '+(j.status||JSON.stringify(j)));

        }catch(e){ status.innerText = 'Estado: error'; alert('No se pudo guardar en servidor: '+e.message+'\nSi quieres, puedo añadir soporte en el backend para `/api/save_price`.'); }

      }



      document.getElementById('precio-save-server').addEventListener('click', savePrecioServer);



      // On load, populate precio-manual-input from localStorage if exists

      try{ const saved = JSON.parse(localStorage.getItem('precio_escasez_manual')||'null'); if(saved && saved.precio_escasez) document.getElementById('precio-manual-input').value = saved.precio_escasez; }catch(e){}

      try{

        const savedManualData = JSON.parse(localStorage.getItem('precio_bolsa_manual_data')||'null');

        if(savedManualData && Array.isArray(savedManualData.serie) && savedManualData.serie.length === 24){

          manualData = savedManualData;

          document.getElementById('manual-text').value = JSON.stringify({serie: savedManualData.serie});

          if(savedManualData.precio_escasez) document.getElementById('precio-manual-input').value = savedManualData.precio_escasez;

        }

      }catch(e){}



      // Adjuntar .txt en lugar de copiar y pegar: al cargarlo se procesa de una vez.

      setupFileAttach({

        inputId:'manual-file', dropId:'manual-drop', nameId:'manual-file-name',

        textareaId:'manual-text', statusId:'manual-status',

        onLoaded:()=>document.getElementById('btn-exec-manual').click()

      });

      setupFileAttach({

        inputId:'despacho-file', dropId:'despacho-drop', nameId:'despacho-file-name',

        textareaId:'despacho-text', statusId:'despacho-status',

        onLoaded:processDespacho

      });



