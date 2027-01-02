# Facturas compra

Herramienta del portal para conciliar las **facturas de compra en PDF** con los dos Excel de compras de GEAM:

- **FACT COMPRA GEAM** (hoja `2025`, tabla con encabezado en la fila 4): un renglón por concepto.
- **FACTURAS PR PAGOS** (hoja `GEAM `, tabla con encabezado en la fila 4): una fila por factura. Servitranscaribe y Trans R no se registran aquí.

La herramienta **no modifica los Excel**. Propone los cambios, el usuario los aprueba uno por uno y al final descarga lo aprobado para pegarlo en la tabla. Así se conservan las fórmulas, la tabla y las validaciones del archivo original.

## Cómo se usa

1. Cargar los PDF del mes (varios archivos, una carpeta o un ZIP), FACT COMPRA y, si se quiere, FACTURAS PR PAGOS.
2. Pulsar **Revisar facturas**. Las páginas escaneadas se leen con OCR (Tesseract.js) y tardan unos segundos cada una.
3. Revisar cada hallazgo con **Ver PDF**, corregir la propuesta si hace falta y pulsar **Aprobar** o **No aplicar**.
4. Descargar:
   - **Cambios aprobados (Excel):** hojas `FACT COMPRA agregar`, `FACT COMPRA corregir`, `PR PAGOS agregar`, `PR PAGOS corregir` y `Registro`.
   - **Registro de cambios (.md):** todas las decisiones, con fecha y PDF de origen. También queda guardado en el navegador.
   - **ZIP de PDF ordenados:** `1. ENERO/EMPRESA/NÚMERO.pdf`, una factura por archivo.

## Qué revisa

| Hallazgo | Qué significa |
|---|---|
| Falta en FACT COMPRA / PR PAGOS | La factura está en los PDF y no en el Excel. Propone las filas con el concepto y el contrato del último registro de la empresa. |
| Valor a revisar | El total del Excel no aparece en el PDF, o PR PAGOS no coincide con FACT COMPRA. |
| Unitario a revisar | Cantidad × unitario no da el total del renglón. |
| Fecha a revisar | La fecha del Excel no está en el PDF, o es de otro año dentro del bloque del año revisado. |
| Proveedor a revisar | El PDF lo emite otra empresa (por ejemplo, Operadora NG en vez de MKMS). |
| Signo a revisar | Nota crédito con valor positivo. |
| Posible duplicado | El mismo número en dos lugares, o la misma empresa con el mismo valor y otro número (factura anulada y vuelta a emitir). |
| Renglón incompleto | Fila sin valor. |
| Formato del número | Número con punto o sin guion (`CNEG.2427`, `FV 190 GH`). |
| No va en PR PAGOS | Servitranscaribe o Trans R registradas en PR PAGOS. |
| Solo en PR PAGOS / Sin PDF | Está en un Excel y no encontré su par (el otro Excel o el PDF). |
| PDF con clave | El PDF tiene contraseña y no se pudo leer. |

## Archivos

- [index.html](index.html): pantalla.
- [js/proveedores.js](js/proveedores.js): cómo se reconoce cada empresa y el formato de su número de factura. **Aquí se agrega una empresa nueva.** El orden importa: una factura de Hocol menciona a Ecopetrol, la de Surtigas a Promigas, etc., y gana la primera de la lista.
- [js/lectura.js](js/lectura.js): texto de cada página (PDF.js), OCR de escaneos, valores, fechas y unión de páginas de una misma factura.
- [js/app.js](js/app.js): lectura de los Excel, comparación, hallazgos, revisión y descargas.

## Límites conocidos

- Las cifras leídas con OCR pueden traer errores: siempre hay que confirmarlas en la imagen antes de aprobar.
- Las filas propuestas son un punto de partida: el concepto, la cantidad y la TRM se deben completar según la factura (la propuesta pone un solo renglón con el total, salvo en Servitranscaribe, que trae un renglón por viaje).
- Los PDF con contraseña se listan, pero no se leen.
