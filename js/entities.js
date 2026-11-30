import { CONFIG, fallSpeedFor } from './config.js';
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
    }

    reset(width) {
        this.x = width / 2;
        this.vx = 0;
        this.facing = 1;
        this.frame = 0;
        this.frameTimer = 0;
        this.squash = 0;
        this.time = 0;
    }

    resize(scale) {
        this.x *= scale;
    }

    update(dt, axis, width, targetX = null) {
        if (axis !== 0) {
            this.vx = axis * CONFIG.MOVE_SPEED;
            this.facing = axis;
        } else if (targetX !== null) {
            const delta = targetX - this.x;
            this.vx = clamp(delta * 8, -CONFIG.MOVE_SPEED, CONFIG.MOVE_SPEED);
            if (Math.abs(delta) > 4) this.facing = Math.sign(delta);
        } else {
            this.vx *= Math.exp(-CONFIG.FRICTION * dt);
            if (Math.abs(this.vx) < 1) this.vx = 0;
        }

        this.x = clamp(
            this.x + this.vx * dt,
            CONFIG.PURIN_SIZE / 2,
            width - CONFIG.PURIN_SIZE / 2
        );

        this.time += dt;
        this.squash = Math.max(0, this.squash - dt * 4);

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

    return {
        x: width > size * 2 ? rnd(size, width - size) : width / 2,
        y: 50,
        vy: fallSpeedFor(level) * (isTrap ? 1.1 : 1),
        size,
        isTrap,
        isGolden,
        wobble: rnd(0, Math.PI * 2),
        wobbleSpeed: isTrap || isGolden ? 0 : rnd(3, 6),
        sparkle: rnd(0, Math.PI * 2)
    };
}

export function updateFlan(flan, dt) {
    flan.y += flan.vy * dt;
    flan.wobble += flan.wobbleSpeed * dt;
    flan.sparkle += dt * 3;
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
