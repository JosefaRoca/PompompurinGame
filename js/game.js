import { CONFIG, spawnIntervalFor, multiplierFor } from './config.js';
import { clamp, distance } from './utils.js';
import { Input } from './input.js';
import { AudioManager } from './audio.js';
import { ParticleSystem } from './particles.js';
import { Renderer } from './renderer.js';
import { Purin, createFlan, updateFlan } from './entities.js';
import { UI } from './ui.js';

export class Game {
    constructor(canvas) {
        this.renderer = new Renderer(canvas);
        this.particles = new ParticleSystem();
        this.audio = new AudioManager();
        this.ui = new UI();
        this.purin = new Purin();
        this.input = new Input({
            onPause: () => this.togglePause(),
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
        this.rafId = null;
        this.best = this._loadBest();

        this.ui.bind({
            onStart: () => this.start(),
            onRestart: () => this.start(),
            onResume: () => this.resume(),
            onPause: () => this.togglePause(),
            onMute: () => this.toggleMute()
        });

        window.addEventListener('resize', () => this.resize());
        this.resize();
        this.ui.show('start');
        this.ui.updateHUD(this);
    }

    resize() {
        const wrapper = document.getElementById('gameWrapper');
        const width = wrapper.clientWidth;
        const height = wrapper.clientHeight;
        const scale = this.renderer.resize(width, height);
        this.input.setWidth(width);

        if (this.purin.x === 0) this.purin.reset(width);
        else this.purin.resize(scale);

        for (const flan of this.flanes) {
            flan.x = clamp(flan.x * scale, flan.size, width - flan.size);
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
            this.update(dt);
            this.renderer.update(dt);
        }

        this.renderer.draw(this.purin, this.flanes, this.particles);
        this.rafId = requestAnimationFrame(next => this.frame(next));
    }

    update(dt) {
        this.audio.update(dt);
        this.particles.update(dt);
        this.purin.update(dt, this.input.axis, this.renderer.width, this.input.targetX);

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

    spawnFlan() {
        if (!this.running || this.paused) return;
        this.flanes.push(createFlan(this.renderer.width, this.level));
    }

    eatFlan(flan) {
        this.combo++;
        this.flansEaten++;
        this.purin.bounce();
        this.particles.burst(flan.x, flan.y);

        const multiplier = multiplierFor(this.combo);

        if (flan.isGolden) {
            const points = CONFIG.GOLDEN_BONUS * multiplier;
            const healed = this.lives < CONFIG.START_LIVES;

            this.score += points;
            if (healed) this.lives++;

            this.audio.playGolden();
            this.ui.celebrateGolden(flan.x, flan.y, this.renderer.width, this.renderer.height);
            this.particles.floatText(flan.x, flan.y - flan.size, healed ? `+${points} 🌟 ❤️` : `+${points} 🌟`);
            this.ui.updateHUD(this, { scoreChanged: true, livesChanged: healed });
        } else {
            const points = 10 * this.level * multiplier;

            this.score += points;
            this.audio.playEat(this.combo);
            this.particles.floatText(
                flan.x,
                flan.y - flan.size,
                `+${points}${multiplier > 1 ? ` x${multiplier}` : ''} ✨`
            );
            this.ui.updateHUD(this, { scoreChanged: true });
        }

        if (this.flansEaten >= CONFIG.FLANS_PER_LEVEL) this.levelUp();
    }

    loseLife() {
        this.combo = 0;
        this.lives--;
        this.purin.bounce();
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
            `¡Nivel ${this.level}! ⚡`
        );

        if (this.level === CONFIG.TRAP_LEVEL) {
            this.ui.alert('🚨 ¡CUIDADO! Flanes sorpresa activados 💥');
            return;
        }

        const messages = ['', '', '¡Velocidad Dulce! ⚡', '¡Mantén el ritmo! 🎵', '¡Lluvia de Azúcar! 🔥'];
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
