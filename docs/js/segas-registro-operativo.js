// Archivos planos · Planos SEGAS · Registro operativo.
      // =========================================================================
      // HERRAMIENTA FUSIONADA: PLANOS SEGAS - REGISTRO OPERATIVO (GEAM / ATK)
      // =========================================================================
      let segasRegEmpresa = null;
      const segasRegFuentes = { ATK: null, GEAM: null };
      const segasRegMemoria = { ATK: null, GEAM: null };
      let segasRegResultado = null;

      function segasRegEstado(emp){
        if(!segasRegMemoria[emp]){
          try {
            segasRegMemoria[emp] = JSON.parse(localStorage.getItem('segas_registro_operativo_' + emp) || 'null');
          } catch(e){}
          if(!segasRegMemoria[emp]){
            try {
              const orig = JSON.parse(localStorage.getItem('registro_operativo_' + emp) || 'null');
              if(orig) segasRegMemoria[emp] = JSON.parse(JSON.stringify(orig));
            } catch(e){}
          }
          segasRegMemoria[emp] = segasRegMemoria[emp] || {};
        }
        return segasRegMemoria[emp];
      }

      function segasRegGuardar(emp){
        try {
          localStorage.setItem('segas_registro_operativo_' + emp, JSON.stringify(segasRegMemoria[emp]));
        } catch(e){}
      }

      function segasRegReiniciarSeleccion(){
        segasRegEmpresa = null;
        const inicio = document.getElementById('segas-reg-selector-inicio');
        const cuerpo = document.getElementById('segas-reg-cuerpo');
        if(inicio) inicio.hidden = false;
        if(cuerpo) cuerpo.hidden = true;
      }

      function segasRegElegirEmpresa(emp){
        if(!emp || (emp !== 'GEAM' && emp !== 'ATK')) return;
        segasRegEmpresa = emp;

        // Mostrar cuerpo y ocultar selector de bienvenida
        const inicio = document.getElementById('segas-reg-selector-inicio');
        const cuerpo = document.getElementById('segas-reg-cuerpo');
        if(inicio) inicio.hidden = true;
        if(cuerpo) cuerpo.hidden = false;

        // Actualizar pastillas del conmutador superior
        const pillGeam = document.getElementById('segas-reg-pill-geam');
        const pillAtk = document.getElementById('segas-reg-pill-atk');
        if(pillGeam) pillGeam.classList.toggle('active', emp === 'GEAM');
        if(pillAtk) pillAtk.classList.toggle('active', emp === 'ATK');

        // Badge informativo
        const info = document.getElementById('segas-reg-empresa-info');
        if(info){
          if(emp === 'GEAM'){
            info.style.color = '#0369a1';
            info.style.background = '#e0f2fe';
            info.style.borderColor = '#bae6fd';
            info.textContent = '🏢 GEAM · Operador: 234262 · Archivo esperado: ' + REGISTRO_FUENTE.GEAM;
          } else {
            info.style.color = '#0f766e';
            info.style.background = '#ccfbf1';
            info.style.borderColor = '#99f6e4';
            info.textContent = '⚡ ATK · Operador: 234312 · Archivo esperado: ' + REGISTRO_FUENTE.ATK;
          }
        }

        const titulo = document.getElementById('segas-reg-plano-titulo');
        if(titulo) titulo.textContent = 'Archivo plano · Registro operativo (' + emp + ')';

        const estado = segasRegEstado(emp);
        // Si el Excel ya se adjunto en Diario, se reutiliza; la copia deja elegir aqui otra hoja sin cambiar la de Diario.
        if(!segasRegFuentes[emp] && registroFuentes[emp]){
          segasRegFuentes[emp] = {...registroFuentes[emp]};
        }
        const fuente = segasRegFuentes[emp];
        registroPintarSelectorHojas(fuente, 'segas-reg-hoja-campo', 'segas-reg-hoja');

        const fuenteNombre = document.getElementById('segas-reg-fuente-nombre');
        if(fuenteNombre) fuenteNombre.textContent = fuente ? fuente.nombre : ('Adjunta ' + REGISTRO_FUENTE[emp] + ' — también puedes arrastrarlo aquí');

        const fuenteEstado = document.getElementById('segas-reg-fuente-estado');
        if(fuenteEstado) fuenteEstado.textContent = fuente ? fuente.resumen : '';

        const fuenteFile = document.getElementById('segas-reg-fuente-file');
        if(fuenteFile) fuenteFile.value = '';

        const ext = estado.ext || {};
        const operador = ext.operador && !(emp === 'ATK' && ext.operador === REGISTRO_OPERADOR.GEAM) ? ext.operador : REGISTRO_OPERADOR[emp];
        const inputCod = document.getElementById('segas-reg-ext-codigo');
        const inputOp = document.getElementById('segas-reg-ext-operador');
        if(inputCod) inputCod.value = ext.codigo ?? '0';
        if(inputOp) inputOp.value = operador;

        segasRegPintarTabla();
        segasRegActualizar();
      }

      function segasRegCargarFecha(){
        const emp = segasRegEmpresa;
        if(!emp) return;
        const fuente = segasRegFuentes[emp];
        if(!fuente) return;
        const fechaInput = document.getElementById('segas-reg-fecha');
        if(!fechaInput) return;
        if(!registroTomarFecha(fuente, fechaInput.value, segasRegEstado(emp))) return;
        segasRegGuardar(emp);
        segasRegPintarTabla();
      }

      function segasRegPintarTabla(){
        if(!segasRegEmpresa) return;
        const filas = segasRegEstado(segasRegEmpresa).filas || [];
        const tabla = document.getElementById('segas-reg-tabla');
        if(!tabla) return;
        if(!filas.length){ tabla.innerHTML = ''; return; }
        tabla.innerHTML = '<thead><tr><th>#</th><th>Contrato</th><th>Comprador</th><th>Punto</th><th>Mercado</th><th>Sector</th><th class="num">MBTU</th><th class="num">Reg.</th><th class="num">Entregada</th></tr></thead><tbody>' +
          filas.map((fila, i)=>'<tr id="segas-reg-fila-' + i + '"><td>' + (i + 1) + '</td><td class="contrato">' + htmlEscape(registroContrato(fila.contrato)) + '</td><td>' + htmlEscape(fila.comprador) + '</td><td>' + htmlEscape(fila.punto) + '</td><td>' + htmlEscape(fila.mercado) + '</td><td>' + htmlEscape(fila.sector) + '</td>' +
            '<td class="num"><input type="text" inputmode="numeric" autocomplete="off" data-fila="' + i + '" value="' + (fila.mbtu === null || fila.mbtu === undefined ? '' : fila.mbtu) + '" aria-label="MBTU fila ' + (i + 1) + '" /></td>' +
            '<td class="num" id="segas-reg-reg-' + i + '">—</td><td class="num" id="segas-reg-ent-' + i + '">—</td></tr>').join('') + '</tbody>';
      }

      function segasRegActualizar(){
        const emp = segasRegEmpresa;
        if(!emp) return;
        const estado = segasRegEstado(emp);
        const filas = estado.filas || [];
        const fechaInput = document.getElementById('segas-reg-fecha');
        const fecha = fechaInput ? fechaInput.value : '';
        const extInput = document.getElementById('segas-reg-ext');
        const ext = extInput ? extInput.checked : false;
        const extCodInput = document.getElementById('segas-reg-ext-codigo');
        const extCodigo = extCodInput ? extCodInput.value.trim() : '';
        const extOpInput = document.getElementById('segas-reg-ext-operador');
        const extOperador = extOpInput ? extOpInput.value.trim() : '';

        const resultado = filas.length ? registroConstruir(filas) : null;

        filas.forEach((_, i)=>{
          const linea = resultado && resultado.lineas[i];
          const reg = document.getElementById('segas-reg-reg-' + i);
          const ent = document.getElementById('segas-reg-ent-' + i);
          if(reg) reg.textContent = linea ? linea.registro : '—';
          if(ent) ent.textContent = linea ? nominacionMiles(linea.entregada) : '—';
          const tr = document.getElementById('segas-reg-fila-' + i);
          if(tr) tr.classList.toggle('con-error', !!resultado && (!linea || !!linea.repetida));
        });

        const total = filas.reduce((suma, fila)=>suma + (fila.mbtu || 0), 0);
        const totalesEl = document.getElementById('segas-reg-totales');
        if(totalesEl){
          totalesEl.innerHTML = filas.length
            ? ('<span>Datos: <strong>' + htmlEscape(estado.origen || '—') + '</strong>' + (estado.editado ? ' (con cambios a mano)' : '') + '</span><span>Filas: <strong>' + filas.length + '</strong></span><span>Registros: <strong>' + (resultado ? resultado.registros : '—') + '</strong></span><span>Total: <strong>' + nominacionMiles(total) + '</strong> MBTU</span>')
            : '<span>Todavía no hay cantidades: adjunta el Excel del día.</span>';
        }

        const avisos = [];
        const fuente = segasRegFuentes[emp];
        const ajenos = filas.filter(fila=>fila.contrato && !registroContrato(fila.contrato).toUpperCase().startsWith(emp + '-'));
        if(!filas.length) avisos.push(registroAviso('error', 'Adjunta ' + REGISTRO_FUENTE[emp] + ' para armar el plano.'));
        else if(ajenos.length === filas.length) avisos.push(registroAviso('error', 'Este archivo no parece de ' + emp + ': sus contratos empiezan por ' + registroContrato(ajenos[0].contrato).split('-')[0] + '-. Adjunta ' + REGISTRO_FUENTE[emp] + '.'));

        if(resultado && resultado.errores.length) avisos.push(registroAviso('error', 'Estas filas no se pueden armar. Avísanos para agregar el código que falta:', resultado.errores));
        if(resultado && resultado.repetidas.length) avisos.push(registroAvisoRepetidas(resultado));
        if(!fecha) avisos.push(registroAviso('error', 'Falta la fecha del reporte.'));
        if(ext && (!extCodigo || !extOperador)) avisos.push(registroAviso('error', 'Para el extemporáneo faltan el código de registro EXT o el código operador SEGAS.'));

        avisos.push(...registroAvisosFuente(fuente, fecha, estado, filas));

        const vacias = filas.filter(fila=>fila.mbtu === null || fila.mbtu === undefined).length;
        if(vacias) avisos.push(registroAviso('info', vacias + (vacias === 1 ? ' fila no tiene' : ' filas no tienen') + ' cantidad: van con 0.'));
        if(resultado && resultado.puntosSnt.length) avisos.push(registroAviso('info', 'Puntos nuevos resueltos con el catálogo SNT, revísalos:', resultado.puntosSnt));
        if(estado.avisos && estado.avisos.length) avisos.push(registroAvisoCambios(estado, registroCambiosAbierto('segas-reg-avisos')));

        const avisosEl = document.getElementById('segas-reg-avisos');
        if(avisosEl) avisosEl.innerHTML = avisos.join('');

        const listo = !!resultado && !resultado.errores.length && !resultado.repetidas.length && ajenos.length < filas.length && !!fecha && (!ext || (extCodigo && extOperador));
        const hoy = registroFechaLocal(new Date()).replace(/-/g, '');
        // Fecha del reporte (D-1) + empresa + REGOP, por ejemplo 20261130_GEAM_REGOP.csv
        const nombre = ext ? ('Exportado_' + hoy + '.csv') : ((fecha || '').replace(/-/g, '') + '_' + emp + '_REGOP.csv');
        segasRegResultado = listo ? {texto: registroTextoCsv(resultado, ext ? {codigo:extCodigo, fecha:fecha.replace(/-/g, '/'), operador:extOperador} : null), nombre} : null;

        const prevTexto = document.getElementById('segas-reg-preview-texto');
        if(prevTexto) prevTexto.textContent = segasRegResultado ? segasRegResultado.texto : '—';
        const archLabel = document.getElementById('segas-reg-archivo');
        if(archLabel) archLabel.textContent = listo ? nombre : 'CSV';
        const btnDesc = document.getElementById('segas-reg-descargar');
        if(btnDesc) btnDesc.disabled = !listo;
        const btnCop = document.getElementById('segas-reg-copiar');
        if(btnCop) btnCop.disabled = !listo;
      }

      async function segasRegCargarFuente(file){
        const emp = segasRegEmpresa;
        if(!emp) return;
        const status = document.getElementById('segas-reg-fuente-estado');
        if(status){
          status.style.color = '';
          status.textContent = 'Leyendo el Excel...';
        }
        try{
          if(typeof XLSX === 'undefined') throw new Error('no se pudo cargar el lector de Excel.');
          const fechaEl = document.getElementById('segas-reg-fecha');
          segasRegFuentes[emp] = registroNuevaFuente(file.name, XLSX.read(await file.arrayBuffer(), {type:'array'}), fechaEl ? fechaEl.value : '');
          if(segasRegEmpresa !== emp) return;
          const nameEl = document.getElementById('segas-reg-fuente-nombre');
          if(nameEl) nameEl.textContent = file.name;
          if(status) status.textContent = segasRegFuentes[emp].resumen;
          registroPintarSelectorHojas(segasRegFuentes[emp], 'segas-reg-hoja-campo', 'segas-reg-hoja');
          segasRegCargarFecha();
          segasRegActualizar();
        }catch(e){
          if(status){
            status.style.color = 'var(--highlight)';
            status.textContent = 'No se pudo leer el Excel: ' + e.message;
          }
        }
      }

      function segasRegIniciar(){
        const fechaEl = document.getElementById('segas-reg-fecha');
        if(fechaEl) fechaEl.value = registroFechaLocal(new Date(Date.now() - 864e5));

        const input = document.getElementById('segas-reg-fuente-file');
        const drop = document.getElementById('segas-reg-fuente-drop');
        if(input && drop){
          input.addEventListener('change', ()=>{ if(input.files && input.files[0]) segasRegCargarFuente(input.files[0]); });
          drop.addEventListener('dragover', event=>{ event.preventDefault(); drop.classList.add('dragover'); });
          drop.addEventListener('dragleave', ()=>drop.classList.remove('dragover'));
          drop.addEventListener('drop', event=>{
            const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
            if(!file) return;
            event.preventDefault();
            drop.classList.remove('dragover');
            input.value = '';
            segasRegCargarFuente(file);
          });
        }

        if(fechaEl){
          fechaEl.addEventListener('change', ()=>{
            const fuente = segasRegEmpresa && segasRegFuentes[segasRegEmpresa];
            if(registroHojaParaFecha(fuente, fechaEl.value)){
              registroPintarSelectorHojas(fuente, 'segas-reg-hoja-campo', 'segas-reg-hoja');
              const status = document.getElementById('segas-reg-fuente-estado');
              if(status) status.textContent = fuente.resumen;
            }
            segasRegCargarFecha();
            segasRegActualizar();
          });
        }

        const hojaEl = document.getElementById('segas-reg-hoja');
        if(hojaEl){
          hojaEl.addEventListener('change', event=>{
            const fuente = segasRegEmpresa && segasRegFuentes[segasRegEmpresa];
            if(!fuente) return;
            registroUsarHoja(fuente, event.target.value);
            const status = document.getElementById('segas-reg-fuente-estado');
            if(status) status.textContent = fuente.resumen;
            registroLimpiarCambios(segasRegEstado(segasRegEmpresa));
            segasRegGuardar(segasRegEmpresa);
            segasRegCargarFecha();
            segasRegActualizar();
          });
        }

        const tabla = document.getElementById('segas-reg-tabla');
        if(tabla){
          tabla.addEventListener('input', event=>{
            if(!segasRegEmpresa) return;
            const i = Number(event.target.dataset.fila);
            const estado = segasRegEstado(segasRegEmpresa);
            if(!estado.filas || !estado.filas[i]) return;
            estado.filas[i].mbtu = registroNumero(event.target.value);
            estado.editado = true;
            estado.fechaDatos = document.getElementById('segas-reg-fecha').value;
            segasRegGuardar(segasRegEmpresa);
            segasRegActualizar();
          });
        }

        const extCheck = document.getElementById('segas-reg-ext');
        if(extCheck){
          extCheck.addEventListener('change', event=>{
            const campos = document.getElementById('segas-reg-ext-campos');
            if(campos) campos.hidden = !event.target.checked;
            segasRegActualizar();
          });
        }

        ['segas-reg-ext-codigo', 'segas-reg-ext-operador'].forEach(id=>{
          const el = document.getElementById(id);
          if(el){
            el.addEventListener('input', ()=>{
              if(!segasRegEmpresa) return;
              const estado = segasRegEstado(segasRegEmpresa);
              estado.ext = {
                codigo: document.getElementById('segas-reg-ext-codigo').value.trim(),
                operador: document.getElementById('segas-reg-ext-operador').value.trim()
              };
              segasRegGuardar(segasRegEmpresa);
              segasRegActualizar();
            });
          }
        });

        const ver = document.getElementById('segas-reg-ver');
        if(ver){
          ver.addEventListener('click', ()=>{
            const preview = document.getElementById('segas-reg-preview');
            if(!preview) return;
            preview.hidden = !preview.hidden;
            ver.setAttribute('aria-expanded', String(!preview.hidden));
            ver.textContent = preview.hidden ? 'Ver CSV ▾' : 'Ocultar CSV ▴';
          });
        }

        const btnDesc = document.getElementById('segas-reg-descargar');
        if(btnDesc){
          btnDesc.addEventListener('click', ()=>{
            if(!segasRegResultado) return;
            downloadBlob(new Blob([segasRegResultado.texto], {type:'text/csv'}), segasRegResultado.nombre);
            flash(document.getElementById('segas-reg-estado'), 'Descargado: ' + segasRegResultado.nombre);
          });
        }

        const btnCop = document.getElementById('segas-reg-copiar');
        if(btnCop){
          btnCop.addEventListener('click', async ()=>{
            if(!segasRegResultado) return;
            const ok = await copyTextToClipboard(segasRegResultado.texto);
            flash(document.getElementById('segas-reg-estado'), ok ? 'CSV copiado.' : 'No se pudo copiar.', ok ? 'ok' : 'error');
            if(!ok) return;
            clearTimeout(btnCop._copiadoTimer);
            btnCop.classList.add('copiado');
            btnCop._copiadoTimer = setTimeout(()=>btnCop.classList.remove('copiado'), 2500);
          });
        }
      }

