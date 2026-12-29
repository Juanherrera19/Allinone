// Pantalla de inicio: la fecha de hoy y quién está de turno esta semana (solo informativa).
// El turno sale del calendario (calendario-turnos.js), con los cambios puntuales y la opción Normal o Justa.
// Debe cargarse después de calendario-turnos.js y todo-list.js.

      let inicioDia = null;   // día que se está mostrando, para actualizar la pantalla al cambiar de fecha

      // Días de esta semana de turno, desde hoy, que por un cambio puntual hace otra persona.
      function inicioCambios(hoy, fin){
        const tramos = [];
        for(let n = hoy; n <= fin; n++){
          const persona = caltEfectiva(n);
          if(persona.id === caltBase(n).id) continue;
          const ultimo = tramos[tramos.length - 1];
          if(ultimo && ultimo.hasta === n - 1 && ultimo.persona.id === persona.id) ultimo.hasta = n;
          else tramos.push({desde:n, hasta:n, persona});
        }
        return tramos.map(t=>{
          const dias = t.desde === t.hasta ? (t.desde === hoy ? 'Hoy' : `El ${caltTexto(t.desde)}`)
            : `${t.desde === hoy ? 'Desde hoy' : `Del ${caltTexto(t.desde)}`} ${t.desde === hoy ? 'hasta el' : 'al'} ${caltTexto(t.hasta)}`;
          return `<li>${htmlEscape(dias)} cubre <strong>${htmlEscape(t.persona.nombre)}</strong></li>`;
        }).join('');
      }

      function inicioPintar(){
        const turno = document.getElementById('inicio-turno');
        if(!turno || !caltConfig) return;
        const hoy = caltHoy();
        inicioDia = hoy;
        const p = caltPartes(hoy);
        document.getElementById('inicio-dia').textContent = CALT_DIAS[p.dow];
        document.getElementById('inicio-fecha').textContent = `${p.d} de ${CALT_MESES[p.m - 1].toLowerCase()} de ${p.y}`;

        const persona = caltBase(hoy);
        let entrega = hoy + 1;
        while(!caltEsEntrega(entrega) && entrega < hoy + 60) entrega++;
        const hayEntrega = caltEsEntrega(entrega);   // con una sola persona en la rotación nunca hay entrega
        const cambios = inicioCambios(hoy, hayEntrega ? entrega - 1 : hoy + 6);
        turno.innerHTML =
          '<div class="inicio-turno-titulo">De turno esta semana</div>' +
          `<div class="inicio-persona" data-persona="${persona.id}">${htmlEscape(persona.nombre)}</div>` +
          (hayEntrega ? `<div class="inicio-entrega">Entrega el ${htmlEscape(caltTexto(entrega))} a ${htmlEscape(caltBase(entrega).nombre)}</div>` : '') +
          (cambios ? `<ul class="inicio-cambios">${cambios}</ul>` : '');
      }

      function inicioIniciar(){
        // El nombre del portal (arriba a la izquierda) vuelve a esta pantalla desde cualquier herramienta.
        const marca = document.getElementById('main-brand');
        if(marca){
          marca.classList.add('inicio-volver');
          marca.setAttribute('role', 'button');
          marca.setAttribute('tabindex', '0');
          marca.title = 'Volver al inicio';
          const volver = ()=>selectTool(null);
          marca.addEventListener('click', volver);
          marca.addEventListener('keydown', event=>{ if(event.key === 'Enter' || event.key === ' '){ event.preventDefault(); volver(); } });
        }

        // Si el portal se queda abierto de un día para otro, la fecha, el turno y el to do list pasan solos al día nuevo.
        const revisarDia = ()=>{
          if(document.hidden || caltHoy() === inicioDia) return;
          inicioPintar();
          todoPintar();
        };
        document.addEventListener('visibilitychange', revisarDia);
        setInterval(revisarDia, 60000);

        inicioPintar();
      }

      inicioIniciar();
