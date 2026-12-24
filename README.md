# Mochi — ¡A Cazar Flanes!

Juego arcade gratuito para navegador. Acompaña a Mochi, un cachorrito cremoso con orejas de flán, a atrapar flanes gigantes antes de que caigan al pasto.

**Jugar en línea:** https://josefaroca.github.io/PompompurinGame/

## Cómo jugar

- **Movimiento:** flechas `←` / `→`, teclas `A` / `D`, arrastre táctil o botones en móvil.
- **Pausa:** `P` o `Esc`.
- **Objetivo:** atrapa los flanes antes de que toquen el suelo. Cada 5 flanes subes de nivel.
- **Combos:** encadenar 3 capturas seguidas multiplica los puntos hasta `x5`.
- **Flán dorado:** aparece desde el nivel 3, da puntos extra y restaura una vida.
- **Flán bomba:** desde el nivel 10, evítalo o perderás una vida.

## Desarrollo local

No requiere instalación ni compilación; todo son módulos ES estáticos.

```bash
python -m http.server 8000
```

Abre `http://127.0.0.1:8000/`.

## Verificación

```bash
npm run verify   # sintaxis, referencias locales y tests unitarios
npm run check    # sintaxis, importaciones y referencias
npm test         # 19 tests con node:test
```

## Estructura

- `index.html`, `style.css`: interfaz, HUD, menús y metadatos SEO/PWA.
- `js/config.js`: balance, paleta y helpers de velocidad/banda jugable.
- `js/game.js`, `js/main.js`: bucle principal, estados y arranque.
- `js/entities.js`, `js/renderer.js`, `js/particles.js`: entidades, render canvas y efectos.
- `js/assets.js`: carga y caché de sprites SVG.
- `js/audio.js`, `js/input.js`, `js/ui.js`, `js/effects.js`, `js/icons.js`, `js/utils.js`.
- `assets/`: arte original de Mochi, flanes, iconos y portada Open Graph.
- `scripts/check.mjs`: validación estática de sintaxis y referencias.
- `tests/`: pruebas unitarias de lógica pura.

## Despliegue

`.github/workflows/deploy-pages.yml` publica automáticamente `main` en GitHub Pages; `.github/workflows/ci.yml` ejecuta `npm run verify` en cada push y PR.

## Recursos

El arte de Mochi y los SVG son originales del proyecto. Librerías cargadas desde CDN: GSAP, canvas-confetti, Tone.js, Lucide y Google Fonts (Fredoka One / Nunito), cada una bajo su propia licencia.
