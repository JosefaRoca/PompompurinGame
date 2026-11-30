import { Game } from './game.js';

function boot() {
    const canvas = document.getElementById('gameCanvas');
    window.game = new Game(canvas);
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
    boot();
}
