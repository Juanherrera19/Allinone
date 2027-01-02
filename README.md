# ALL IN ONE — Herramientas operativas GEAM

Portal web que reúne en un solo lugar las herramientas diarias de operación, facturación y reporte regulatorio de **Grupo Energético de las Américas S.A.S. E.S.P. (GEAM)**: precio de bolsa, despachos, nominaciones, registros operativos y generación de archivos planos para Promigas, TGI, SEGAS (BMC) y SUI.

El proyecto tiene dos partes:

1. **Portal web estático (`docs/`)**: todo el trabajo con Excel, PDF, CSV y TXT ocurre en el navegador. Los archivos que se cargan no salen del equipo. Se publica en GitHub Pages.
2. **Automatización en Python (`herramientas/precio-bolsa/`)**: consulta el precio de bolsa en XM, genera el gráfico, lo envía por Telegram y deja los datos listos para que el portal los muestre. Está pensada para correr a diario con GitHub Actions o, en local, a través de una API pequeña en Flask.

---

## Estructura

```text
ALL IN ONE/
├── README.md
├── actualizar_repositorio.ps1        Sube los cambios a GitHub (commit + push) sin subir claves
├── config_local.py                   Credenciales locales de Telegram y XM (ver "Configuración y credenciales")
├── .gitignore
├── .github/workflows/precio-bolsa.yml   Ejecución diaria del precio de bolsa
│
├── docs/                             Portal web: es la raíz de GitHub Pages (las URLs públicas salen de aquí)
│   ├── index.html                    Solo el HTML del portal: menú lateral y pantallas de cada herramienta
│   ├── css/portal.css                Estilos del portal
│   ├── css/segas-cantidades.css      Estilos de Planos SEGAS · Cantidades a adquirir por compradores
│   ├── css/calendario-turnos.css     Estilos del calendario de turnos
│   ├── css/inicio.css                Estilos de la pantalla de inicio y del to do list
│   ├── js/                           Código del portal, un archivo por herramienta (se cargan en este orden)
│   │   ├── portal.js                     Precio de bolsa, utilidades compartidas, menú, despacho,
│   │   │                                 multidespacho y ejecución de contratos
│   │   ├── nominacion-atk.js             Diario · ATK · Nominación
│   │   ├── registro-operativo.js         Diario · Registro operativo (ATK y GEAM)
│   │   ├── segas-registro-operativo.js   Planos SEGAS · Registro operativo
│   │   ├── planos-tgi.js                 Planos TGI
│   │   ├── arranque.js                   Inicia Registro operativo, SEGAS y TGI (debe ir después de ellos)
│   │   ├── correo-cuenta-balance.js      Correo cuenta de balance
│   │   ├── multiprecio.js                Multiprecio (usa la lectura de TXT de portal.js)
│   │   ├── segas-cantidades.js           Planos SEGAS · Cantidades a adquirir por compradores
│   │   ├── calendario-turnos.js          Calendario de turnos
│   │   ├── todo-list.js                  To do list del día (usa las fechas de calendario-turnos.js)
│   │   └── inicio.js                     Pantalla de inicio: fecha y quién está de turno (usa los dos anteriores)
│   ├── data/                         Datos que lee el portal (precio_actual.json, historico.json, catálogos)
│   ├── facturacion-venta/            Gestor de facturas y notas crédito   (tiene README propio)
│   ├── facturas-compra/              Conciliación de facturas de compra   (tiene README propio)
│   ├── planos-promigas/              Planos de capacidad Promigas          (tiene README propio)
│   └── planos-sui/                   Planos de información comercial SUI   (tiene README propio)
│
└── herramientas/                     Programas que corren fuera del navegador (no se publican en la página)
    ├── precio-bolsa/                 Automatización del precio de bolsa (Python)
    │   ├── requirements.txt          Dependencias Python
    │   ├── Precio.txt                Precio de escasez vigente
    │   ├── scripts/
    │   │   ├── run_price.py          Flujo completo: XM → reporte → JSON → Telegram → commit
    │   │   └── check_month_alert.py  Aviso por Telegram el último día del mes
    │   ├── src/
    │   │   ├── xm_pydataxm.py        Consulta XM con la librería oficial pydataxm (opción principal)
    │   │   ├── xm_api.py             Cliente HTTP genérico para XM (respaldo si falla pydataxm)
    │   │   ├── processor.py          Calcula promedio, máximo, mínimo y umbral; genera el gráfico PNG
    │   │   ├── telegram_bot.py       Envío de fotos y mensajes a Telegram
    │   │   └── api_runner.py         API Flask local (puerto 5000) que usa el portal
    │   └── data/                     Salidas de run_price.py (se crea al ejecutarlo)
    └── pruebas/                      Scripts de prueba de la regla de reparto de contratos de compra
        ├── verify_new_rule.py
        └── inspect_exact_target.py
```

### Dónde cambiar cada cosa del portal

| Si quieres cambiar… | Archivo |
| :--- | :--- |
| Textos, botones o campos de una pantalla | `docs/index.html` |
| Colores, tamaños o diseño | `docs/css/portal.css` |
| Nominación ATK | `docs/js/nominacion-atk.js` |
| Registro operativo (Diario) | `docs/js/registro-operativo.js` |
| Planos SEGAS · Registro operativo | `docs/js/segas-registro-operativo.js` |
| Planos SEGAS · Cantidades a adquirir por compradores (listado de puntos, listado de operadores SEGAS de la opción Otros, combinaciones válidas, textos de los íconos ⓘ) | `docs/js/segas-cantidades.js` y `docs/css/segas-cantidades.css` |
| Planos TGI | `docs/js/planos-tgi.js` |
| Correo cuenta de balance | `docs/js/correo-cuenta-balance.js` |
| Multiprecio | `docs/js/multiprecio.js` |
| Tareas del to do list | `docs/js/todo-list.js` (lista `TODO_GRUPOS`) |
| Pantalla de inicio | `docs/js/inicio.js` y `docs/css/inicio.css` |
| Calendario de turnos (personas y colores por defecto, festivos, regla de entrega) | `docs/js/calendario-turnos.js` y `docs/css/calendario-turnos.css` |
| Precio de bolsa, despacho, multidespacho, ejecución de contratos, menú | `docs/js/portal.js` |
| Facturación venta, Facturas compra, Planos SUI, Planos Promigas | Su carpeta dentro de `docs/` |

Los archivos de `docs/js/` se cargan en el orden de la lista de arriba y comparten las mismas variables y funciones, como si fueran uno solo. No hay que cambiar ese orden: `arranque.js` usa funciones de los archivos anteriores y `multiprecio.js` y `segas-cantidades.js` usan las de `portal.js` y `registro-operativo.js`, y `todo-list.js` e `inicio.js` usan las de `calendario-turnos.js`.

---

## Herramientas del portal

El menú lateral de `docs/index.html` agrupa las herramientas así. Las marcadas como *externa* abren otra página en una pestaña nueva.

### Pantalla de inicio

Al abrir el portal se ve la fecha y quién está de turno esta semana, con el día en que entrega y a quién. Si hay cambios puntuales en lo que queda de la semana, dice qué días cubre la otra persona. Es solo informativa: los datos salen del calendario de turnos (Otros). Desde cualquier herramienta se vuelve con un clic en «All-in-One», arriba a la izquierda.

### To do list

Primera opción del menú: las tareas del día, para ir marcando lo que ya se hizo. Muestra cuántas van y cada día empieza vacía sola; «Deseleccionar todo» la vacía en cualquier momento. Lo marcado se guarda en el navegador (`localStorage`, clave `todo_list`), así que no se comparte entre equipos ni con el celular. Las tareas están en `TODO_GRUPOS`, en `docs/js/todo-list.js`; las que son de una empresa la llevan en `empresa` y sale en negrita y entre paréntesis.

**Al modificar el inicio, el to do list, el calendario, `portal.js` o `portal.css`:** en `docs/index.html` se cargan con un número de versión (`?v=…`). Si cambias alguno, sube ese número en sus líneas para que los navegadores no mezclen la página nueva con el archivo viejo guardado en caché (GitHub Pages deja guardar los archivos hasta 10 minutos).

### Diario

**ATK**

| Herramienta | Qué hace |
| :--- | :--- |
| Registro operativo | Lee el Excel del día y genera el archivo plano CSV del registro operativo. Si el Excel trae varias hojas con las columnas del plano, se elige una en "Hoja del Excel" (por defecto, la que tiene la fecha del reporte; si hay varias, la que esté más a la derecha; al cambiar la fecha, si la hoja elegida no tiene ese día, pasa sola a la que lo tenga). Si hay filas repetidas, avisa y no deja descargar, porque la plataforma las rechaza por duplicadas. Los cambios frente al día anterior (contratos nuevos, cambios de punto, los que ya no vienen) se comparan solo dentro de la hoja elegida, salen plegados y se quitan al cambiar de hoja. |
| Nominación | Se digitan las cantidades (día de gas, asignado por CNE, tabla pegada del correo de GC) y arma el correo de respuesta listo para copiar. |

**GEAM**

| Herramienta | Qué hace |
| :--- | :--- |
| Registro operativo | Igual que el de ATK, con los códigos de GEAM (código de registro EXT y código de operador SEGAS). |
| Indicadores | En preparación. |
| Resumen operativo | *Externa.* Tablero de resumen de operación. |
| Precio de Bolsa (MANUAL) | Carga el `.txt` de XM (o 24 valores, o un JSON `{"serie": [...]}`), grafica el día y marca las horas que superan el umbral (95 % del precio de escasez). Permite actualizar el precio de escasez local o en el servidor. |
| Ejecución contratos Venta y Compra | Genera los CSV oficiales diarios para SEGAS (BMC) a partir de la fecha de gas (D-1) y las cantidades de GasCaribe/Surtigas y EPM. Incluye el plano base de compra y el de usuarios finales (UF). Las cantidades siempre salen en números enteros: si el reparto (61/39 en compra, 50/50 en venta y usuarios finales) da decimales, avisa y pregunta a quién se le pone el excedente, y no deja sacar los planos hasta que se escoja. La configuración de contratos se guarda en el navegador y se puede exportar o importar como `contratos_config.json`. |
| Despacho Nal_Ties (MANUAL) | Procesa el `.txt` del despacho diario y calcula el consumo de gas equivalente (tablas de procesamiento y datos reales). |

### Facturación y cálculos

| Herramienta | Qué hace |
| :--- | :--- |
| Facturación venta | Gestor de facturas y notas crédito: lee Excel, divide y organiza PDF, empaqueta en ZIP y muestra un tablero. Los PDF sin texto (impresos como imagen) se leen con OCR y cada total se verifica contra "Valor en Letras". Si la factura no trae Cantidad o la nota no trae Vr. Unitario, se calcula con Vr. Total. Ver [docs/facturacion-venta/README.md](docs/facturacion-venta/README.md). |
| Facturas compra | Concilia las facturas de compra en PDF (también escaneadas, con OCR) con FACT COMPRA y FACTURAS PR PAGOS: encuentra facturas faltantes, duplicadas, valores, unitarios, fechas y proveedores que no cuadran. Cada cambio se aprueba uno por uno; no modifica los Excel, entrega las filas aprobadas, el registro de cambios y un ZIP con los PDF ordenados por mes y empresa. Ver [docs/facturas-compra/README.md](docs/facturas-compra/README.md). |
| Calculadora SNT | *Externa.* Calculadora de tarifas del Sistema Nacional de Transporte. |

### Archivos planos

| Herramienta | Qué hace |
| :--- | :--- |
| Planos Promigas | Solicitud de capacidad de transporte (`plantilla capacity request.csv`), con división automática por mes, catálogo de tramos, puntos y agentes, y exportación en UTF-16 LE con BOM, idéntica a la que pide la plataforma. Ver [docs/planos-promigas/README.md](docs/planos-promigas/README.md). |
| Planos TGI | Configuración mensual de compra y venta de gas y generación del plano oficial de nominación de TGI. |
| Planos SEGAS | Tres pestañas: ejecución de contratos (venta y compra), cantidades a adquirir por compradores y registro operativo. La ejecución de contratos usa la misma configuración que la de Diario (los mismos Id Registro). **Cantidades a adquirir** reemplaza el Excel con macros de la declaración trimestral: se elige el comprador (GEAM, ATK u Otros: cualquier empresa del listado de operadores SEGAS, buscándola por razón social o código, y su código se pone solo) y el trimestre de negociación, se llena un cuadro con una línea por punto de entrega y tipo de demanda (listas que solo dejan combinaciones válidas), se ve un resumen en tiempo real por punto y categoría esencial y se descarga el CSV sin títulos con los 40 TEE (`EMPRESA_MMAAAA_DECLARACIONCANTIDADES.csv`; en Otros el archivo lleva el código del comprador en vez de la sigla). Se puede partir del CSV o del Excel del trimestre anterior; las líneas se guardan en el navegador de cada equipo. Cada sección y cada campo tienen un ícono ⓘ con la definición de la guía de SEGAS. El registro operativo funciona igual que el de Diario (hoja del Excel y control de filas repetidas); si el Excel ya se adjuntó en Diario, lo reutiliza. |
| Planos SUI | Formato GCR2 de información comercial: lectura del Excel de ventas, aplicación y auditoría de notas crédito, filtros, tablero y exportación de la tabla procesada. Ver [docs/planos-sui/README.md](docs/planos-sui/README.md). |

### Otros

| Herramienta | Qué hace |
| :--- | :--- |
| Calendario de turnos | Calendario anual de turnos, mes a mes y día a día. Ver el detalle abajo. |
| Precio de Bolsa (AUTO) | En preparación. Mostrará el resultado del flujo automático diario. |
| Multidespacho | Consolida en un solo paso un ZIP con varios archivos Nal_Ties y NAL de un año, con la misma lógica del Despacho manual. |
| Multiprecio | Recibe un ZIP con varios TXT del precio de bolsa y muestra el mínimo, el promedio y el máximo de cada uno, leídos igual que en Precio de Bolsa (MANUAL). La fecha sale del nombre del archivo (`iMAR1130.txt` con el año elegido, `20261130`, `2026-11-30` o `30-11-2026`). Los TXT que no tengan 24 valores se listan aparte con el motivo. Exporta a Excel o copia la tabla para pegarla. |
| Correo cuenta de balance | Lee el reporte de compresión/balance de Arrecife, extrae HOCOL y ETC (×1.000) y redacta el correo para Hocol. |
| Otros reportes | *Externa.* Reportes adicionales. |

#### Calendario de turnos

Muestra los turnos de cada año desde 2026 (los años anteriores no se muestran). Reemplaza el Excel `CALENDARIO GEAM.xlsx`.

- **Regla:** cada martes se entrega el turno a la siguiente persona de la rotación. Si el martes es festivo, o es martes de Carnaval de Barranquilla, se entrega el siguiente día hábil (normalmente el miércoles) y el martes sigue con quien venía.
- **Festivos de Colombia:** se calculan solos para cualquier año con la Ley Emiliani (Ley 51 de 1983), la Semana Santa según la Pascua y la Virgen de Chiquinquirá (Ley 2578 de 2026, desde 2026). El Carnaval va de sábado a martes antes del Miércoles de Ceniza. Los festivos y el Carnaval llevan una esquina de color y se listan debajo de cada mes.
- **Opción Normal o Justa:** se elige arriba, junto al año. **Normal** es la rotación de siempre. **Justa** (solo con dos personas) deja 2026 igual y, desde 2027, en algunas semanas no se entrega el turno: quien lo tiene sigue una semana más (marca ↻). Cada año elige como mucho dos de esas semanas, nunca seguidas, para que queden parejos los festivos, los días de Carnaval y los días de turno, con la menor cantidad de semanas dobles. Lo que no alcanza a emparejar un año lo compensa en los siguientes. Los pesos están en `CALT_JUSTA_PESOS`. No mira los cambios puntuales, así que un cambio de un día nunca mueve la rotación. La opción elegida se guarda con la configuración.
- **Resumen del año por persona:** días de turno, festivos y días de Carnaval que le tocan a cada uno, con la lista de cuáles («Ver cuáles»). Solo cuentan los festivos de lunes a viernes y los días de Carnaval de lunes y martes; los que caen en sábado o domingo se ven en el calendario pero no se cuentan. Los conteos ya incluyen los cambios puntuales. Se pliega y despliega con un clic en su título; plegado muestra una línea corta con los días y festivos de cada uno, y el navegador recuerda cómo se dejó.
- **Cambios acordados (iguales para todos):** están en `CALT_CAMBIOS_ACORDADOS`, en `docs/js/calendario-turnos.js`. Hoy hay uno, solo para 2027: el sábado 20, el domingo 21 y el lunes festivo 22 de marzo son de ALAN. Se agregan como cambios puntuales una sola vez en cada navegador; si alguien los quita desde la lista, en ese navegador no vuelven. Para otro acuerdo se agrega una entrada con un id nuevo.
- **Cambios puntuales:** al hacer clic en un día se puede pasar ese día a otra persona o intercambiarlo con otro día. No mueven la rotación general y se pueden quitar uno a uno o todos los del año.
- **Personas, colores y rotación:** los colores de cada persona, de los festivos y del Carnaval se cambian desde la leyenda. En «Personas, colores y rotación» se agregan o quitan personas (con más de dos, la opción Justa se desactiva) y se fija el punto de partida (por defecto, como en el Excel: el martes 05/01/2027 lo recibe JUAN, y la semana siguiente ALAN).
- **Exportar PDF:** abre la ventana de impresión del navegador con el año en 4 hojas A4 horizontales de 3 meses cada una (enero a marzo, abril a junio, julio a septiembre, octubre a diciembre), con la leyenda y el resumen del año. Ahí se elige «Guardar como PDF».
- **Dónde se guarda:** en el navegador (`localStorage`, clave `calendario_turnos`). Para ver lo mismo en otro equipo, se exporta la configuración a `calendario_turnos.json` y se importa allá.

Facturación venta, Facturas compra, Planos Promigas y Planos SUI son aplicaciones independientes que el portal muestra dentro de un `iframe`. Cada una puede publicarse o abrirse por separado.

---

## Flujo automático del Precio de Bolsa

```text
GitHub Actions (06:00 UTC, todos los días) — .github/workflows/precio-bolsa.yml
  1. check_month_alert.py  → si mañana cambia el mes, avisa por Telegram que revisen el precio de escasez
  2. run_price.py --date tomorrow
       a. Consulta en XM la serie horaria de costo marginal (24 valores)
          (pydataxm; si no está disponible, el cliente HTTP de xm_api.py)
       b. Lee el precio de escasez de herramientas/precio-bolsa/Precio.txt (o de la variable PRICE_ESC)
       c. Calcula promedio, máximo, mínimo, umbral (95 % del precio de escasez)
          y las horas que lo superan
       d. Genera el gráfico PNG y lo envía a Telegram
       e. Escribe herramientas/precio-bolsa/data/precio_actual.json y agrega el día a herramientas/precio-bolsa/data/historico.json
  3. Copia herramientas/precio-bolsa/data/*.json y *.png a docs/data/ y hace commit para que el portal los lea
```

**Estado actual:** el workflow no está corriendo. GitHub no lo inicia porque la cuenta está bloqueada por un problema de facturación ("your account is locked due to a billing issue"); hay que resolverlo en **Settings → Billing** de la cuenta de GitHub. Además, hasta la reorganización `run_price.py` fallaba al importar sus módulos (`No module named 'src'`); eso ya quedó corregido.

---

## Uso

### Portal web en el equipo

El portal y las subaplicaciones leen archivos con `fetch` (por ejemplo `docs/data/precio_actual.json` y `docs/planos-sui/data/referencia_sui_segas_procedencia.xlsx`). Los navegadores bloquean esas lecturas si se abre el HTML con doble clic, así que conviene servir la carpeta `docs`:

```powershell
python -m http.server 8000 --directory docs
```

Luego se abre `http://localhost:8000` en el navegador. Planos Promigas sí funciona con doble clic porque trae sus catálogos dentro de `data.js`.

Las librerías del portal y de las subaplicaciones (Chart.js, SheetJS, JSZip, html2canvas, PDF-Lib, PDF.js, Tesseract.js, Tailwind, Lucide) se cargan desde CDN, así que se necesita conexión a internet. Planos Promigas es la excepción: no usa librerías externas y funciona sin conexión.

### Precio de bolsa en Python

Instalar dependencias (Python 3.11):

```powershell
pip install -r herramientas/precio-bolsa/requirements.txt
```

Ejecutar el flujo para un día (envía a Telegram y hace commit y push, igual que en GitHub Actions):

```powershell
python herramientas/precio-bolsa/scripts/run_price.py --date 2026-12-02
```

Levantar la API local que usan los botones "Guardar en servidor" del portal:

```powershell
python herramientas/precio-bolsa/src/api_runner.py
```

Los scripts encuentran sus módulos, `Precio.txt` y `config_local.py` por su propia ubicación, así que se pueden ejecutar desde cualquier carpeta. El portal busca la API en `http://localhost:5000`; para otra dirección se define `window.API_BASE_URL` antes de cargar el portal.

| Endpoint | Método | Uso |
| :--- | :--- | :--- |
| `/api/run` | POST | Lanza `run_price.py` en segundo plano. |
| `/api/save_price` | POST | Guarda un nuevo precio de escasez en `docs/data/precio_actual.json`, recalcula el umbral y hace commit y push. |
| `/api/send_despacho` | POST | Recibe dos imágenes PNG (tablas 1 y 2 del despacho) y las envía a Telegram. |

---

## Configuración y credenciales

Las credenciales se buscan en este orden:

1. Variables de entorno: `TELEGRAM_TOKEN`, `TELEGRAM_CHAT_ID`, `XM_API_URL`, `XM_API_KEY`.
2. El archivo `config_local.py` en la raíz, con esas mismas variables.

En GitHub Actions se configuran como *secrets* del repositorio con los mismos nombres.

Otras variables opcionales:

| Variable | Uso |
| :--- | :--- |
| `PRICE_FILE` | Ruta del archivo con el precio de escasez (por defecto `herramientas/precio-bolsa/Precio.txt`). |
| `PRICE_ESC` | Precio de escasez si no existe el archivo. |
| `OUTPUT_DIR` | Carpeta de salida del JSON y el PNG (por defecto `herramientas/precio-bolsa/outputs`). |
| `CORS_ORIGIN` | Origen permitido por la API Flask (por defecto `*`). |

`config_local.py` contiene el token de Telegram y la clave de XM. Está en `.gitignore`, pero ya estaba publicado en el repositorio (que es público) desde antes. Se queda en la raíz a propósito: si se moviera, el script de actualización lo quitaría de GitHub, y el workflow lo necesitaría mientras no haya secretos configurados. Para quitarlo sin dejar de recibir el aviso de Telegram:

1. Crear un token nuevo para el bot en @BotFather (el actual quedó visible en el historial de GitHub).
2. Ponerlo en `config_local.py` en el equipo y en GitHub, en **Settings → Secrets and variables → Actions**, como `TELEGRAM_TOKEN` y `TELEGRAM_CHAT_ID`.
3. Ejecutar `.\actualizar_repositorio.ps1 -QuitarCredenciales -Mensaje "Quitar credenciales del repositorio"`.

---

## Actualizar el repositorio

El proyecto está en [github.com/Juanherrera19/Allinone](https://github.com/Juanherrera19/Allinone). Para subir cambios se usa el script `actualizar_repositorio.ps1` de la raíz. Muestra qué archivos cambiaron, pide confirmación, trae lo nuevo de GitHub (por ejemplo, los datos que guarda el workflow diario) y sube el commit. Nunca sube archivos con claves.

```powershell
.\actualizar_repositorio.ps1 -Mensaje "Describe aquí el cambio"
```

Otras opciones:

| Opción | Uso |
| :--- | :--- |
| `-SoloRevisar` | Muestra qué se subiría, sin hacer commit ni push. |
| `-SinConfirmar` | Sube sin preguntar. |
| `-Remoto <enlace>` | Conecta la carpeta con un repositorio (solo la primera vez en otro equipo). |
| `-QuitarCredenciales` | Quita `config_local.py` de GitHub y lo conserva en el equipo. |

Si PowerShell no deja ejecutar scripts, se habilita una sola vez para el usuario:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

## Publicación en GitHub Pages

El repositorio publica la carpeta `docs/`:

1. Subir el proyecto a un repositorio de GitHub.
2. En **Settings → Pages → Build and deployment**, elegir `Deploy from a branch`, rama `main` y carpeta `/docs`.
3. En **Settings → Secrets and variables → Actions**, crear los secrets de Telegram y XM.
4. En **Settings → Actions → General**, dar permiso de escritura al workflow para que pueda hacer commit de `docs/data/`.

Los README de cada subaplicación explican cómo publicarlas por separado. Las rutas que mencionan (`C:\PYTHON\PROGRAMAS\FACTURAS\Ghp`, `C:\PYTHON\PROGRAMAS\PLANOS\PROMIGAS`) son de cuando eran proyectos aparte; dentro de este proyecto viven en `docs/`.

---

## Archivos de datos

| Archivo | Contenido |
| :--- | :--- |
| `docs/data/precio_actual.json` | Último precio de bolsa calculado: serie de 24 horas, promedio, máximo, mínimo, precio de escasez, umbral y horas que lo superan. |
| `docs/data/historico.json` | Histórico diario del precio de bolsa (un registro por fecha, sin duplicados). |
| `docs/data/catalogos_bmc.json` | Catálogos de la BMC: puntos SNT, puntos de salida, operadores, tipos de demanda, sectores de consumo y modalidades contractuales. Copia de referencia: el portal trae sus catálogos dentro del código. |
| `docs/data/contratos_config.json` | Reglas y contratos de venta y compra de Ejecución de contratos y Planos SEGAS. Copia de referencia: el portal la guarda en el navegador y se puede exportar o importar desde la herramienta. |
| `docs/planos-sui/data/referencia_sui_segas_procedencia.xlsx` | Referencia de procedencia SUI/SEGAS que usa Planos SUI. |

---

## Observaciones pendientes

- El workflow diario no corre por el bloqueo de facturación de la cuenta de GitHub (ver "Flujo automático del Precio de Bolsa").
- `/api/run` envía la variable `SEND_TELEGRAM`, pero `run_price.py` no la lee y siempre intenta enviar a Telegram.
- El portal aún no llama a `/api/send_despacho`.
- Los scripts de `herramientas/pruebas/` comparan contra archivos en `C:\EXPORTADO\EJECUCION\GEAM\COMPRA\`, así que solo funcionan en el equipo que tiene esa carpeta.
