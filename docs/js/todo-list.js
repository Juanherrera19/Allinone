// To do list: lo que hay que hacer cada día, para ir chuleando lo que ya está hecho.
// Lo marcado se guarda en este navegador junto con la fecha: al día siguiente la lista empieza vacía sola.
// Usa las fechas de calendario-turnos.js (caltHoy, caltClave, caltTexto), así que debe cargarse después.

      const TODO_CLAVE = 'todo_list';

      // Cada grupo va separado del siguiente por una línea. Para agregar una tarea, ponle un id nuevo;
      // si solo cambias el texto, deja el mismo id para no perder lo marcado ese día.
      // «empresa» es opcional: se muestra después del texto, en negrita y entre paréntesis.
      const TODO_GRUPOS = [
        [
          {id:'sinu-9', texto:'Sinu 9', empresa:'INFRAES'},
          {id:'indicadores', texto:'Indicadores'},
          {id:'foto-resumen', texto:'Foto Resumen de Operación'},
          {id:'nominacion-atk-cne', texto:'Nominación ATK-CNE'},
          {id:'registro-operativo-geam', texto:'Registro Operativo', empresa:'GEAM'},
          {id:'registro-operativo-atk', texto:'Registro Operativo', empresa:'ATK'},
          {id:'contratos-venta', texto:'Ejecución Contratos Venta'},
          {id:'contratos-compras', texto:'Ejecución Contratos Compras'},
          {id:'cuenta-balance', texto:'Cuenta de Balance', empresa:'INFRAES'},
          {id:'precio-bolsa', texto:'Precio Bolsa'}
        ],
        [
          {id:'sinu-medio-dia', texto:'Sinu Medio Día', empresa:'INFRAES'}
        ],
        [
          {id:'despacho', texto:'Despacho'},
          {id:'nominacion-geam', texto:'Nominación', empresa:'GEAM'},
          {id:'nominacion-atk', texto:'Nominación', empresa:'ATK'},
          {id:'diario-geam', texto:'Diario', empresa:'GEAM'},
          {id:'diario-atk', texto:'Diario', empresa:'ATK'}
        ]
      ];

      let todoHechas = {fecha:'', ids:[]};

      // Lo marcado hoy. Si lo guardado es de otro día, la lista empieza vacía.
      function todoLeer(){
        const hoy = caltClave(caltHoy());
        try{
          const guardado = JSON.parse(localStorage.getItem(TODO_CLAVE) || 'null');
          if(guardado && guardado.fecha === hoy && Array.isArray(guardado.ids)) todoHechas = guardado;
        }catch(e){}   // sin almacenamiento, sigue con lo que hay en memoria
        if(todoHechas.fecha !== hoy) todoHechas = {fecha:hoy, ids:[]};
        return todoHechas;
      }

      function todoGuardar(ids){
        todoHechas = {fecha:caltClave(caltHoy()), ids};
        try{ localStorage.setItem(TODO_CLAVE, JSON.stringify(todoHechas)); }catch(e){}
        todoPintar();
      }

      function todoMarcar(id, hecha){
        const ids = todoLeer().ids.filter(otro=>otro !== id);
        todoGuardar(hecha ? [...ids, id] : ids);
      }

      function todoPintar(){
        const casillas = [...document.querySelectorAll('#todo-lista input[data-todo]')];
        if(!casillas.length) return;
        const hechas = new Set(todoLeer().ids);
        casillas.forEach(casilla=>{
          casilla.checked = hechas.has(casilla.dataset.todo);
          casilla.closest('.todo-item').classList.toggle('hecha', casilla.checked);
        });
        const listas = casillas.filter(casilla=>casilla.checked).length;
        const fecha = caltTexto(caltHoy());
        document.getElementById('todo-fecha').textContent = fecha[0].toUpperCase() + fecha.slice(1);
        const avance = document.getElementById('todo-avance');
        avance.textContent = listas === casillas.length ? 'Todo listo' : `${listas} de ${casillas.length}`;
        avance.classList.toggle('completo', listas === casillas.length);
        document.getElementById('todo-limpiar').disabled = !listas;
      }

      function todoIniciar(){
        const lista = document.getElementById('todo-lista');
        if(!lista) return;
        lista.innerHTML = TODO_GRUPOS.map(grupo=>
          '<ul class="todo-grupo">' + grupo.map(tarea=>
            `<li><label class="todo-item"><input type="checkbox" data-todo="${tarea.id}" autocomplete="off" /><span>${htmlEscape(tarea.texto)}${tarea.empresa ? ` <strong>(${htmlEscape(tarea.empresa)})</strong>` : ''}</span></label></li>`).join('') +
          '</ul>').join('');
        lista.addEventListener('change', event=>{
          if(event.target.dataset.todo) todoMarcar(event.target.dataset.todo, event.target.checked);
        });
        document.getElementById('todo-limpiar').addEventListener('click', ()=>todoGuardar([]));
        // Si el portal está abierto en dos pestañas, las dos muestran lo mismo.
        window.addEventListener('storage', event=>{ if(event.key === TODO_CLAVE) todoPintar(); });
        todoPintar();
      }

      todoIniciar();
