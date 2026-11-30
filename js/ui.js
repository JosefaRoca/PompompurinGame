const byId = id => document.getElementById(id);

export class UI {
    constructor() {
        this.screens = {
            start: byId('startScreen'),
            pause: byId('pauseScreen'),
            end: byId('endScreen')
        };
        this.score = byId('scoreVal');
        this.level = byId('levelVal');
        this.lives = byId('hudLives');
        this.alertBox = byId('speedAlert');
        this.endScore = byId('endScore');
        this.endMsg = byId('endMsg');
        this.endEmoji = byId('endEmoji');
        this.muteButton = byId('muteBtn');
        this.current = null;
        this.alertTimer = null;

        for (const screen of Object.values(this.screens)) {
            if (screen) screen.style.display = '';
        }
    }

    bind(handlers) {
        byId('startBtn').addEventListener('click', handlers.onStart);
        byId('restartBtn').addEventListener('click', handlers.onRestart);
        byId('resumeBtn').addEventListener('click', handlers.onResume);
        byId('pauseIconBtn').addEventListener('click', handlers.onPause);
        if (this.muteButton) {
            this.muteButton.addEventListener('click', handlers.onMute);
        }
    }

    show(name) {
        this.current = name;
        for (const [key, screen] of Object.entries(this.screens)) {
            if (screen) screen.classList.toggle('hidden', key !== name);
        }
    }

    updateHUD(state) {
        this.score.textContent = state.score;
        this.level.textContent = state.level;
        this.lives.textContent = '❤️'.repeat(Math.max(0, state.lives));
    }

    alert(message) {
        this.alertBox.textContent = message;
        this.alertBox.style.opacity = '1';

        if (this.alertTimer) clearTimeout(this.alertTimer);
        this.alertTimer = setTimeout(() => {
            this.alertBox.style.opacity = '0';
        }, 1400);
    }

    showEnd({ score, level, best, record }) {
        this.endEmoji.textContent = record ? '🏆🐶' : '😢';
        this.endMsg.textContent = record
            ? '¡Nuevo récord! Pompompurin está felicísimo!'
            : '¡Pompompurin quedó rellenito de felicidad!';
        this.endScore.textContent = `Puntos: ${score} • Nivel: ${level} • Récord: ${best}`;
    }

    setMuted(muted) {
        this.muteButton.classList.toggle('muted', muted);
        this.muteButton.textContent = muted ? '🔇' : '🔊';
        this.muteButton.title = muted ? 'Activar sonido' : 'Silenciar';
    }
}
