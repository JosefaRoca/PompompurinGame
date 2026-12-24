import { CONFIG, multiplierFor } from './config.js';
import { Effects } from './effects.js';
import { Icons } from './icons.js';
import { clamp } from './utils.js';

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
        this.progressFill = byId('levelProgressFill');
        this.progressText = byId('levelProgressText');
        this.comboBadge = byId('comboBadge');
        this.comboVal = byId('comboVal');
        this.heartNodes = Array.from({ length: CONFIG.START_LIVES }, () => {
            const heart = document.createElement('img');
            heart.className = 'hudHeart';
            heart.src = './assets/heart.svg';
            heart.alt = 'Vida';
            return heart;
        });
        this.lives.replaceChildren(...this.heartNodes);
        this.muteButton = byId('muteBtn');
        this.best = byId('bestScoreVal');
        this.effects = new Effects();
        this.icons = new Icons();
        this.current = null;
        this.alertTimer = null;
        this.transitionToken = 0;

        for (const screen of Object.values(this.screens)) {
            if (screen) screen.style.display = '';
        }

        this.icons.syncAll();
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
        const previous = this.current;
        this.current = name;
        const token = ++this.transitionToken;

        this.icons.set('pauseIconBtn', name === 'pause' ? 'play' : 'pause');

        for (const [key, screen] of Object.entries(this.screens)) {
            if (!screen) continue;

            if (key === name) {
                screen.classList.remove('hidden');
                this.effects.cardIn(screen.querySelector('.menuCard'));
                continue;
            }

            if (screen.classList.contains('hidden')) continue;

            if (key === previous && this.effects.gsap) {
                this.effects.cardOut(screen.querySelector('.menuCard'), () => {
                    if (token === this.transitionToken && this.current !== key) {
                        screen.classList.add('hidden');
                    }
                });
            } else {
                screen.classList.add('hidden');
            }
        }
    }

    updateHUD(state, options = {}) {
        this.score.textContent = state.score;
        this.level.textContent = state.level;

        this.heartNodes.forEach((heart, index) => {
            heart.hidden = index >= Math.max(0, state.lives);
        });

        const progress = (state.flansEaten || 0) % CONFIG.FLANS_PER_LEVEL;
        if (this.progressFill) {
            this.progressFill.style.width = `${(progress / CONFIG.FLANS_PER_LEVEL) * 100}%`;
        }
        if (this.progressText) {
            this.progressText.textContent = `${progress}/${CONFIG.FLANS_PER_LEVEL}`;
        }
        if (this.comboBadge) {
            this.comboBadge.classList.toggle('hidden', (state.combo || 0) < CONFIG.COMBO_STEP);
        }
        if (this.comboVal) {
            this.comboVal.textContent = `x${multiplierFor(state.combo || 0)}`;
        }

        if (options.scoreChanged) this.effects.popScore(this.score);
        if (options.livesChanged) this.effects.popLives(this.lives);
    }

    alert(message) {
        this.alertBox.textContent = message;
        this.effects.alertIn(this.alertBox);

        if (this.alertTimer) clearTimeout(this.alertTimer);
        this.alertTimer = setTimeout(() => {
            this.effects.alertOut(this.alertBox);
        }, 1400);
    }

    showEnd({ score, level, best, record }) {
        this.endEmoji.src = record ? './assets/mochi-happy.svg' : './assets/mochi-hurt.svg';
        this.endEmoji.alt = record ? 'Mochi celebrando' : 'Mochi con sueño';
        this.endMsg.textContent = record
            ? '¡Nuevo récord! ¡Mochi está felicísimo!'
            : '¡Mochi quedó rellenito de felicidad!';
        this.endScore.textContent = `Puntos: ${score} • Nivel: ${level} • Récord: ${best}`;
        this.setBest(best);

        if (record) this.effects.celebrate('record');
    }

    setBest(best) {
        this.best.textContent = best;
    }

    celebrateLevel() {
        this.effects.celebrate('level');
    }

    celebrateGolden(x, y, width, height) {
        this.effects.celebrate('golden', {
            x: clamp(x / width, 0.1, 0.9),
            y: clamp(y / height, 0.1, 0.9)
        });
    }

    setMuted(muted) {
        this.muteButton.classList.toggle('muted', muted);
        this.muteButton.title = muted ? 'Activar sonido' : 'Silenciar';
        this.icons.set('muteBtn', muted ? 'volume-x' : 'volume-2');
    }
}
