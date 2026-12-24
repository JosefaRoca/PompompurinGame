import { CONFIG } from './config.js';
import { rnd, rndInt } from './utils.js';

export class ParticleSystem {
    constructor(assets = null) {
        this.assets = assets;
        this.items = [];
    }

    burst(x, y) {
        for (let i = 0; i < 5; i++) {
            const angle = rnd(0, Math.PI * 2);
            const speed = rnd(45, 100);

            this.items.push({
                kind: 'sprite',
                sprite: CONFIG.POINT_SPRITES[rndInt(0, CONFIG.POINT_SPRITES.length - 1)],
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 35,
                gravity: 130,
                life: rnd(0.45, 0.7),
                maxLife: 0.7,
                size: rnd(14, 22),
                rotation: rnd(-0.4, 0.4)
            });
        }
    }

    floatText(x, y, text) {
        this.items.push({
            kind: 'text',
            text,
            x,
            y,
            vx: 0,
            vy: -70,
            gravity: 0,
            life: 0.9,
            maxLife: 0.9,
            size: 22,
            rotation: 0
        });
    }

    /** Nube de polvo sutil bajo los pies al correr o cambiar de dirección. */
    dust(x, y, dir) {
        if (this.items.length >= CONFIG.MAX_PARTICLES) return;

        const life = rnd(0.25, 0.45);
        this.items.push({
            kind: 'dust',
            x: x + rnd(-6, 6),
            y: y + rnd(-2, 2),
            vx: -dir * rnd(28, 72) + rnd(-12, 12),
            vy: rnd(-38, -12),
            gravity: 95,
            life,
            maxLife: life,
            size: rnd(3, 7),
            rotation: 0
        });
    }

    update(dt) {
        for (let i = this.items.length - 1; i >= 0; i--) {
            const item = this.items[i];
            item.life -= dt;

            if (item.life <= 0) {
                this.items.splice(i, 1);
                continue;
            }

            item.x += item.vx * dt;
            item.y += item.vy * dt;
            item.vy += item.gravity * dt;
            if (item.kind === 'dust') item.size += dt * 9;
        }

        if (this.items.length > CONFIG.MAX_PARTICLES) {
            this.items.splice(0, this.items.length - CONFIG.MAX_PARTICLES);
        }
    }

    draw(ctx) {
        if (this.items.length === 0) return;

        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        for (const item of this.items) {
            const progress = 1 - item.life / item.maxLife;
            ctx.globalAlpha = Math.max(0, 1 - progress);

            if (item.kind === 'dust') {
                ctx.fillStyle = 'rgba(236, 214, 166, 0.75)';
                ctx.beginPath();
                ctx.arc(item.x, item.y, item.size, 0, Math.PI * 2);
                ctx.fill();
                continue;
            }

            if (item.kind === 'sprite') {
                const image = this.assets && this.assets.get(item.sprite);
                ctx.save();
                ctx.translate(item.x, item.y);
                ctx.rotate(item.rotation * progress);
                if (image) {
                    ctx.drawImage(image, -item.size / 2, -item.size / 2, item.size, item.size);
                } else {
                    ctx.font = `${item.size}px sans-serif`;
                    ctx.fillStyle = '#ffd93b';
                    ctx.fillText('✦', 0, 0);
                }
                ctx.restore();
                continue;
            }

            ctx.save();
            ctx.translate(item.x, item.y);
            ctx.rotate(item.rotation * progress);

            if (item.kind === 'text') {
                ctx.font = `${item.size}px 'Fredoka One', cursive`;
                ctx.lineWidth = 4;
                ctx.strokeStyle = '#ffffff';
                ctx.strokeText(item.text, 0, 0);
                ctx.fillStyle = '#c07800';
                ctx.fillText(item.text, 0, 0);
            } else {
                ctx.font = `${item.size}px sans-serif`;
                ctx.fillText(item.text, 0, 0);
            }

            ctx.restore();
        }

        ctx.restore();
    }

    clear() {
        this.items.length = 0;
    }
}
