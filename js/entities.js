import { CONFIG, fallSpeedFor, moveSpeedFor, playfieldBounds } from './config.js';
import { clamp, rnd, rndInt } from './utils.js';

export class Purin {
    constructor() {
        this.x = 0;
        this.vx = 0;
        this.facing = 1;
        this.frame = 0;
        this.frameTimer = 0;
        this.squash = 0;
        this.time = 0;
        this.expression = 'normal';
        this.expressionTimer = 0;
        this.justTurned = false;
    }

    reset(width) {
        this.x = width / 2;
        this.vx = 0;
        this.facing = 1;
        this.frame = 0;
        this.frameTimer = 0;
        this.squash = 0;
        this.time = 0;
        this.expression = 'normal';
        this.expressionTimer = 0;
        this.justTurned = false;
    }

    /** Reubica al personaje manteniendo su posición relativa dentro de la banda jugable. */
    reposition(oldWidth, newWidth) {
        const oldBounds = playfieldBounds(oldWidth);
        const newBounds = playfieldBounds(newWidth);
        const oldSpan = Math.max(1, oldBounds.right - oldBounds.left);
        const ratio = clamp((this.x - oldBounds.left) / oldSpan, 0, 1);
        this.x = newBounds.left + ratio * (newBounds.right - newBounds.left);
    }

    /** Activa una expresión temporal ('happy' o 'hurt') durante duration segundos. */
    setExpression(name, duration) {
        this.expression = name;
        this.expressionTimer = duration;
    }

    update(dt, axis, width, targetX = null) {
        const speed = moveSpeedFor(width);
        const bounds = playfieldBounds(width);
        const previousVx = this.vx;

        if (axis !== 0) {
            this.vx = axis * speed;
            this.facing = axis;
        } else if (targetX !== null) {
            const delta = clamp(targetX, bounds.left, bounds.right) - this.x;
            this.vx = clamp(delta * 8, -speed, speed);
            if (Math.abs(delta) > 4) this.facing = Math.sign(delta);
        } else {
            this.vx *= Math.exp(-CONFIG.FRICTION * dt);
            if (Math.abs(this.vx) < 1) this.vx = 0;
        }

        this.justTurned = Math.sign(previousVx) !== 0 &&
            Math.sign(this.vx) !== 0 &&
            Math.sign(previousVx) !== Math.sign(this.vx);

        this.x = clamp(
            this.x + this.vx * dt,
            bounds.left + CONFIG.PURIN_SIZE / 2,
            bounds.right - CONFIG.PURIN_SIZE / 2
        );

        this.time += dt;
        this.squash = Math.max(0, this.squash - dt * 4);

        if (this.expressionTimer > 0) {
            this.expressionTimer = Math.max(0, this.expressionTimer - dt);
            if (this.expressionTimer === 0) this.expression = 'normal';
        }

        if (Math.abs(this.vx) > 12) {
            this.frameTimer += dt;
            if (this.frameTimer >= 0.08) {
                this.frameTimer = 0;
                this.frame = (this.frame + 1) % 4;
            }
        }
    }

    get moving() {
        return Math.abs(this.vx) > 15;
    }

    bounce() {
        this.squash = 1;
    }
}

export function createFlan(width, level) {
    const size = CONFIG.FLAN_BASE_SIZE + rnd(-2, 2);
    const isTrap = level >= CONFIG.TRAP_LEVEL && Math.random() < CONFIG.TRAP_CHANCE;
    const isGolden = !isTrap && level >= CONFIG.GOLDEN_MIN_LEVEL && Math.random() < CONFIG.GOLDEN_CHANCE;
    const bounds = playfieldBounds(width);
    const margin = size * 0.75;
    const min = bounds.left + margin;
    const max = bounds.right - margin;

    return {
        x: max > min ? rnd(min, max) : width / 2,
        y: 50,
        vy: fallSpeedFor(level) * (isTrap ? 1.1 : 1),
        size,
        isTrap,
        isGolden,
        wobble: rnd(0, Math.PI * 2),
        wobbleSpeed: isTrap || isGolden ? 0 : rnd(3, 6),
        sparkle: rnd(0, Math.PI * 2),
        spawnAge: 0
    };
}

export function updateFlan(flan, dt) {
    flan.y += flan.vy * dt;
    flan.wobble += flan.wobbleSpeed * dt;
    flan.sparkle += dt * 3;
    flan.spawnAge += dt;
}

export function randomFlower(width, groundTop) {
    return {
        x: rnd(10, width - 10),
        y: rnd(groundTop + 10, groundTop + 65),
        size: rnd(5, 10),
        color: CONFIG.FLOWER_COLORS[rndInt(0, CONFIG.FLOWER_COLORS.length - 1)],
        petals: rndInt(5, 7)
    };
}
