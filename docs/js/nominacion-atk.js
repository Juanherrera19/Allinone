// Diario · ATK · Nominación (correos a CNE y a GC).
      /* ---------- Nominacion ATK: correos del paso 4 (a GC) y del paso 6 (a CNE) ---------- */



      // Cuadro de la nominacion tal como va en el correo. `completa` es el reparto de los 21.600

      // del paso 1; `cantidad` es el valor inicial del paso 6. El primer punto es el que cambia

      // casi a diario (tiene sugerencia); en pantalla van en el mismo orden del cuadro del correo.

      const NOMINACION_PUNTOS = [

        {code:'448', name:'ESTACION ARENOSA', sector:'INDUSTRIAL', completa:13250, cantidad:null},

        {code:'448', name:'ESTACION ARENOSA GNCV', sector:'GNCV', completa:6804, cantidad:6804},

        {code:'34', name:'MONOMEROS COLOMBO VENEZOLANOS S.A.', sector:'INDUSTRIAL', completa:500, cantidad:500},

        {code:'20', name:'ECOPETROL POZOS COLORADOS', sector:'INDUSTRIAL', completa:500, cantidad:500},

        {code:'186', name:'ESTACION GNC CONCEPCION', sector:'GNCV', completa:159, cantidad:159},

        {code:'307', name:'ESTACION GNC ZUCA', sector:'GNCV', completa:89, cantidad:89},

        {code:'295', name:'ESTACION GNC GASXI TAYRONA', sector:'GNCV', completa:92, cantidad:92},

        {code:'424', name:'ESTACION GNV MANANTIAL', sector:'GNCV', completa:48, cantidad:48},

        {code:'337', name:'ESTACION GNC FERROCARRIL', sector:'GNCV', completa:68, cantidad:68},

        {code:'370', name:'ESTACION GNV LA CASTELLANA', sector:'GNCV', completa:90, cantidad:90}

      ];

      const NOMINACION_COLUMNAS = ['Delivery Point Code','Delivery Point','Quantity','Unit','Mercado','Sector'];

      const NOMINACION_TOPE_GNV = 7350;

      const NOMINACION_MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];

      const NOMINACION_STORAGE = 'nominacion_atk';

      let nominacionGnvVisto = null; // GNV para el que se marco "Vi el aviso"; si cambia, se desmarca



      // Punto como separador de miles sin depender del Intl del navegador (algunos no agrupan 4 cifras).

      function nominacionMiles(value){

        if(value === null || value === undefined) return '—';

        return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

      }



      // Solo cuentan los digitos: acepta 10102, 10.102 o 10,102. Vacio = null.

      function nominacionNumero(text){

        const digits = String(text || '').replace(/\D/g, '');

        return digits ? Number(digits) : null;

      }



      function nominacionFechaLarga(iso){

        const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');

        if(!match) return '—';

        return `${Number(match[3])} de ${NOMINACION_MESES[Number(match[2]) - 1]} de ${match[1]}`;

      }



      // Fecha local (no UTC): en la noche de Colombia toISOString ya marca el dia siguiente.

      function nominacionManana(){

        const date = new Date();

        date.setDate(date.getDate() + 1);

        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;

      }



      function nominacionCampo(index){

        return document.getElementById(`nominacion-punto-${index}`);

      }



      // Una fila por punto, igual al cuadro del correo: nombre y casilla de la cantidad.

      function nominacionCrearCampos(){

        const cuerpo = document.getElementById('nominacion-cuadro');

        NOMINACION_PUNTOS.forEach((punto, index)=>{

          const fila = document.createElement('tr');

          const nombre = document.createElement('td');

          const label = document.createElement('label');

          label.htmlFor = `nominacion-punto-${index}`;

          label.textContent = punto.name;

          nombre.appendChild(label);

          const cantidad = document.createElement('td');

          cantidad.className = 'num';

          const input = document.createElement('input');

          input.type = 'text';

          input.inputMode = 'numeric';

          input.autocomplete = 'off';

          input.id = `nominacion-punto-${index}`;

          cantidad.appendChild(input);

          fila.append(nombre, cantidad);

          cuerpo.appendChild(fila);

        });

      }



      // Tabla pegada del correo de GC (Code, Delivery Point, Quantity, ...): por cada punto busca su

      // nombre seguido de la cantidad. Sirve con tabuladores, saltos de linea o espacios entre celdas.

      // Devuelve, por punto, todas las cantidades que encontro (mas de una si pegaron dos tablas).

      function nominacionLeerTabla(texto){

        const plano = String(texto || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();

        return NOMINACION_PUNTOS.map(punto=>{

          const nombre = punto.name.toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean).join('[^A-Z0-9]*');

          // "ESTACION ARENOSA" no toma la fila "ESTACION ARENOSA GNCV": exige la cantidad justo despues.

          const patron = new RegExp(`(?:^|[^A-Z0-9])${nombre}[^A-Z0-9]+(\\d{1,3}(?:[.,]\\d{3})+|\\d+)(?!\\d)`, 'g');

          return [...plano.matchAll(patron)].map(match=>Number(match[1].replace(/[.,]/g, '')));

        });

      }



      function nominacionPegarTabla(){

        const area = document.getElementById('nominacion-pegar');

        const estado = document.getElementById('nominacion-pegar-estado');

        const aviso = texto=>{ clearTimeout(estado._flashTimer); estado.textContent = texto; estado.style.color = 'var(--highlight)'; };

        if(!area.value.trim()) return;

        const faltan = [];

        const repetidos = [];

        nominacionLeerTabla(area.value).forEach((valores, index)=>{

          const punto = NOMINACION_PUNTOS[index];

          if(!valores.length){ faltan.push(punto.name); return; }

          if(new Set(valores).size > 1) repetidos.push(punto.name);

          const input = nominacionCampo(index);

          input.value = nominacionMiles(valores[0]);

          input.classList.add('pegado');

          clearTimeout(input._pegadoTimer);

          input._pegadoTimer = setTimeout(()=>input.classList.remove('pegado'), 1500);

        });

        const llenas = NOMINACION_PUNTOS.length - faltan.length;

        if(!llenas){ aviso('No encontré la tabla en lo que pegaste. Copia la tabla completa del correo de GC, con los nombres de los puntos.'); return; }

        if(faltan.length || repetidos.length){

          const partes = [faltan.length ? `Se llenaron ${llenas} de ${NOMINACION_PUNTOS.length} cantidades.` : `Se llenaron las ${llenas} cantidades.`];

          if(faltan.length) partes.push(`No encontré: ${faltan.join(', ')} (quedan con el valor anterior).`);

          if(repetidos.length) partes.push(`Venía más de una tabla con valores distintos para ${repetidos.join(', ')}: tomé la primera.`);

          aviso(partes.join(' ') + ' Revisa antes de copiar.');

          return;

        }

        // Vacio para la siguiente tabla, cuando el navegador termine de pegar (puede avisar en varios eventos).

        setTimeout(()=>{ area.value = ''; });

        flash(estado, `Listo: se llenaron las ${llenas} cantidades con la tabla pegada.`);

      }



      function nominacionLeer(){

        const cantidades = NOMINACION_PUNTOS.map((_, index)=>nominacionNumero(nominacionCampo(index).value));

        const suma = incluir => NOMINACION_PUNTOS.reduce((total, punto, index)=>total + (incluir(punto, index) ? (cantidades[index] || 0) : 0), 0);

        return {

          fecha: document.getElementById('nominacion-fecha').value,

          firma: document.getElementById('nominacion-firma').value,

          asignado: nominacionNumero(document.getElementById('nominacion-asignado').value),

          cantidades,

          industrial: suma(punto=>punto.sector === 'INDUSTRIAL'),

          gnv: suma(punto=>punto.sector === 'GNCV'),

          otros: suma((_, index)=>index > 0),

          total: suma(()=>true)

        };

      }



      function nominacionTextoGC(datos){

        return [

          'Buenas tardes,',

          'Sres. Gases del Caribe.',

          '',

          `La cantidad ha sido reasignada por el productor para el día ${nominacionFechaLarga(datos.fecha)} a: ${nominacionMiles(datos.asignado)} MBTU.`,

          '',

          'Quedamos atentos a su renominación.',

          '',

          'Saludos,',

          datos.firma

        ].join('\n');

      }



      // Correos a CNE: texto antes del cuadro, cantidades del cuadro y cierre.

      function nominacionCorreoInicial(datos){

        return {

          intro: [

            'Buenos días,',

            'Sres. Canacol,',

            '',

            `Nominación para el día ${nominacionFechaLarga(datos.fecha)}, en espera de su asignación para ajustes.:`

          ],

          cantidades: NOMINACION_PUNTOS.map(punto=>punto.completa),

          cierre: ['Atentamente,', 'Equipo de nominaciones Atinkana.']

        };

      }



      function nominacionCorreoCNE(datos){

        return {

          intro: [

            'Buenas,',

            '',

            'Sres. Canacol,',

            '',

            `Según el volumen reasignado, enviamos la nominación para el día ${nominacionFechaLarga(datos.fecha)}.`,

            '',

            'Quedamos atentos a su confirmación.'

          ],

          cantidades: datos.cantidades,

          cierre: ['Atentamente,', datos.firma]

        };

      }



      function nominacionFilas(cantidades){

        return NOMINACION_PUNTOS.map((punto, index)=>[punto.code, punto.name, nominacionMiles(cantidades[index]), 'MBTU', 'NO REG', punto.sector]);

      }



      // Texto plano de respaldo: el cuadro va con tabuladores (tambien se pega bien en Excel).

      function nominacionCorreoTexto(correo){

        const filas = [NOMINACION_COLUMNAS, ...nominacionFilas(correo.cantidades)].map(fila=>fila.join('\t'));

        return [...correo.intro, '', ...filas, '', ...correo.cierre].join('\n');

      }



      // HTML: en Gmail y Outlook el cuadro se pega como tabla, igual al que manda GC.

      function nominacionCorreoHtml(correo){

        const celda = 'border:1px solid #999;padding:4px 8px';

        const lineas = lista=>lista.map(linea=>htmlEscape(linea)).join('<br>');

        const encabezado = NOMINACION_COLUMNAS.map(columna=>`<th style="${celda}">${htmlEscape(columna)}</th>`).join('');

        const cuerpo = nominacionFilas(correo.cantidades).map(fila=>`<tr>${fila.map((valor, index)=>`<td style="${celda}${index === 2 ? ';text-align:right' : ''}">${htmlEscape(valor)}</td>`).join('')}</tr>`).join('');

        return `<div>${lineas(correo.intro)}<br><br><table style="border-collapse:collapse"><thead><tr>${encabezado}</tr></thead><tbody>${cuerpo}</tbody></table><br>${lineas(correo.cierre)}</div>`;

      }



      function nominacionFaltante(datos, paso){

        if(!datos.fecha) return 'Falta el día de gas.';

        if(paso === 'inicial') return '';

        if(paso === 'gc') return datos.asignado === null ? 'Falta lo asignado por CNE.' : '';

        const index = datos.cantidades.findIndex(valor=>valor === null);

        return index >= 0 ? `Falta la cantidad de ${NOMINACION_PUNTOS[index].name}.` : '';

      }



      // Copia el correo con el cuadro como tabla; si el navegador no deja, solo el texto plano.

      async function nominacionCopiarHtml(html, text){

        if(navigator.clipboard && navigator.clipboard.write && typeof ClipboardItem !== 'undefined'){

          try{

            await navigator.clipboard.write([new ClipboardItem({

              'text/html': new Blob([html], {type:'text/html'}),

              'text/plain': new Blob([text], {type:'text/plain'})

            })]);

            return 'html';

          }catch(e){}

        }

        return await copyTextToClipboard(text) ? 'text' : '';

      }



      // Recomendacion para el primer punto: lo asignado por CNE menos los otros 9. No se llena sola.

      function nominacionSugerencia(datos){

        const node = document.getElementById('nominacion-sugerencia');

        const punto = NOMINACION_PUNTOS[0].name;

        node.textContent = '';

        if(datos.asignado === null) return;

        const valor = datos.asignado - datos.otros;

        if(valor < 0){

          node.textContent = `Sin sugerencia para ${punto}: lo asignado (${nominacionMiles(datos.asignado)}) es menor que los otros puntos (${nominacionMiles(datos.otros)}).`;

          return;

        }

        if(valor === datos.cantidades[0]){

          node.textContent = `${punto} coincide con la sugerencia: asignado ${nominacionMiles(datos.asignado)} − otros puntos ${nominacionMiles(datos.otros)}.`;

          return;

        }

        const texto = document.createElement('span');

        texto.textContent = `Sugerencia para ${punto}: ${nominacionMiles(valor)} (asignado ${nominacionMiles(datos.asignado)} − otros puntos ${nominacionMiles(datos.otros)})`;

        const usar = document.createElement('button');

        usar.type = 'button';

        usar.className = 'btn btn-secondary';

        usar.textContent = `Usar ${nominacionMiles(valor)}`;

        usar.addEventListener('click', ()=>{

          nominacionCampo(0).value = nominacionMiles(valor);

          nominacionActualizar();

        });

        node.append(texto, usar);

      }



      function nominacionActualizar(){

        const datos = nominacionLeer();

        nominacionSugerencia(datos);



        const excede = datos.gnv > NOMINACION_TOPE_GNV;

        const visto = document.getElementById('nominacion-gnv-visto');

        if(visto.checked && nominacionGnvVisto !== datos.gnv){ visto.checked = false; nominacionGnvVisto = null; }

        document.getElementById('nominacion-alerta').hidden = !excede;

        document.getElementById('nominacion-alerta-texto').textContent = excede

          ? `GNV suma ${nominacionMiles(datos.gnv)} MBTU y supera el tope de ${nominacionMiles(NOMINACION_TOPE_GNV)} MBTU (se pasa por ${nominacionMiles(datos.gnv - NOMINACION_TOPE_GNV)}). Revisa las cantidades antes de enviar.`

          : '';

        document.getElementById('nominacion-copy-cne').disabled = excede && !visto.checked;

        document.getElementById('nominacion-copy-excel').disabled = excede && !visto.checked;



        document.getElementById('nominacion-totales').innerHTML =

          `<span>Industrial: <strong>${nominacionMiles(datos.industrial)}</strong></span>` +

          `<span>GNV: <strong${excede ? ' style="color:var(--highlight)"' : ''}>${nominacionMiles(datos.gnv)}</strong></span>` +

          `<span>Total: <strong>${nominacionMiles(datos.total)}</strong> MBTU</span>`;



        document.getElementById('nominacion-preview-inicial').innerHTML = nominacionCorreoHtml(nominacionCorreoInicial(datos));

        document.getElementById('nominacion-preview-gc').textContent = nominacionTextoGC(datos);

        document.getElementById('nominacion-preview-cne').innerHTML = nominacionCorreoHtml(nominacionCorreoCNE(datos));



        try{ localStorage.setItem(NOMINACION_STORAGE, JSON.stringify({firma:datos.firma, asignado:datos.asignado, cantidades:datos.cantidades})); }catch(e){}

      }



      function nominacionIniciar(){

        nominacionCrearCampos();

        let guardado = null;

        try{ guardado = JSON.parse(localStorage.getItem(NOMINACION_STORAGE) || 'null'); }catch(e){}

        const cantidades = guardado && Array.isArray(guardado.cantidades) && guardado.cantidades.length === NOMINACION_PUNTOS.length

          ? guardado.cantidades : NOMINACION_PUNTOS.map(punto=>punto.cantidad);

        cantidades.forEach((valor, index)=>{ nominacionCampo(index).value = typeof valor === 'number' ? nominacionMiles(valor) : ''; });

        if(guardado && typeof guardado.asignado === 'number') document.getElementById('nominacion-asignado').value = nominacionMiles(guardado.asignado);

        if(guardado && ['AS','JH'].includes(guardado.firma)) document.getElementById('nominacion-firma').value = guardado.firma;

        document.getElementById('nominacion-fecha').value = nominacionManana();



        const tool = document.getElementById('nominacion-tool');

        const alCambiar = event=>{

          if(event.target.id === 'nominacion-gnv-visto') nominacionGnvVisto = event.target.checked ? nominacionLeer().gnv : null;

          nominacionActualizar();

        };

        tool.addEventListener('input', alCambiar);

        tool.addEventListener('change', alCambiar);

        // Pegar reemplaza lo que hubiera en el cuadro: si no, quedarian dos tablas. Lo que entre por

        // 'input' (teclado del celular) se lee antes de que llegue a la seccion, que recalcula despues.

        const pegar = document.getElementById('nominacion-pegar');

        pegar.addEventListener('paste', event=>{

          const texto = event.clipboardData ? event.clipboardData.getData('text/plain') : '';

          if(!texto) return;

          event.preventDefault();

          pegar.value = texto;

          nominacionPegarTabla();

          nominacionActualizar();

        });

        pegar.addEventListener('input', nominacionPegarTabla);

        // Al salir de un campo numerico se muestra con punto de miles (10102 -> 10.102).

        tool.addEventListener('focusout', event=>{

          if(event.target.inputMode !== 'numeric') return;

          const numero = nominacionNumero(event.target.value);

          event.target.value = numero === null ? '' : nominacionMiles(numero);

        });



        // "Ver correo" despliega la vista previa que esta debajo del boton de copiar.

        tool.querySelectorAll('.nominacion-ver').forEach(boton=>boton.addEventListener('click', ()=>{

          const preview = document.getElementById(boton.getAttribute('aria-controls'));

          preview.hidden = !preview.hidden;

          boton.setAttribute('aria-expanded', String(!preview.hidden));

          boton.textContent = preview.hidden ? 'Ver correo ▾' : 'Ocultar correo ▴';

        }));



        document.getElementById('nominacion-copy-inicial').addEventListener('click', async ()=>{

          const datos = nominacionLeer();

          const falta = nominacionFaltante(datos, 'inicial');

          if(falta){ flash(document.getElementById('nominacion-status-inicial'), falta, 'error'); return; }

          const correo = nominacionCorreoInicial(datos);

          nominacionAvisarCopia('inicial', await nominacionCopiarHtml(nominacionCorreoHtml(correo), nominacionCorreoTexto(correo)), 'pégalo en el correo a CNE.');

        });



        // Asunto y destinatario: copian el texto que se ve al lado del botón
        tool.querySelectorAll('.nominacion-copiar-dato').forEach(boton=>boton.addEventListener('click', async ()=>{

          const valor = document.getElementById(boton.dataset.copiar).textContent.trim();

          if(!await copyTextToClipboard(valor)){ flash(document.getElementById('nominacion-status-inicial'), 'No se pudo copiar.', 'error'); return; }

          clearTimeout(boton._copiadoTimer);

          boton.classList.add('copiado');

          boton._copiadoTimer = setTimeout(()=>boton.classList.remove('copiado'), 2500);

        }));



        document.getElementById('nominacion-copy-gc').addEventListener('click', async ()=>{

          const datos = nominacionLeer();

          const falta = nominacionFaltante(datos, 'gc');

          if(falta){ flash(document.getElementById('nominacion-status-gc'), falta, 'error'); return; }

          nominacionAvisarCopia('gc', await copyTextToClipboard(nominacionTextoGC(datos)) ? 'text' : '', 'pégalo como respuesta a la solicitud de GC.');

        });



        document.getElementById('nominacion-copy-cne').addEventListener('click', async ()=>{

          const status = document.getElementById('nominacion-status-cne');

          const datos = nominacionLeer();

          const falta = nominacionFaltante(datos, 'cne');

          if(falta){ flash(status, falta, 'error'); return; }

          if(datos.gnv > NOMINACION_TOPE_GNV && !document.getElementById('nominacion-gnv-visto').checked){

            flash(status, 'GNV supera el tope: marca "Vi el aviso" para poder copiar.', 'error');

            return;

          }

          const correo = nominacionCorreoCNE(datos);

          nominacionAvisarCopia('cne', await nominacionCopiarHtml(nominacionCorreoHtml(correo), nominacionCorreoTexto(correo)), 'pégalo como respuesta a CNE.');

        });



        // Solo las 10 cantidades, una por linea y sin punto de miles, en el orden de las filas

        // del diario: se pegan tal cual en la columna MBTUD sin que Excel las lea como decimales.

        document.getElementById('nominacion-copy-excel').addEventListener('click', async ()=>{

          const status = document.getElementById('nominacion-status-cne');

          const datos = nominacionLeer();

          const falta = nominacionFaltante(datos, 'cne');

          if(falta){ flash(status, falta, 'error'); return; }

          if(datos.gnv > NOMINACION_TOPE_GNV && !document.getElementById('nominacion-gnv-visto').checked){

            flash(status, 'GNV supera el tope: marca "Vi el aviso" para poder copiar.', 'error');

            return;

          }

          nominacionAvisarCopia('excel', await copyTextToClipboard(datos.cantidades.join('\n')) ? 'text' : '', 'pégalos en la columna MBTUD del diario, desde la fila de ESTACION ARENOSA.');

        });



        nominacionActualizar();

      }



      // El boton se pone verde con un chulo un momento para que se note que funciono.

      function nominacionAvisarCopia(paso, modo, destino){

        const excel = paso === 'excel';

        const status = document.getElementById(`nominacion-status-${excel ? 'cne' : paso}`);

        const boton = document.getElementById(`nominacion-copy-${paso}`);

        if(!modo){ flash(status, 'No se pudo copiar.', 'error'); return; }

        const tabla = excel || paso === 'gc' || modo === 'html' ? '' : ' (este navegador no deja copiar la tabla con formato)';

        flash(status, `${excel ? 'Valores copiados' : 'Correo copiado'}${tabla}: ${destino}`);

        if(!boton.dataset.label) boton.dataset.label = boton.getAttribute('aria-label');

        clearTimeout(boton._copiadoTimer);

        boton.classList.add('copiado');

        boton.setAttribute('aria-label', 'Copiado');

        boton._copiadoTimer = setTimeout(()=>{ boton.classList.remove('copiado'); boton.setAttribute('aria-label', boton.dataset.label); }, 2500);

      }

      nominacionIniciar();



