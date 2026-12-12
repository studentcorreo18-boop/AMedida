# AMedida

App móvil (PWA) para controlar cotizaciones, anticipos, pedidos y entregas de quienes trabajan por encargo. Funciona sin conexión; los datos se guardan en el dispositivo.

## Arquitectura
- `js/domain.js`: reglas de negocio (estados, cálculos, validaciones)
- `js/data.js`: persistencia local
- `js/app.js`, `index.html`, `styles.css`: presentación
- `sw.js`, `manifest.json`: soporte sin conexión e instalación

## Ejecutar
Copia la carpeta a `C:\laragon\www\amedida`, inicia Laragon y abre http://localhost/amedida
