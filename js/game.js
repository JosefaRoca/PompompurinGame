import { CONFIG, spawnIntervalFor, multiplierFor, moveSpeedFor, playfieldBounds } from './config.js';
import { clamp, distance } from './utils.js';
import { Input } from './input.js';
import { Assets } from './assets.js';
import { AudioManager } from './audio.js';
import { ParticleSystem } from './particles.js';
import { Renderer } from './renderer.js';
import { Purin, createFlan, updateFlan } from './entities.js';
import { UI } from './ui.js';

export class Game {
    constructor(canvas) {
        this.assets = new Assets();
        this.renderer = new Renderer(canvas, this.assets);
        this.particles = new ParticleSystem(this.assets);
        this.audio = new AudioManager();
        this.ui = new UI();
        this.purin = new Purin();
        this.input = new Input({
            onPause: () => {
                this.audio.playUiClick();
                this.togglePause();
            },
            onConfirm: () => this.handleConfirm(),
            onBlur: () => this.pauseOnBlur()
        });

        this.flanes = [];
        this.score = 0;
        this.lives = CONFIG.START_LIVES;
        this.level = 1;
        this.flansEaten = 0;
        this.combo = 0;
        this.running = false;
        this.paused = false;
        this.lastTime = 0;
        this.spawnTimer = 0;
        this.secondSpawnIn = 0;
        this.dustTimer = 0;
        this.hitStop = 0;
        this.rafId = null;
        this.resizeRaf = null;
        this.best = this._loadBest();

        this.ui.bind({
            onStart: () => {
                this.audio.playUiClick();
                this.start();
            },
            onRestart: () => {
                this.audio.playUiClick();
                this.start();
            },
            onResume: () => {
                this.audio.playUiClick();
                this.resume();
            },
            onPause: () => {
                this.audio.playUiClick();
                this.togglePause();
            },
            onMute: () => {
                this.audio.playUiClick();
                this.toggleMute();
            }
        });

        window.addEventListener('resize', () => this._scheduleResize());
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) this.pause();
        });
        this.resize();
        this.ui.show('start');
        this.ui.updateHUD(this);

        this.assets.load().then(() => {
            if (!this.running) this.renderer.draw(this.purin, this.flanes, this.particles);
        });
    }

    _scheduleResize() {
        if (this.resizeRaf !== null) return;
        this.resizeRaf = requestAnimationFrame(() => {
            this.resizeRaf = null;
            this.resize();
        });
    }

    resize() {
        const wrapper = document.getElementById('gameWrapper');
        const width = wrapper.clientWidth;
        const height = wrapper.clientHeight;
        const previousWidth = this.renderer.width;
        this.renderer.resize(width, height);
        this.input.setWidth(width);

        if (this.purin.x === 0) this.purin.reset(width);
        else this.purin.reposition(previousWidth, width);

        const bounds = playfieldBounds(width);
        const oldBounds = playfieldBounds(previousWidth || width);
        const oldSpan = Math.max(1, oldBounds.right - oldBounds.left);
        for (const flan of this.flanes) {
            const ratio = clamp((flan.x - oldBounds.left) / oldSpan, 0, 1);
            const margin = flan.size * 0.75;
            flan.x = clamp(
                bounds.left + ratio * (bounds.right - bounds.left),
                bounds.left + margin,
                bounds.right - margin
            );
        }

        if (!this.running) this.renderer.draw(this.purin, this.flanes, this.particles);
    }

    start() {
        if (this.running) return;

        this.running = true;
        this.paused = false;
        this.score = 0;
        this.lives = CONFIG.START_LIVES;
        this.level = 1;
        this.flansEaten = 0;
        this.combo = 0;
        this.flanes.length = 0;
        this.spawnTimer = 0;
        this.secondSpawnIn = CONFIG.FIRST_SPAWN_DELAY;
        this.dustTimer = 0;
        this.hitStop = 0;
        this.particles.clear();
        this.purin.reset(this.renderer.width);
        this.input.clear();
        this.renderer.setLevel(1);
        this.ui.setBest(this.best);
        this.ui.show(null);
        this.ui.updateHUD(this);

        this.spawnFlan();
        this.audio.startMusic();

        this.lastTime = performance.now();
        this.rafId = requestAnimationFrame(timestamp => this.frame(timestamp));
    }

    frame(timestamp) {
        if (!this.running) return;

        const dt = Math.min(Math.max((timestamp - this.lastTime) / 1000, 0), CONFIG.MAX_DT);
        this.lastTime = timestamp;

        if (!this.paused) {
            if (this.hitStop > 0) this.hitStop = Math.max(0, this.hitStop - dt);
            else this.update(dt);
            this.renderer.update(dt);
        }

        this.renderer.draw(this.purin, this.flanes, this.particles);
        this.rafId = requestAnimationFrame(next => this.frame(next));
    }

    update(dt) {
        this.audio.update(dt);
        this.particles.update(dt);
        this.purin.update(dt, this.input.axis, this.renderer.width, this.input.targetX);
        this._emitDust(dt);

        this.spawnTimer += dt;
        if (this.spawnTimer >= spawnIntervalFor(this.level)) {
            this.spawnTimer = 0;
            if (this.flanes.length < CONFIG.MAX_FLANS) this.spawnFlan();
        }

        if (this.secondSpawnIn > 0) {
            this.secondSpawnIn -= dt;
            if (this.secondSpawnIn <= 0 && this.flanes.length < CONFIG.MAX_FLANS) {
                this.spawnFlan();
            }
        }

        const catchDistance = CONFIG.FLAN_BASE_SIZE * CONFIG.CATCH_RATIO;
        const catchY = this.renderer.groundY - CONFIG.PURIN_SIZE * 0.35;

        for (let i = this.flanes.length - 1; i >= 0; i--) {
            const flan = this.flanes[i];
            updateFlan(flan, dt);

            if (distance(this.purin.x, catchY, flan.x, flan.y) < catchDistance) {
                this.flanes.splice(i, 1);
                if (flan.isTrap) this.loseLife();
                else this.eatFlan(flan);
                if (!this.running) return;
                continue;
            }

            if (flan.y >= this.renderer.groundY) {
                this.flanes.splice(i, 1);
                if (!flan.isTrap) this.loseLife();
                if (!this.running) return;
            }
        }
    }

    _emitDust(dt) {
        this.dustTimer = Math.max(0, this.dustTimer - dt);
        if (this.dustTimer > 0) return;

        const dir = Math.sign(this.purin.vx) || this.purin.facing;
        const speed = moveSpeedFor(this.renderer.width);
        const fast = Math.abs(this.purin.vx) >= speed * CONFIG.DUST_SPEED_RATIO;
        if (!this.purin.justTurned && !fast) return;

        const footX = this.purin.x - dir * CONFIG.PURIN_SIZE * 0.18;
        const footY = this.renderer.groundY - 2;
        const count = this.purin.justTurned ? 4 : 1;
        for (let i = 0; i < count; i++) this.particles.dust(footX, footY, dir);
        this.dustTimer = CONFIG.DUST_INTERVAL;
    }

    spawnFlan() {
        if (!this.running || this.paused) return;
        this.flanes.push(createFlan(this.renderer.width, this.level));
    }

    eatFlan(flan) {
        this.hitStop = CONFIG.HIT_STOP;
        this.combo++;
        this.flansEaten++;
        this.purin.bounce();
        this.purin.setExpression('happy', CONFIG.HAPPY_DURATION);
        this.particles.burst(flan.x, flan.y);

        const multiplier = multiplierFor(this.combo);

        if (flan.isGolden) {
            const points = CONFIG.GOLDEN_BONUS * multiplier;
            const healed = this.lives < CONFIG.START_LIVES;

            this.score += points;
            if (healed) this.lives++;

            this.audio.playGolden();
            this.ui.celebrateGolden(flan.x, flan.y, this.renderer.width, this.renderer.height);
            this.particles.floatText(flan.x, flan.y - flan.size, healed ? `+${points} · +1 Vida` : `+${points}`);
            this.ui.updateHUD(this, { scoreChanged: true, livesChanged: healed });
        } else {
            const points = 10 * this.level * multiplier;

            this.score += points;
            this.audio.playEat(this.combo);
            this.particles.floatText(
                flan.x,
                flan.y - flan.size,
                `+${points}${multiplier > 1 ? ` x${multiplier}` : ''}`
            );
            this.ui.updateHUD(this, { scoreChanged: true });
        }

        if (this.flansEaten >= CONFIG.FLANS_PER_LEVEL) this.levelUp();
    }

    loseLife() {
        this.combo = 0;
        this.lives--;
        this.purin.bounce();
        this.purin.setExpression('hurt', CONFIG.HURT_DURATION);
        this.audio.playLose();
        this.renderer.shake();
        this.renderer.flash();
        this.ui.updateHUD(this, { livesChanged: true });

        if (this.lives <= 0) this.endGame();
    }

    levelUp() {
        this.level++;
        this.flansEaten = 0;
        this.renderer.setLevel(this.level);
        this.ui.celebrateLevel();
        this.ui.updateHUD(this);
        this.particles.floatText(
            this.renderer.width / 2,
            this.renderer.height / 2 - 40,
            `¡Nivel ${this.level}!`
        );

        if (this.level === CONFIG.TRAP_LEVEL) {
            this.ui.alert('¡CUIDADO! Flanes bomba activados');
            return;
        }

        const messages = ['', '', '¡Velocidad Dulce!', '¡Mantén el ritmo!', '¡Lluvia de Azúcar!'];
        const message = messages[Math.min(this.level, messages.length - 1)];
        if (message) this.ui.alert(message);
    }

    togglePause() {
        if (!this.running) return;
        if (this.paused) this.resume();
        else this.pause();
    }

    pause() {
        if (!this.running || this.paused) return;
        this.paused = true;
        this.input.clear();
        this.audio.stopMusic();
        this.ui.show('pause');
    }

    resume() {
        if (!this.running || !this.paused) return;
        this.paused = false;
        this.lastTime = performance.now();
        this.audio.startMusic();
        this.ui.show(null);
    }

    pauseOnBlur() {
        if (this.running && !this.paused) this.pause();
    }

    handleConfirm() {
        this.audio.playUiClick();
        if (!this.running) this.start();
        else if (this.paused) this.resume();
    }

    toggleMute() {
        this.ui.setMuted(this.audio.toggleMute());
    }

    endGame() {
        this.running = false;
        this.input.clear();
        this.audio.stopMusic();

        const record = this.score > this.best;
        if (record) {
            this.best = this.score;
            this._saveBest();
        }

        this.ui.showEnd({
            score: this.score,
            level: this.level,
            best: this.best,
            record
        });
        this.ui.show('end');
    }

    _loadBest() {
        try {
            return Number(localStorage.getItem(CONFIG.BEST_SCORE_KEY)) || 0;
        } catch {
            return 0;
        }
    }

    _saveBest() {
        try {
            localStorage.setItem(CONFIG.BEST_SCORE_KEY, String(this.best));
        } catch {
            return;
        }
    }
}
