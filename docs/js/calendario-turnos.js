// Pantalla de inicio · Calendario de turnos (reemplaza el Excel "CALENDARIO GEAM.xlsx").
// Regla: cada martes se entrega el turno. Si el martes es festivo o martes de Carnaval de Barranquilla,
// se entrega el siguiente día hábil (normalmente el miércoles). Los festivos de Colombia se calculan solos:
// Ley 51 de 1983 (Ley Emiliani), Semana Santa a partir de la Pascua y Ley 2578 de 2026 (Virgen de Chiquinquirá).
// Los cambios puntuales (pasar un día a otra persona o intercambiar dos días) se guardan aparte:
// no mueven la rotación general.

      const CALT_CLAVE = 'calendario_turnos';

      // Valores del Excel: el patrón JJJJJJJAAAAAAA empieza el primer martes de 2027 (05/01/2027) con JUAN,
      // y la semana siguiente es de ALAN. Colores de la leyenda del Excel.
      const CALT_DEFECTO = {
        personas:[{id:'juan', nombre:'JUAN', color:'#5f90f3'}, {id:'alan', nombre:'ALAN', color:'#e44f48'}],
        ancla:{fecha:'2027-01-05', persona:'juan'},
        colores:{festivo:'#f59e0b', carnaval:'#9333ea'},
        cambios:{},
        acordados:[]
      };

      // Cambios puntuales acordados por el equipo, iguales para todos. Se agregan una sola vez en cada navegador
      // (y al importar un archivo que no los tenga). Si después se quitan desde la lista, no vuelven a aparecer.
      // Para agregar otro acuerdo, crea una entrada nueva con otro id; no cambies el id de las que ya existen.
      const CALT_CAMBIOS_ACORDADOS = [
        // Solo para 2027: ALAN cubre el puente de San José (sábado 20, domingo 21 y lunes festivo 22 de marzo).
        {id:'2027-03-puente-san-jose-alan', cambios:{'2027-03-20':'alan', '2027-03-21':'alan', '2027-03-22':'alan'}}
      ];

      const CALT_MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
      const CALT_DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
      const CALT_DIAS_CORTOS = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];
      const CALT_MS_DIA = 86400000;

      let caltConfig = null;
      let caltAnio = new Date().getFullYear();
      let caltIntercambio = null;   // día (número) elegido para intercambiar mientras se escoge el otro
      let caltPopDia = null;        // día abierto en la ventana flotante
      const caltCacheAnio = new Map();

      /* ---------- Fechas (días contados desde 1970, sin zona horaria) ---------- */

      function caltDia(y, m, d){ return Math.round(Date.UTC(y, m - 1, d) / CALT_MS_DIA); }

      function caltPartes(n){
        const f = new Date(n * CALT_MS_DIA);
        return {y:f.getUTCFullYear(), m:f.getUTCMonth() + 1, d:f.getUTCDate(), dow:f.getUTCDay()};
      }

      function caltClave(n){
        const p = caltPartes(n);
        return `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`;
      }

      function caltDesdeClave(texto){
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(texto || ''));
        if(!m) return null;
        const n = caltDia(Number(m[1]), Number(m[2]), Number(m[3]));
        return caltClave(n) === m[0] ? n : null;   // descarta fechas imposibles, como el mes 13
      }

      function caltHoy(){
        const h = new Date();
        return caltDia(h.getFullYear(), h.getMonth() + 1, h.getDate());
      }

      // "martes 9 de febrero" (con año si se pide).
      function caltTexto(n, conAnio){
        const p = caltPartes(n);
        return `${CALT_DIAS[p.dow]} ${p.d} de ${CALT_MESES[p.m - 1].toLowerCase()}${conAnio ? ' de ' + p.y : ''}`;
      }

      /* ---------- Festivos de Colombia y Carnaval de Barranquilla ---------- */

      // Domingo de Pascua (algoritmo de Meeus/Jones/Butcher, calendario gregoriano).
      function caltPascua(y){
        const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
        const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
        const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
        const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
        return caltDia(y, mes, dia);
      }

      // Ley Emiliani: si no cae lunes, el festivo pasa al lunes siguiente.
      function caltLunesSiguiente(n){ return n + (8 - caltPartes(n).dow) % 7; }

      function caltCalendarioAnio(y){
        if(caltCacheAnio.has(y)) return caltCacheAnio.get(y);
        const festivos = new Map();
        const agregar = (n, nombre, original)=>{
          const previo = festivos.get(n);
          festivos.set(n, previo ? {nombre:previo.nombre + ' y ' + nombre, original:previo.original} : {nombre, original:original !== n ? original : null});
        };
        const fijo = (m, d, nombre)=>agregar(caltDia(y, m, d), nombre, null);
        const alLunes = (n, nombre)=>agregar(caltLunesSiguiente(n), nombre, n);
        const pascua = caltPascua(y);
        fijo(1, 1, 'Año Nuevo');
        alLunes(caltDia(y, 1, 6), 'Reyes Magos');
        alLunes(caltDia(y, 3, 19), 'San José');
        agregar(pascua - 3, 'Jueves Santo', null);
        agregar(pascua - 2, 'Viernes Santo', null);
        fijo(5, 1, 'Día del Trabajo');
        alLunes(pascua + 39, 'Ascensión del Señor');
        alLunes(pascua + 60, 'Corpus Christi');
        alLunes(pascua + 68, 'Sagrado Corazón de Jesús');
        alLunes(caltDia(y, 6, 29), 'San Pedro y San Pablo');
        if(y >= 2026) alLunes(caltDia(y, 7, 9), 'Virgen de Chiquinquirá');   // Ley 2578 de 2026
        fijo(7, 20, 'Día de la Independencia');
        fijo(8, 7, 'Batalla de Boyacá');
        alLunes(caltDia(y, 8, 15), 'Asunción de la Virgen');
        alLunes(caltDia(y, 10, 12), 'Día de la Raza (Diversidad Étnica y Cultural)');
        alLunes(caltDia(y, 11, 1), 'Todos los Santos');
        alLunes(caltDia(y, 11, 11), 'Independencia de Cartagena');
        fijo(12, 8, 'Inmaculada Concepción');
        fijo(12, 25, 'Navidad');
        // Carnaval de Barranquilla: de sábado a martes antes del Miércoles de Ceniza (46 días antes de la Pascua).
        const ceniza = pascua - 46;
        const carnaval = new Map([[ceniza - 4, 'Sábado de Carnaval'], [ceniza - 3, 'Domingo de Carnaval'], [ceniza - 2, 'Lunes de Carnaval'], [ceniza - 1, 'Martes de Carnaval']]);
        const datos = {festivos, carnaval};
        caltCacheAnio.set(y, datos);
        return datos;
      }

      function caltFestivo(n){ return caltCalendarioAnio(caltPartes(n).y).festivos.get(n) || null; }

      function caltCarnaval(n){ return caltCalendarioAnio(caltPartes(n).y).carnaval.get(n) || null; }

      // El lunes y el martes de Carnaval cuentan como festivo para la entrega; sábado y domingo no son hábiles.
      function caltNoHabil(n){
        const dow = caltPartes(n).dow;
        return dow === 0 || dow === 6 || Boolean(caltFestivo(n)) || Boolean(caltCarnaval(n));
      }

      // Por qué un día no es hábil (para los avisos).
      function caltMotivo(n){
        const festivo = caltFestivo(n);
        if(festivo) return 'festivo de ' + festivo.nombre;
        const carnaval = caltCarnaval(n);
        return carnaval ? carnaval + ' en Barranquilla' : 'fin de semana';
      }

      /* ---------- Rotación ---------- */

      function caltMartesDe(n){ return n - (caltPartes(n).dow - 2 + 7) % 7; }

      // Día de entrega de la semana que empieza el martes t: ese martes, o el siguiente día hábil si no lo es.
      function caltEntrega(t){
        let h = t;
        for(let i = 0; i < 6 && caltNoHabil(h); i++) h++;
        return h;
      }

      function caltAnclaMartes(){
        const n = caltDesdeClave(caltConfig.ancla.fecha);
        return caltMartesDe(n === null ? caltDesdeClave(CALT_DEFECTO.ancla.fecha) : n);
      }

      function caltPersona(id){ return caltConfig.personas.find(p=>p.id === id) || null; }

      // Persona que recibe el turno en la semana k (0 = la del martes de partida).
      function caltPersonaSemana(k){
        const lista = caltConfig.personas;
        const inicio = Math.max(0, lista.findIndex(p=>p.id === caltConfig.ancla.persona));
        return lista[(((inicio + k) % lista.length) + lista.length) % lista.length];
      }

      // Semana de turno a la que pertenece el día n: si la entrega se corrió al miércoles, el martes sigue en la anterior.
      function caltSemana(n){
        const t = caltMartesDe(n);
        const k = Math.round((t - caltAnclaMartes()) / 7);
        return n < caltEntrega(t) ? k - 1 : k;
      }

      function caltBase(n){ return caltPersonaSemana(caltSemana(n)); }

      function caltEfectiva(n){ return caltPersona(caltConfig.cambios[caltClave(n)]) || caltBase(n); }

      function caltEsEntrega(n){ return caltEntrega(caltMartesDe(n)) === n; }

      /* ---------- Guardado (en este navegador) ---------- */

      function caltColor(valor){
        return /^#[0-9a-f]{6}$/i.test(String(valor || '')) ? String(valor).toLowerCase() : null;
      }

      // Deja cualquier configuración (guardada o importada) en un formato válido.
      function caltNormalizar(datos){
        const base = JSON.parse(JSON.stringify(CALT_DEFECTO));
        if(!datos || typeof datos !== 'object') datos = {};
        const ids = new Set();
        const personas = (Array.isArray(datos.personas) ? datos.personas : []).filter(p=>p && String(p.nombre || '').trim()).map((p, i)=>{
          let id = String(p.id || 'p' + i).replace(/[^\w-]/g, '') || 'p' + i;
          while(ids.has(id)) id += '_';
          ids.add(id);
          return {id, nombre:String(p.nombre).trim().slice(0, 40), color:caltColor(p.color) || '#94a3b8'};
        });
        if(personas.length) base.personas = personas;
        const ancla = datos.ancla || {};
        if(caltDesdeClave(ancla.fecha) !== null) base.ancla.fecha = ancla.fecha;
        base.ancla.persona = base.personas.some(p=>p.id === ancla.persona) ? ancla.persona
          : base.personas.some(p=>p.id === base.ancla.persona) ? base.ancla.persona : base.personas[0].id;
        const colores = datos.colores || {};
        base.colores.festivo = caltColor(colores.festivo) || base.colores.festivo;
        base.colores.carnaval = caltColor(colores.carnaval) || base.colores.carnaval;
        base.cambios = {};
        Object.entries(datos.cambios || {}).forEach(([clave, id])=>{
          if(caltDesdeClave(clave) !== null && base.personas.some(p=>p.id === id)) base.cambios[clave] = id;
        });
        // Agrega los cambios acordados que este navegador todavía no tenga (sin pisar un cambio del mismo día).
        const aplicados = new Set((Array.isArray(datos.acordados) ? datos.acordados : []).map(String));
        CALT_CAMBIOS_ACORDADOS.forEach(acuerdo=>{
          if(aplicados.has(acuerdo.id)) return;
          Object.entries(acuerdo.cambios).forEach(([clave, id])=>{
            if(!(clave in base.cambios) && base.personas.some(p=>p.id === id)) base.cambios[clave] = id;
          });
          aplicados.add(acuerdo.id);
        });
        base.acordados = [...aplicados];
        return base;
      }

      function caltCargar(){
        try{ caltConfig = caltNormalizar(JSON.parse(localStorage.getItem(CALT_CLAVE) || 'null')); }
        catch(e){ caltConfig = caltNormalizar(null); }
      }

      function caltGuardar(){
        try{ localStorage.setItem(CALT_CLAVE, JSON.stringify(caltConfig)); }catch(e){}
      }

      // Un cambio igual a la rotación no es un cambio: se borra.
      function caltAsignar(n, id){
        const clave = caltClave(n);
        if(!caltPersona(id) || caltBase(n).id === id) delete caltConfig.cambios[clave];
        else caltConfig.cambios[clave] = id;
      }

      /* ---------- Colores ---------- */

      function caltTextoSobre(hex){
        const v = parseInt(String(hex).slice(1), 16);
        const luz = (0.299 * (v >> 16 & 255) + 0.587 * (v >> 8 & 255) + 0.114 * (v & 255)) / 255;
        return luz > 0.62 ? '#0b2340' : '#ffffff';
      }

      // Los colores van en una hoja de estilos propia: así se cambian al instante sin volver a pintar el calendario
      // (y el selector de color no se cierra mientras se arrastra).
      function caltPintarColores(){
        let estilo = document.getElementById('calt-estilos');
        if(!estilo){
          estilo = document.createElement('style');
          estilo.id = 'calt-estilos';
          document.head.appendChild(estilo);
        }
        const raiz = `.calt-inicio,.calt-pop{--calt-festivo:${caltConfig.colores.festivo};--calt-carnaval:${caltConfig.colores.carnaval}}`;
        estilo.textContent = raiz + caltConfig.personas.map(p=>`[data-persona="${p.id}"]{--c:${p.color};--t:${caltTextoSobre(p.color)}}`).join('');
      }

      /* ---------- Pintar ---------- */

      function caltPintarHoy(){
        const hoy = caltHoy();
        const persona = caltEfectiva(hoy);
        const base = caltBase(hoy);
        let t = caltMartesDe(hoy);
        let entrega = caltEntrega(t);
        const hoyEntrega = entrega === hoy;
        if(entrega <= hoy){ t += 7; entrega = caltEntrega(t); }
        const k = caltSemana(entrega);
        const recibe = caltPersonaSemana(k);
        const entrega0 = caltPersonaSemana(k - 1);
        const corrida = entrega !== t ? ` (el ${caltTexto(t)} es ${caltMotivo(t)})` : '';
        document.getElementById('calt-hoy-resumen').innerHTML =
          `<span class="calt-punto" data-persona="${persona.id}" aria-hidden="true"></span>` +
          `<span>Hoy, ${htmlEscape(caltTexto(hoy))}: de turno <strong>${htmlEscape(persona.nombre)}</strong>` +
          (persona.id !== base.id ? ` <span class="muted">(cambio puntual; por rotación le toca a ${htmlEscape(base.nombre)})</span>` : '') +
          (hoyEntrega ? `. Hoy se entrega el turno: ${htmlEscape(caltPersonaSemana(caltSemana(hoy) - 1).nombre)} → ${htmlEscape(caltBase(hoy).nombre)}` : '') +
          `. Próxima entrega: <strong>${htmlEscape(caltTexto(entrega))}</strong>${htmlEscape(corrida)}, ${htmlEscape(entrega0.nombre)} → ${htmlEscape(recibe.nombre)}.</span>`;
      }

      function caltPintarLeyenda(){
        const personas = caltConfig.personas.map(p=>
          `<label class="calt-chip" data-persona="${p.id}" title="Cambiar el color de ${htmlEscape(p.nombre)}"><input type="color" class="calt-color" data-color-persona="${p.id}" value="${p.color}" aria-label="Color de ${htmlEscape(p.nombre)}"><span class="calt-chip-nombre">${htmlEscape(p.nombre)}</span></label>`).join('');
        const marcas =
          `<label class="calt-chip" title="Cambiar el color de los festivos"><input type="color" class="calt-color" data-color-tipo="festivo" value="${caltConfig.colores.festivo}" aria-label="Color de los festivos"><span class="calt-marca-muestra festivo" aria-hidden="true"></span>Festivo</label>` +
          `<label class="calt-chip" title="Cambiar el color del Carnaval"><input type="color" class="calt-color" data-color-tipo="carnaval" value="${caltConfig.colores.carnaval}" aria-label="Color del Carnaval de Barranquilla"><span class="calt-marca-muestra carnaval" aria-hidden="true"></span>Carnaval de Barranquilla</label>` +
          '<span class="calt-chip calt-chip-fijo"><span class="calt-ent-muestra" aria-hidden="true">⇄</span>Entrega de turno</span>' +
          '<span class="calt-chip calt-chip-fijo"><span class="calt-cambio-muestra" aria-hidden="true"></span>Cambio puntual</span>';
        document.getElementById('calt-leyenda').innerHTML = personas + marcas;
      }

      // Resumen del año por persona: días de turno, festivos y días de Carnaval que le tocan
      // (con los cambios puntuales ya aplicados).
      function caltPintarResumen(){
        const contenedor = document.getElementById('calt-resumen-personas');
        if(!contenedor) return;
        const y = caltAnio;
        const {festivos, carnaval} = caltCalendarioAnio(y);
        const datos = new Map(caltConfig.personas.map(p=>[p.id, {dias:0, festivos:[], carnaval:[]}]));
        const desde = caltDia(y, 1, 1);
        const hasta = caltDia(y + 1, 1, 1);
        for(let n = desde; n < hasta; n++){
          const d = datos.get(caltEfectiva(n).id);
          d.dias++;
          if(festivos.has(n)) d.festivos.push(n);
          if(carnaval.has(n)) d.carnaval.push(n);
        }
        const corto = n=>{
          const p = caltPartes(n);
          return `${CALT_DIAS[p.dow].slice(0, 3)} ${p.d} ${CALT_MESES[p.m - 1].slice(0, 3).toLowerCase()}`;
        };
        const plural = (n, uno, varios)=>`${n} ${n === 1 ? uno : varios}`;
        // Conserva abiertas las listas que el usuario abrió.
        const abiertas = new Set([...contenedor.querySelectorAll('details[open]')].map(d=>d.dataset.persona));
        document.getElementById('calt-resumen-titulo').textContent = `Resumen de ${y} por persona`;
        // Línea corta que se ve con el resumen plegado.
        const mini = document.getElementById('calt-resumen-mini');
        if(mini) mini.textContent = caltConfig.personas.map(p=>{
          const d = datos.get(p.id);
          return `${p.nombre}: ${plural(d.dias, 'día', 'días')}, ${plural(d.festivos.length, 'festivo', 'festivos')}`;
        }).join(' · ');
        contenedor.innerHTML = caltConfig.personas.map(p=>{
          const d = datos.get(p.id);
          const items = [
            ...d.festivos.map(n=>`<li><span class="calt-marca-muestra festivo" aria-hidden="true"></span><span>${htmlEscape(corto(n))} · ${htmlEscape(festivos.get(n).nombre)}</span></li>`),
            ...d.carnaval.map(n=>`<li><span class="calt-marca-muestra carnaval" aria-hidden="true"></span><span>${htmlEscape(corto(n))} · ${htmlEscape(carnaval.get(n))}</span></li>`)
          ];
          return `<article class="calt-resumen-persona" data-persona="${p.id}">` +
            `<div class="calt-resumen-nombre"><span class="calt-punto" aria-hidden="true"></span>${htmlEscape(p.nombre)}</div>` +
            '<dl class="calt-resumen-cifras">' +
            `<div><dt>Días de turno</dt><dd>${d.dias}</dd></div>` +
            `<div><dt>Festivos</dt><dd>${d.festivos.length}</dd></div>` +
            `<div><dt>Días de Carnaval</dt><dd>${d.carnaval.length}</dd></div>` +
            '</dl>' +
            (items.length
              ? `<details data-persona="${p.id}"${abiertas.has(p.id) ? ' open' : ''}><summary>Ver cuáles</summary><ul class="calt-notas calt-resumen-lista">${items.join('')}</ul></details>`
              : '<div class="muted calt-resumen-nada">No le toca ningún festivo.</div>') +
            '</article>';
        }).join('');
        const diasFestivos = festivos.size;
        document.getElementById('calt-resumen-total').textContent =
          `En ${y} hay ${hasta - desde} días, ${plural(diasFestivos, 'festivo', 'festivos')} y ${plural(carnaval.size, 'día', 'días')} de Carnaval (de sábado a martes). Los conteos ya incluyen los cambios puntuales.`;
      }

      function caltPintarMeses(){
        const y = caltAnio;
        const hoy = caltHoy();
        const {festivos, carnaval} = caltCalendarioAnio(y);
        let html = '';
        for(let m = 1; m <= 12; m++){
          const primero = caltDia(y, m, 1);
          const total = caltDia(m === 12 ? y + 1 : y, m === 12 ? 1 : m + 1, 1) - primero;
          let celdas = CALT_DIAS_CORTOS.map(d=>`<div class="calt-dsem" aria-hidden="true">${d}</div>`).join('') + '<div class="calt-vacio"></div>'.repeat((caltPartes(primero).dow + 6) % 7);
          const notas = [];
          for(let n = primero; n < primero + total; n++){
            const persona = caltEfectiva(n);
            const base = caltBase(n);
            const festivo = festivos.get(n);
            const fiesta = carnaval.get(n);
            const entrega = caltEsEntrega(n);
            const cambio = persona.id !== base.id;
            const clases = (festivo ? ' festivo' : '') + (fiesta ? ' carnaval' : '') + (entrega ? ' entrega' : '') + (cambio ? ' cambio' : '') + (n === hoy ? ' hoy' : '') + (n === caltIntercambio ? ' origen' : '');
            const partes = [caltTexto(n, true), `De turno: ${persona.nombre}` + (cambio ? ` (cambio puntual; por rotación: ${base.nombre})` : '')];
            if(festivo) partes.push(`Festivo: ${festivo.nombre}`);
            if(fiesta) partes.push(`${fiesta} (Barranquilla)`);
            if(entrega){
              const k = caltSemana(n);
              partes.push(`Entrega de turno: ${caltPersonaSemana(k - 1).nombre} → ${caltPersonaSemana(k).nombre}`);
            }
            const titulo = partes.join(' · ');
            celdas += `<button type="button" class="calt-dia${clases}" data-dia="${n}" data-persona="${persona.id}" title="${htmlEscape(titulo)}" aria-label="${htmlEscape(titulo)}"><span class="calt-num">${caltPartes(n).d}</span>${entrega ? '<span class="calt-ent" aria-hidden="true">⇄</span>' : ''}</button>`;
            if(festivo) notas.push(`<li><span class="calt-marca-muestra festivo" aria-hidden="true"></span><span><strong>${caltPartes(n).d}</strong> · ${htmlEscape(festivo.nombre)}${festivo.original !== null ? ` <span class="muted">(del ${caltPartes(festivo.original).d})</span>` : ''}</span></li>`);
            if(entrega && caltPartes(n).dow !== 2){
              const t = caltMartesDe(n);
              notas.push(`<li><span class="calt-ent-muestra" aria-hidden="true">⇄</span><span><strong>${caltPartes(n).d}</strong> · entrega el ${CALT_DIAS[caltPartes(n).dow]}: el martes ${caltPartes(t).d} es ${htmlEscape(caltMotivo(t))}</span></li>`);
            }
          }
          const diasCarnaval = [...carnaval.keys()].filter(n=>caltPartes(n).m === m);
          if(diasCarnaval.length) notas.push(`<li><span class="calt-marca-muestra carnaval" aria-hidden="true"></span><span><strong>${diasCarnaval.map(n=>caltPartes(n).d).join(', ')}</strong> · Carnaval de Barranquilla</span></li>`);
          notas.sort((a, b)=>Number((/<strong>(\d+)/.exec(a) || [0, 0])[1]) - Number((/<strong>(\d+)/.exec(b) || [0, 0])[1]));
          html += `<section class="calt-mes${caltPartes(hoy).y === y && caltPartes(hoy).m === m ? ' actual' : ''}" aria-label="${CALT_MESES[m - 1]} ${y}"><h3>${CALT_MESES[m - 1]}</h3><div class="calt-grid">${celdas}</div>${notas.length ? `<ul class="calt-notas">${notas.join('')}</ul>` : ''}</section>`;
        }
        document.getElementById('calt-meses').innerHTML = html;
        document.getElementById('calt-meses').classList.toggle('eligiendo', caltIntercambio !== null);
      }

      function caltPintarCambios(){
        const lista = Object.entries(caltConfig.cambios).map(([clave, id])=>({clave, n:caltDesdeClave(clave), persona:caltPersona(id)}))
          .filter(c=>c.persona && c.n !== null).sort((a, b)=>a.n - b.n);
        const delAnio = lista.filter(c=>caltPartes(c.n).y === caltAnio);
        const otros = lista.length - delAnio.length;
        document.getElementById('calt-num-cambios').textContent = `${delAnio.length} en ${caltAnio}`;
        document.getElementById('calt-cambios').innerHTML = (delAnio.length
          ? '<ul class="calt-lista-cambios">' + delAnio.map(c=>`<li><span class="calt-punto" data-persona="${c.persona.id}" aria-hidden="true"></span><span>${htmlEscape(caltTexto(c.n))}: ${htmlEscape(caltBase(c.n).nombre)} → <strong>${htmlEscape(c.persona.nombre)}</strong></span><button type="button" class="calt-quitar" data-quitar-cambio="${c.clave}" aria-label="Quitar el cambio del ${htmlEscape(caltTexto(c.n))}">Quitar</button></li>`).join('') + '</ul>' +
            `<button type="button" class="btn calt-boton-suave" id="calt-quitar-todos">Quitar los ${delAnio.length} cambios de ${caltAnio}</button>`
          : `<p class="muted calt-sin-cambios">En ${caltAnio} todo sigue la rotación general.</p>`) +
          (otros ? `<p class="muted calt-sin-cambios">Hay ${otros} ${otros === 1 ? 'cambio' : 'cambios'} en otros años.</p>` : '');
      }

      function caltPintarAjustes(){
        const personas = caltConfig.personas;
        document.getElementById('calt-personas').innerHTML = personas.map((p, i)=>
          `<div class="calt-persona-fila"><span class="calt-orden">${i + 1}</span>` +
          `<input type="text" class="calt-nombre" data-nombre-persona="${p.id}" value="${htmlEscape(p.nombre)}" maxlength="40" autocomplete="off" aria-label="Nombre de la persona ${i + 1}" />` +
          `<input type="color" class="calt-color calt-color-grande" data-color-persona="${p.id}" value="${p.color}" aria-label="Color de ${htmlEscape(p.nombre)}" />` +
          (personas.length > 1 ? `<button type="button" class="calt-quitar" data-quitar-persona="${p.id}" aria-label="Quitar a ${htmlEscape(p.nombre)}">✕</button>` : '') + '</div>').join('');
        document.getElementById('calt-ancla-fecha').value = caltConfig.ancla.fecha;
        document.getElementById('calt-ancla-persona').innerHTML = personas.map(p=>`<option value="${p.id}"${p.id === caltConfig.ancla.persona ? ' selected' : ''}>${htmlEscape(p.nombre)}</option>`).join('');
      }

      function caltPintarModo(aviso){
        const modo = document.getElementById('calt-modo');
        if(caltIntercambio === null){ modo.hidden = true; modo.innerHTML = ''; return; }
        const p = caltEfectiva(caltIntercambio);
        modo.hidden = false;
        modo.innerHTML = `<span>Intercambio: elige en el calendario el día que quieres cambiar con el <strong>${htmlEscape(caltTexto(caltIntercambio, true))}</strong> (${htmlEscape(p.nombre)}).${aviso ? ` <strong class="calt-modo-aviso">${htmlEscape(aviso)}</strong>` : ''}</span><button type="button" class="btn calt-boton-suave" id="calt-cancelar-intercambio">Cancelar</button>`;
      }

      // Todo menos la lista de personas (para no perder lo que se está escribiendo en ella).
      function caltPintar(){
        document.getElementById('calt-anio-texto').textContent = caltAnio;
        caltPintarColores();
        caltPintarHoy();
        caltPintarLeyenda();
        caltPintarResumen();
        caltPintarMeses();
        caltPintarCambios();
        caltPintarModo();
      }

      /* ---------- Ventana del día ---------- */

      function caltCerrarDia(){
        const pop = document.getElementById('calt-pop');
        if(pop) pop.hidden = true;
        caltPopDia = null;
      }

      function caltAbrirDia(boton){
        const n = Number(boton.dataset.dia);
        const pop = document.getElementById('calt-pop');
        const persona = caltEfectiva(n);
        const base = caltBase(n);
        const festivo = caltFestivo(n);
        const fiesta = caltCarnaval(n);
        const cambio = persona.id !== base.id;
        let entrega = '';
        if(caltEsEntrega(n)){
          const k = caltSemana(n);
          const t = caltMartesDe(n);
          entrega = `<div class="calt-pop-linea"><span class="calt-ent-muestra" aria-hidden="true">⇄</span><span>Entrega de turno: ${htmlEscape(caltPersonaSemana(k - 1).nombre)} → <strong>${htmlEscape(caltPersonaSemana(k).nombre)}</strong>${t !== n ? ` (el martes ${caltPartes(t).d} es ${htmlEscape(caltMotivo(t))})` : ''}</span></div>`;
        }else if(caltPartes(n).dow === 2){
          entrega = `<div class="calt-pop-linea muted">Este martes no se entrega el turno: es ${htmlEscape(caltMotivo(n))}. Se entrega el ${htmlEscape(caltTexto(caltEntrega(n)))}.</div>`;
        }
        pop.innerHTML =
          `<div class="calt-pop-titulo">${htmlEscape(caltTexto(n, true))}</div>` +
          (festivo ? `<div class="calt-pop-linea"><span class="calt-marca-muestra festivo" aria-hidden="true"></span><span>Festivo: ${htmlEscape(festivo.nombre)}${festivo.original !== null ? ` (cae el ${htmlEscape(caltTexto(festivo.original))} y se corre al lunes)` : ''}</span></div>` : '') +
          (fiesta ? `<div class="calt-pop-linea"><span class="calt-marca-muestra carnaval" aria-hidden="true"></span><span>${htmlEscape(fiesta)} (Barranquilla)</span></div>` : '') +
          `<div class="calt-pop-linea"><span class="calt-punto" data-persona="${persona.id}" aria-hidden="true"></span><span>De turno: <strong>${htmlEscape(persona.nombre)}</strong>${cambio ? ` · cambio puntual (por rotación le toca a ${htmlEscape(base.nombre)})` : ''}</span></div>` +
          entrega +
          '<div class="calt-pop-acciones">' +
          caltConfig.personas.filter(p=>p.id !== persona.id).map(p=>`<button type="button" class="btn calt-boton-suave" data-accion="asignar" data-persona-destino="${p.id}">Pasar este día a ${htmlEscape(p.nombre)}</button>`).join('') +
          (caltConfig.personas.length > 1 ? '<button type="button" class="btn calt-boton-suave" data-accion="intercambiar">Intercambiar con otro día…</button>' : '') +
          (cambio ? `<button type="button" class="btn calt-boton-suave" data-accion="quitar">Volver a la rotación (${htmlEscape(base.nombre)})</button>` : '') +
          '</div><div class="muted calt-pop-nota">Estos cambios son solo de este día: la rotación general no se mueve.</div>';
        caltPopDia = n;
        pop.hidden = false;
        const r = boton.getBoundingClientRect();
        const ancho = Math.min(330, window.innerWidth - 16);
        pop.style.width = ancho + 'px';
        pop.style.left = Math.max(8, Math.min(r.left + r.width / 2 - ancho / 2, window.innerWidth - ancho - 8)) + 'px';
        const alto = pop.offsetHeight;
        const abajo = r.bottom + 8 + alto <= window.innerHeight || r.top < alto + 16;
        pop.style.top = (abajo ? r.bottom + 8 : r.top - alto - 8) + 'px';
        const primero = pop.querySelector('button');
        if(primero) primero.focus({preventScroll:true});
      }

      function caltEnfocarDia(n){
        const celda = document.querySelector(`#calt-meses .calt-dia[data-dia="${n}"]`);
        if(celda) celda.focus({preventScroll:true});
      }

      function caltCompletarIntercambio(n){
        const origen = caltIntercambio;
        if(n === origen){ caltIntercambio = null; caltPintar(); return; }
        const a = caltEfectiva(origen);
        const b = caltEfectiva(n);
        if(a.id === b.id){ caltPintarModo(`Ese día también es de ${a.nombre}: elige un día de otra persona.`); return; }
        caltAsignar(origen, b.id);
        caltAsignar(n, a.id);
        caltIntercambio = null;
        caltGuardar();
        caltPintar();
        flash(document.getElementById('calt-estado'), `Intercambiados: ${caltTexto(origen)} queda para ${b.nombre} y ${caltTexto(n)} para ${a.nombre}.`, 'ok');
        caltEnfocarDia(n);
      }

      /* ---------- Arranque ---------- */

      function caltIniciar(){
        const raiz = document.getElementById('empty-state');
        if(!raiz || !document.getElementById('calt-meses')) return;
        caltCargar();

        const pop = document.createElement('div');
        pop.className = 'calt-pop';
        pop.id = 'calt-pop';
        pop.setAttribute('role', 'dialog');
        pop.setAttribute('aria-label', 'Turno del día');
        pop.hidden = true;
        document.body.appendChild(pop);

        // El aviso del intercambio y los mensajes van flotando abajo: no mueven el calendario
        // y siguen a la vista mientras se busca el otro día en otro mes.
        const flotante = document.createElement('div');
        flotante.className = 'calt-flotante';
        flotante.appendChild(document.getElementById('calt-modo'));
        flotante.appendChild(document.getElementById('calt-estado'));
        document.body.appendChild(flotante);
        flotante.addEventListener('click', event=>{
          if(!event.target.closest('#calt-cancelar-intercambio')) return;
          event.stopPropagation();
          const n = caltIntercambio;
          caltIntercambio = null;
          caltPintar();
          if(n !== null) caltEnfocarDia(n);
        });

        // Botón «Calendario de turnos» arriba del menú: queda marcado mientras se ve esta pantalla.
        const botonMenu = document.getElementById('btn-calendario');
        const marcarMenu = ()=>{
          if(!botonMenu) return;
          botonMenu.classList.toggle('active', !raiz.hidden);
          if(raiz.hidden) botonMenu.removeAttribute('aria-current');
          else botonMenu.setAttribute('aria-current', 'page');
        };
        marcarMenu();

        // Al abrir una herramienta se cierra todo lo flotante; al volver, se repinta (por si cambió el día).
        new MutationObserver(()=>{
          marcarMenu();
          flotante.hidden = raiz.hidden;
          if(raiz.hidden){
            caltCerrarDia();
            if(caltIntercambio !== null){ caltIntercambio = null; caltPintarModo(); }
          }else{
            caltPintar();
          }
        }).observe(raiz, {attributes:true, attributeFilter:['hidden']});
        flotante.hidden = raiz.hidden;

        document.getElementById('calt-anterior').addEventListener('click', ()=>{ caltAnio--; caltCerrarDia(); caltPintar(); });
        document.getElementById('calt-siguiente').addEventListener('click', ()=>{ caltAnio++; caltCerrarDia(); caltPintar(); });
        document.getElementById('calt-ir-hoy').addEventListener('click', ()=>{
          caltAnio = caltPartes(caltHoy()).y;
          caltCerrarDia();
          caltPintar();
          const celda = document.querySelector('#calt-meses .calt-dia.hoy');
          if(celda){ celda.scrollIntoView({block:'center', behavior:'smooth'}); celda.focus({preventScroll:true}); }
        });

        document.getElementById('calt-meses').addEventListener('click', event=>{
          const boton = event.target.closest('.calt-dia');
          if(!boton) return;
          event.stopPropagation();
          if(caltIntercambio !== null){ caltCompletarIntercambio(Number(boton.dataset.dia)); return; }
          if(caltPopDia === Number(boton.dataset.dia) && !pop.hidden){ caltCerrarDia(); return; }
          caltAbrirDia(boton);
        });

        pop.addEventListener('click', event=>{
          event.stopPropagation();
          const boton = event.target.closest('[data-accion]');
          if(!boton || caltPopDia === null) return;
          const n = caltPopDia;
          const accion = boton.dataset.accion;
          caltCerrarDia();
          if(accion === 'intercambiar'){
            caltIntercambio = n;
            caltPintar();
            return;
          }
          if(accion === 'asignar') caltAsignar(n, boton.dataset.personaDestino);
          if(accion === 'quitar') delete caltConfig.cambios[caltClave(n)];
          caltGuardar();
          caltPintar();
          caltEnfocarDia(n);
        });

        document.addEventListener('click', event=>{ if(!pop.hidden && !pop.contains(event.target)) caltCerrarDia(); });
        document.addEventListener('keydown', event=>{
          if(event.key !== 'Escape') return;
          if(!pop.hidden){ const n = caltPopDia; caltCerrarDia(); if(n !== null) caltEnfocarDia(n); return; }
          if(caltIntercambio !== null){ const n = caltIntercambio; caltIntercambio = null; caltPintar(); caltEnfocarDia(n); }
        });
        window.addEventListener('scroll', ()=>{ if(!pop.hidden) caltCerrarDia(); }, true);
        window.addEventListener('resize', ()=>{ if(!pop.hidden) caltCerrarDia(); });

        raiz.addEventListener('click', event=>{
          if(event.target.closest('#calt-quitar-todos')){
            const delAnio = Object.keys(caltConfig.cambios).filter(clave=>clave.startsWith(caltAnio + '-'));
            if(!window.confirm(`¿Quitar los ${delAnio.length} cambios de ${caltAnio}? Esos días vuelven a la rotación general.`)) return;
            delAnio.forEach(clave=>delete caltConfig.cambios[clave]);
            caltGuardar();
            caltPintar();
            return;
          }
          const quitarCambio = event.target.closest('[data-quitar-cambio]');
          if(quitarCambio){
            delete caltConfig.cambios[quitarCambio.dataset.quitarCambio];
            caltGuardar();
            caltPintar();
            return;
          }
          const quitarPersona = event.target.closest('[data-quitar-persona]');
          if(quitarPersona){
            const p = caltPersona(quitarPersona.dataset.quitarPersona);
            if(!p || caltConfig.personas.length < 2) return;
            if(!window.confirm(`¿Quitar a ${p.nombre}? La rotación queda solo con ${caltConfig.personas.filter(x=>x.id !== p.id).map(x=>x.nombre).join(', ')} y se borran sus cambios puntuales.`)) return;
            caltConfig = caltNormalizar({...caltConfig, personas:caltConfig.personas.filter(x=>x.id !== p.id)});
            caltGuardar();
            caltPintarAjustes();
            caltPintar();
          }
        });

        // Colores: se aplican al instante; los conteos y la lista se actualizan al soltar el selector.
        raiz.addEventListener('input', event=>{
          const el = event.target;
          if(el.dataset.colorPersona){
            const p = caltPersona(el.dataset.colorPersona);
            if(p && caltColor(el.value)){ p.color = el.value.toLowerCase(); caltPintarColores(); caltGuardar(); }
          }else if(el.dataset.colorTipo){
            if(caltColor(el.value)){ caltConfig.colores[el.dataset.colorTipo] = el.value.toLowerCase(); caltPintarColores(); caltGuardar(); }
          }else if(el.dataset.nombrePersona){
            const p = caltPersona(el.dataset.nombrePersona);
            if(p && el.value.trim()){ p.nombre = el.value.trim().slice(0, 40); caltGuardar(); caltPintar(); }
          }
        });
        raiz.addEventListener('change', event=>{
          const el = event.target;
          if(el.dataset.colorPersona || el.dataset.colorTipo){
            // Mismo color en las dos muestras (leyenda y ajustes).
            raiz.querySelectorAll(el.dataset.colorPersona ? `[data-color-persona="${el.dataset.colorPersona}"]` : `[data-color-tipo="${el.dataset.colorTipo}"]`).forEach(otro=>{ if(otro !== el) otro.value = el.value; });
          }else if(el.dataset.nombrePersona && !el.value.trim()){
            const p = caltPersona(el.dataset.nombrePersona);
            if(p) el.value = p.nombre;
          }
        });

        document.getElementById('calt-agregar-persona').addEventListener('click', ()=>{
          const usados = new Set(caltConfig.personas.map(p=>p.color));
          const paleta = ['#16a34a', '#f97316', '#0ea5e9', '#a855f7', '#64748b', '#ca8a04'];
          caltConfig.personas.push({id:'p' + Date.now().toString(36), nombre:`PERSONA ${caltConfig.personas.length + 1}`, color:paleta.find(c=>!usados.has(c)) || '#64748b'});
          caltGuardar();
          caltPintarAjustes();
          caltPintar();
          const campos = document.querySelectorAll('#calt-personas .calt-nombre');
          if(campos.length){ campos[campos.length - 1].focus(); campos[campos.length - 1].select(); }
        });

        document.getElementById('calt-ancla-fecha').addEventListener('change', event=>{
          const n = caltDesdeClave(event.target.value);
          if(n === null){ event.target.value = caltConfig.ancla.fecha; return; }
          const martes = caltMartesDe(n);
          caltConfig.ancla.fecha = caltClave(martes);
          event.target.value = caltConfig.ancla.fecha;
          caltGuardar();
          caltPintar();
          document.getElementById('calt-ajustes-estado').textContent = martes !== n ? `La rotación se cuenta por martes: quedó el ${caltTexto(martes, true)}.` : '';
        });
        document.getElementById('calt-ancla-persona').addEventListener('change', event=>{
          caltConfig.ancla.persona = event.target.value;
          caltGuardar();
          caltPintar();
        });

        document.getElementById('calt-exportar').addEventListener('click', ()=>{
          downloadBlob(new Blob([JSON.stringify(caltConfig, null, 2)], {type:'application/json'}), 'calendario_turnos.json');
          flash(document.getElementById('calt-ajustes-estado'), 'Descargado: calendario_turnos.json. Pásalo a la otra persona para que lo importe.', 'ok');
        });
        const importar = document.getElementById('calt-importar');
        importar.addEventListener('change', async ()=>{
          const archivo = importar.files && importar.files[0];
          importar.value = '';
          if(!archivo) return;
          const estado = document.getElementById('calt-ajustes-estado');
          try{
            const datos = JSON.parse(await archivo.text());
            if(!datos || !Array.isArray(datos.personas)) throw new Error('no es un archivo del calendario de turnos.');
            if(!window.confirm('¿Reemplazar las personas, colores y cambios de este navegador con los del archivo?')) return;
            caltConfig = caltNormalizar(datos);
            caltGuardar();
            caltPintarAjustes();
            caltPintar();
            flash(estado, `Importado: ${archivo.name}.`, 'ok');
          }catch(e){
            flash(estado, 'No se pudo importar: ' + e.message, 'error');
          }
        });
        document.getElementById('calt-restablecer').addEventListener('click', ()=>{
          if(!window.confirm('¿Volver a los valores del Excel (JUAN y ALAN, sus colores y el martes 05/01/2027)? Se borran los cambios puntuales.')) return;
          caltConfig = caltNormalizar(null);
          caltGuardar();
          caltPintarAjustes();
          caltPintar();
        });

        // El nombre del portal (arriba a la izquierda) vuelve a esta pantalla.
        const marca = document.getElementById('main-brand');
        if(marca && typeof selectTool === 'function'){
          marca.classList.add('calt-volver');
          marca.setAttribute('role', 'button');
          marca.setAttribute('tabindex', '0');
          marca.title = 'Volver al calendario de turnos';
          const volver = ()=>selectTool(null);
          marca.addEventListener('click', volver);
          marca.addEventListener('keydown', event=>{ if(event.key === 'Enter' || event.key === ' '){ event.preventDefault(); volver(); } });
        }

        // El resumen por persona se pliega y despliega; este navegador recuerda cómo se dejó.
        const resumen = document.getElementById('calt-resumen');
        if(resumen){
          try{ if(localStorage.getItem(CALT_CLAVE + '_resumen') === 'cerrado') resumen.open = false; }catch(e){}
          resumen.addEventListener('toggle', ()=>{
            try{ localStorage.setItem(CALT_CLAVE + '_resumen', resumen.open ? 'abierto' : 'cerrado'); }catch(e){}
          });
        }

        caltPintarAjustes();
        caltPintar();
      }

      caltIniciar();
