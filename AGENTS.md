# AGENTS

Comandos de verificación obligatorios tras modificar el juego:

- `npm run verify` — ejecuta `npm run check` y `npm test`.
- `npm run check` — valida sintaxis de `js/**/*.js`, importaciones relativas, referencias locales y JSON-LD/manifiesto.
- `npm test` — suite `node:test` sobre `tests/*.test.js`.

Servidor local para pruebas manuales: `python -m http.server 8000` (abrir `http://127.0.0.1:8000/`).

Convenciones:

- Proyecto estático sin build: módulos ES nativos en `js/`, CSS en `style.css`, arte en `assets/`.
- Mantener el bucle con `delta time`, `dpr = Math.min(devicePixelRatio, 2)` y sin scrollbars.
- No añadir comentarios salvo JSDoc breve cuando aporte claridad.
- Deploy automático a GitHub Pages desde `main` mediante `.github/workflows/deploy-pages.yml`.
