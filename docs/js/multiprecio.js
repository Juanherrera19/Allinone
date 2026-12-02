// Otros · Multiprecio: mínimo, promedio y máximo de cada TXT del precio de bolsa que venga en un ZIP.
// Cada TXT se lee con la misma lógica de Precio de Bolsa (MANUAL): parseManualInput y normalizeSerie (portal.js).

      let multiprecioFilas = [];     // [{archivo, fecha, minimo, promedio, maximo}]
      let multiprecioErrores = [];   // [{archivo, motivo}]
      let multiprecioIgnorados = 0;  // archivos del ZIP que no son .txt

      // Los TXT suelen venir en Windows-1252; si UTF-8 estricto falla, se reintenta con ese juego (igual que readTextFile).
      function multiprecioDecodificar(bytes){
        try{ return new TextDecoder('utf-8', {fatal:true}).decode(bytes); }
        catch(e){ return new TextDecoder('windows-1252').decode(bytes); }
      }

      function multiprecioFechaValida(anio, mes, dia){
        const f = new Date(anio, mes - 1, dia);
        if(f.getFullYear() !== anio || f.getMonth() !== mes - 1 || f.getDate() !== dia) return null;
        return `${anio}-${String(mes).padStart(2,'0')}-${String(dia).padStart(2,'0')}`;
      }

      // Fecha a partir del nombre del archivo:
      //   20261130 o 2026-11-30, 30-11-2026, o letras + MMDD como los de XM (iMAR1130.txt) con el año elegido.
      function multiprecioFechaDesdeNombre(nombre, anio){
        const base = nombre.split(/[\\/]/).pop();
        let m = base.match(/(20\d{2})[-_.]?(\d{2})[-_.]?(\d{2})/);
        if(m){ const f = multiprecioFechaValida(+m[1], +m[2], +m[3]); if(f) return f; }
        m = base.match(/(\d{2})[-_.](\d{2})[-_.](20\d{2})/);
        if(m){ const f = multiprecioFechaValida(+m[3], +m[2], +m[1]); if(f) return f; }
        m = base.match(/^[A-Za-z]+(\d{2})(\d{2})(?:[_.\s-]|$)/);
        if(m){ const f = multiprecioFechaValida(anio, +m[1], +m[2]); if(f) return f; }
        return null;
      }

      function multiprecioFechaCorta(iso){
        if(!iso) return '—';
        const [a, m, d] = iso.split('-');
        return `${d}/${m}/${a}`;
      }

      // Mismo resultado que Precio de Bolsa (MANUAL): 24 valores, divididos por 1.000 si vienen en $/MWh
      function multiprecioCalcular(texto){
        const serie = normalizeSerie(parseManualInput(texto).serie);
        if(serie.length !== 24) throw new Error(`tiene ${serie.length} valores; se esperan 24 (uno por hora)`);
        if(serie.some(v => !Number.isFinite(v))) throw new Error('tiene valores que no son números');
        const suma = serie.reduce((a, b) => a + b, 0);
        return { minimo: Math.min(...serie), promedio: suma / serie.length, maximo: Math.max(...serie) };
      }

      function multiprecioOrdenar(filas){
        const nat = new Intl.Collator('es', {numeric:true, sensitivity:'base'});
        return filas.sort((a, b) => {
          if(a.fecha && b.fecha && a.fecha !== b.fecha) return a.fecha < b.fecha ? -1 : 1;
          if(a.fecha && !b.fecha) return -1;
          if(!a.fecha && b.fecha) return 1;
          return nat.compare(a.archivo, b.archivo);
        });
      }

      function multiprecioRender(){
        const fmt = v => '$' + money(v);
        const cuerpo = multiprecioFilas.map(f => `<tr><td>${htmlEscape(multiprecioFechaCorta(f.fecha))}</td><td>${htmlEscape(f.archivo)}</td><td class="num">${fmt(f.minimo)}</td><td class="num">${fmt(f.promedio)}</td><td class="num">${fmt(f.maximo)}</td></tr>`).join('');
        document.getElementById('multiprecio-table').innerHTML = multiprecioFilas.length
          ? `<table class="multiprecio-tabla"><thead><tr><th>Fecha</th><th>Archivo</th><th class="num">Mínimo</th><th class="num">Promedio</th><th class="num">Máximo</th></tr></thead><tbody>${cuerpo}</tbody></table>`
          : '<div class="muted">Ningún archivo se pudo leer.</div>';

        const fechas = multiprecioFilas.map(f => f.fecha).filter(Boolean);
        const resumen = [`<span><strong>Archivos leídos:</strong> ${multiprecioFilas.length}</span>`];
        if(fechas.length) resumen.push(`<span><strong>Fechas:</strong> ${multiprecioFechaCorta(fechas[0])} a ${multiprecioFechaCorta(fechas[fechas.length - 1])}</span>`);
        if(multiprecioErrores.length) resumen.push(`<span><strong>Con error:</strong> ${multiprecioErrores.length}</span>`);
        if(multiprecioIgnorados) resumen.push(`<span><strong>Ignorados (no son .txt):</strong> ${multiprecioIgnorados}</span>`);
        document.getElementById('multiprecio-summary').innerHTML = resumen.join('');

        const errores = document.getElementById('multiprecio-errores');
        errores.hidden = !multiprecioErrores.length;
        errores.innerHTML = multiprecioErrores.length
          ? `<strong>No se pudieron leer ${multiprecioErrores.length} archivo(s):</strong><ul>${multiprecioErrores.map(e => `<li>${htmlEscape(e.archivo)}: ${htmlEscape(e.motivo)}</li>`).join('')}</ul>`
          : '';
      }

      async function multiprecioProcesar(){
        const status = document.getElementById('multiprecio-status');
        const archivo = document.getElementById('multiprecio-zip').files[0];
        const anio = Number(document.getElementById('multiprecio-year').value);
        const botones = ['multiprecio-export', 'multiprecio-copy'].map(id => document.getElementById(id));
        if(!archivo){ status.textContent = 'Estado: selecciona un archivo ZIP.'; return; }
        if(!Number.isInteger(anio) || anio < 2000 || anio > 2100){ status.textContent = 'Estado: introduce un año válido.'; return; }

        try{
          status.textContent = 'Estado: leyendo ZIP...';
          const zip = await JSZip.loadAsync(archivo);
          const entradas = Object.values(zip.files).filter(e => !e.dir && !/(^|\/)(__MACOSX\/|\._)/.test(e.name));
          const txts = entradas.filter(e => e.name.toLowerCase().endsWith('.txt'));
          if(!txts.length) throw new Error('el ZIP no contiene archivos .txt.');

          const filas = [];
          const errores = [];
          for(const entrada of txts){
            const nombre = entrada.name.split(/[\\/]/).pop();
            try{
              const texto = multiprecioDecodificar(await entrada.async('uint8array'));
              filas.push({ archivo: nombre, fecha: multiprecioFechaDesdeNombre(nombre, anio), ...multiprecioCalcular(texto) });
            }catch(e){
              errores.push({ archivo: nombre, motivo: e.message });
            }
          }

          multiprecioFilas = multiprecioOrdenar(filas);
          multiprecioErrores = errores.sort((a, b) => a.archivo.localeCompare(b.archivo, 'es', {numeric:true}));
          multiprecioIgnorados = entradas.length - txts.length;
          document.getElementById('multiprecio-results').hidden = false;
          multiprecioRender();
          botones.forEach(b => { b.disabled = !multiprecioFilas.length; });
          status.textContent = `Estado: ${filas.length} TXT procesados${errores.length ? `, ${errores.length} con error` : ''}${multiprecioIgnorados ? `, ${multiprecioIgnorados} ignorados` : ''}.`;
        }catch(error){
          multiprecioFilas = [];
          multiprecioErrores = [];
          botones.forEach(b => { b.disabled = true; });
          document.getElementById('multiprecio-results').hidden = true;
          status.textContent = `Estado: error — ${error.message}`;
        }
      }

      function multiprecioHoy(){
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
      }

      // Excel: fecha como fecha real y valores como números con 2 decimales
      function multiprecioExportar(){
        if(!multiprecioFilas.length) return;
        const encabezados = ['Fecha', 'Archivo', 'Mínimo', 'Promedio', 'Máximo'];
        const serialExcel = iso => { const [a, m, d] = iso.split('-').map(Number); return (Date.UTC(a, m - 1, d) - Date.UTC(1899, 11, 30)) / 86400000; };
        const filas = multiprecioFilas.map(f => [f.fecha ? serialExcel(f.fecha) : '', f.archivo, f.minimo, f.promedio, f.maximo]);
        const hoja = XLSX.utils.aoa_to_sheet([['Multiprecio · Precio de bolsa por archivo'], encabezados, ...filas]);
        filas.forEach((fila, i) => {
          const r = i + 2;
          if(fila[0] !== '') hoja[XLSX.utils.encode_cell({r, c:0})].z = 'dd/mm/yyyy';
          [2, 3, 4].forEach(c => { hoja[XLSX.utils.encode_cell({r, c})].z = '#,##0.00'; });
        });
        hoja['!cols'] = [{wch:12}, {wch:28}, {wch:14}, {wch:14}, {wch:14}];
        const libro = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(libro, hoja, 'Multiprecio');
        XLSX.writeFile(libro, `multiprecio-${multiprecioHoy()}.xlsx`);
      }

      // Copiar para pegar en Excel: separado por tabuladores y con coma decimal (Excel en español)
      async function multiprecioCopiar(){
        if(!multiprecioFilas.length) return;
        const n = v => v.toFixed(2).replace('.', ',');
        const lineas = ['Fecha\tArchivo\tMínimo\tPromedio\tMáximo', ...multiprecioFilas.map(f => [f.fecha ? multiprecioFechaCorta(f.fecha) : '', f.archivo, n(f.minimo), n(f.promedio), n(f.maximo)].join('\t'))];
        const ok = await copyTextToClipboard(lineas.join('\r\n'));
        const status = document.getElementById('multiprecio-status');
        flash(status, ok ? `Tabla copiada (${multiprecioFilas.length} filas): pégala en Excel.` : 'No se pudo copiar.', ok ? 'ok' : 'error');
      }

      function multiprecioIniciar(){
        const anio = document.getElementById('multiprecio-year');
        if(!anio) return;
        anio.value = new Date().getFullYear();
        document.getElementById('multiprecio-zip').addEventListener('change', multiprecioProcesar);
        anio.addEventListener('change', () => { if(document.getElementById('multiprecio-zip').files[0]) multiprecioProcesar(); });
        document.getElementById('multiprecio-process').addEventListener('click', multiprecioProcesar);
        document.getElementById('multiprecio-export').addEventListener('click', multiprecioExportar);
        document.getElementById('multiprecio-copy').addEventListener('click', multiprecioCopiar);
      }

      multiprecioIniciar();
