import { CONFIG, SKY_PHASES, phaseForLevel } from './config.js';
import { randomFlower } from './entities.js';
import { clamp, easeOutCubic, rnd } from './utils.js';

export class Renderer {
    constructor(canvas, assets = null) {
        this.canvas = canvas;
        this.assets = assets;
        this.ctx = canvas.getContext('2d');
        this.skyLayer = document.createElement('canvas');
        this.skyCtx = this.skyLayer.getContext('2d');
        this.landLayer = document.createElement('canvas');
        this.landCtx = this.landLayer.getContext('2d');
        this.dpr = 1;
        this.width = 0;
        this.height = 0;
        this.groundY = 0;
        this.shakeTime = 0;
        this.flashTime = 0;
        this.flowers = [];
        this.clouds = [];
        this.stars = [];
        this.bushes = [];
        this.fencePosts = [];
        this.phase = 'day';
        this.time = 0;
    }

    resize(width, height) {
        const previousWidth = this.width;
        this.dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.width = width;
        this.height = height;
        this.groundY = height - 75;

        for (const surface of [this.canvas, this.skyLayer, this.landLayer]) {
            surface.width = Math.round(width * this.dpr);
            surface.height = Math.round(height * this.dpr);
        }

        this.canvas.style.width = `${width}px`;
        this.canvas.style.height = `${height}px`;
        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        this.skyCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        this.landCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

        this.flowers = Array.from(
            { length: CONFIG.FLOWER_COUNT },
            () => randomFlower(width, this.groundY)
        );
        this.clouds = Array.from({ length: CONFIG.CLOUD_COUNT }, (_, i) => {
            const near = i % 2 === 0;
            return {
                x: rnd(-60, width),
                y: rnd(40, Math.max(90, this.groundY * 0.42)),
                scale: near ? rnd(1, 1.45) : rnd(0.55, 0.9),
                speed: near ? rnd(14, 24) : rnd(6, 12)
            };
        });
        this.stars = Array.from({ length: CONFIG.STAR_COUNT }, () => ({
            x: rnd(0, width),
            y: rnd(25, Math.max(60, this.groundY * 0.6)),
            radius: rnd(0.8, 2),
            offset: rnd(0, Math.PI * 2)
        }));

        const bushCount = Math.max(4, Math.round(width / 160));
        this.bushes = Array.from({ length: bushCount }, (_, i) => ({
            x: (i + rnd(0.15, 0.85)) * (width / bushCount),
            radius: rnd(14, 28),
            lobes: [rnd(0.7, 1), rnd(0.55, 0.85), rnd(0.6, 0.9)]
        }));

        const postSpacing = Math.max(72, width / 14);
        this.fencePosts = [];
        for (let x = 16; x < width - 10; x += postSpacing) this.fencePosts.push(x);

        this._drawBackground();

        return previousWidth > 0 ? width / previousWidth : 1;
    }

    setLevel(level) {
        const phase = phaseForLevel(level);
        if (phase === this.phase) return;
        this.phase = phase;
        this._drawBackground();
    }

    shake() {
        this.shakeTime = CONFIG.SHAKE_DURATION;
    }

    flash() {
        this.flashTime = CONFIG.FLASH_DURATION;
    }

    update(dt) {
        this.time += dt;
        this.shakeTime = Math.max(0, this.shakeTime - dt);
        this.flashTime = Math.max(0, this.flashTime - dt);

        for (const cloud of this.clouds) {
            cloud.x += cloud.speed * dt;
            if (cloud.x - 70 * cloud.scale > this.width) cloud.x = -70 * cloud.scale;
        }
    }

    draw(purin, flanes, particles) {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.width, this.height);
        ctx.save();

        if (this.shakeTime > 0) {
            const strength = CONFIG.SHAKE_MAGNITUDE * (this.shakeTime / CONFIG.SHAKE_DURATION);
            ctx.translate(rnd(-strength, strength), rnd(-strength * 0.6, strength * 0.6));
        }

        ctx.drawImage(this.skyLayer, 0, 0, this.width, this.height);
        this._drawSkyLayer(ctx);
        ctx.drawImage(this.landLayer, 0, 0, this.width, this.height);
        this._drawShadows(ctx, purin, flanes);

        for (const flan of flanes) this._drawFlan(ctx, flan);
        this._drawPurin(ctx, purin);
        particles.draw(ctx);

        ctx.restore();

        if (this.flashTime > 0) {
            const alpha = 0.35 * (this.flashTime / CONFIG.FLASH_DURATION);
            ctx.fillStyle = `rgba(255, 70, 70, ${alpha})`;
            ctx.fillRect(0, 0, this.width, this.height);
        }
    }

    _drawSkyLayer(ctx) {
        const palette = SKY_PHASES[this.phase];

        if (palette.stars) {
            ctx.save();
            for (const star of this.stars) {
                const alpha = Math.max(0, 0.35 + 0.35 * Math.sin(this.time * 2 + star.offset));
                ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
                ctx.beginPath();
                ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        ctx.save();
        ctx.fillStyle = palette.cloud;
        for (const cloud of this.clouds) {
            const scale = cloud.scale;
            ctx.beginPath();
            ctx.ellipse(cloud.x, cloud.y, 34 * scale, 12 * scale, 0, 0, Math.PI * 2);
            ctx.ellipse(cloud.x + 24 * scale, cloud.y - 7 * scale, 25 * scale, 15 * scale, 0, 0, Math.PI * 2);
            ctx.ellipse(cloud.x - 24 * scale, cloud.y + 2 * scale, 23 * scale, 10 * scale, 0, 0, Math.PI * 2);
            ctx.ellipse(cloud.x + 2 * scale, cloud.y - 12 * scale, 18 * scale, 12 * scale, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    _drawShadows(ctx, purin, flanes) {
        ctx.save();

        ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
        ctx.beginPath();
        ctx.ellipse(
            purin.x,
            this.groundY + 2,
            CONFIG.PURIN_SIZE * 0.45 * (1 + purin.squash * 0.12),
            CONFIG.PURIN_SIZE * 0.1,
            0,
            0,
            Math.PI * 2
        );
        ctx.fill();

        for (const flan of flanes) {
            const progress = clamp((flan.y - 50) / Math.max(1, this.groundY - 50), 0, 1);
            const radius = flan.size * (0.16 + progress * 0.34);
            ctx.fillStyle = `rgba(0, 0, 0, ${0.05 + progress * 0.13})`;
            ctx.beginPath();
            ctx.ellipse(flan.x, this.groundY + 2, radius, radius * 0.24, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }

    _drawBackground() {
        this._drawSkyBackdrop();
        this._drawLandscape();
    }

    _drawSkyBackdrop() {
        const ctx = this.skyCtx;
        const { width: W, height: H, groundY } = this;
        const palette = SKY_PHASES[this.phase];

        const sky = ctx.createLinearGradient(0, 0, 0, groundY);
        sky.addColorStop(0, palette.sky[0]);
        sky.addColorStop(0.45, palette.sky[1]);
        sky.addColorStop(1, palette.sky[2]);
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        const sunX = W * palette.sunX;
        const sunY = H * palette.sunY;
        const sun = ctx.createRadialGradient(sunX, sunY, 5, sunX, sunY, palette.sunRadius);
        sun.addColorStop(0, palette.sunCenter);
        sun.addColorStop(0.5, palette.sunMid);
        sun.addColorStop(1, palette.sunEdge);
        ctx.fillStyle = sun;
        ctx.beginPath();
        ctx.arc(sunX, sunY, palette.sunRadius, 0, Math.PI * 2);
        ctx.fill();
    }

    _drawHill(ctx, color, baseY, amplitude, phaseOffset) {
        const { width: W, height: H } = this;
        const steps = 5;
        const stepW = (W + 40) / steps;

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(-20, H);
        ctx.lineTo(-20, baseY);

        for (let i = 0; i < steps; i++) {
            const x0 = -20 + i * stepW;
            const x1 = x0 + stepW;
            const peak = baseY - amplitude * (0.55 + 0.45 * Math.sin(i * 1.7 + phaseOffset));
            const endY = baseY + Math.sin(i * 2.3 + phaseOffset) * 6;
            ctx.quadraticCurveTo(x0 + stepW * 0.5, peak, x1, endY);
        }

        ctx.lineTo(W + 20, H);
        ctx.closePath();
        ctx.fill();
    }

    _drawLandscape() {
        const ctx = this.landCtx;
        const { width: W, height: H, groundY } = this;
        const palette = SKY_PHASES[this.phase];

        ctx.clearRect(0, 0, W, H);

        this._drawHill(ctx, palette.hillFar, groundY - 26, Math.min(72, H * 0.1), 0.4);
        this._drawHill(ctx, palette.hillNear, groundY - 10, Math.min(42, H * 0.06), 2.1);

        ctx.save();
        ctx.fillStyle = palette.fence;
        ctx.fillRect(0, groundY - 19, W, 4);
        ctx.fillRect(0, groundY - 10, W, 4);
        for (const x of this.fencePosts) {
            ctx.fillRect(x, groundY - 27, 7, 29);
        }
        ctx.restore();

        ctx.save();
        ctx.fillStyle = palette.bush;
        for (const bush of this.bushes) {
            const r = bush.radius;
            ctx.beginPath();
            ctx.ellipse(bush.x, groundY - r * 0.35, r * bush.lobes[0], r * 0.7, 0, 0, Math.PI * 2);
            ctx.ellipse(bush.x - r * 0.6, groundY - r * 0.2, r * bush.lobes[1], r * 0.55, 0, 0, Math.PI * 2);
            ctx.ellipse(bush.x + r * 0.6, groundY - r * 0.2, r * bush.lobes[2], r * 0.55, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();

        ctx.save();
        const grass = ctx.createLinearGradient(0, groundY, 0, H);
        grass.addColorStop(0, palette.grass[0]);
        grass.addColorStop(0.2, palette.grass[1]);
        grass.addColorStop(1, palette.grass[2]);
        ctx.fillStyle = grass;
        ctx.fillRect(0, groundY, W, H - groundY);

        ctx.fillStyle = palette.grassEdge;
        ctx.fillRect(0, groundY, W, 4);
        ctx.restore();

        for (const flower of this.flowers) {
            ctx.save();
            ctx.translate(flower.x, flower.y);

            ctx.strokeStyle = '#4b8226';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(0, 15);
            ctx.stroke();

            ctx.fillStyle = flower.color;
            for (let petal = 0; petal < flower.petals; petal++) {
                ctx.rotate((Math.PI * 2) / flower.petals);
                ctx.beginPath();
                ctx.ellipse(flower.size * 1.1, 0, flower.size * 0.7, flower.size * 0.4, 0, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.fillStyle = '#ffd32c';
            ctx.beginPath();
            ctx.arc(0, 0, flower.size * 0.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    _drawPurin(ctx, purin) {
        const { x, facing, frame, squash, time, expression } = purin;
        const y = this.groundY;
        const s = CONFIG.PURIN_SIZE;
        const moving = purin.moving;
        const bob = moving ? Math.sin(frame * Math.PI / 2) * 4 : Math.sin(time * 6.3);

        ctx.save();
        ctx.translate(x, y);
        if (facing < 0) ctx.scale(-1, 1);
        if (expression === 'hurt') ctx.translate(Math.sin(time * 45) * 1.8, 0);
        if (squash > 0) ctx.scale(1 + squash * 0.14, 1 - squash * 0.16);

        const sprite = this.assets && this.assets.get(`mochi-${expression}`);
        if (sprite) {
            const spriteBob = moving ? Math.sin(frame * Math.PI / 2) * 3 : Math.sin(time * 6.3) * 1.5;
            const size = s * 1.35;
            ctx.drawImage(sprite, -size / 2, -size * 0.94 + spriteBob, size, size);
            ctx.restore();
            return;
        }

        ctx.fillStyle = '#f5c530';
        ctx.strokeStyle = '#b88a00';
        ctx.lineWidth = 2;
        const step = moving ? Math.sin(frame * Math.PI) * 5 : 0;
        ctx.beginPath();
        ctx.arc(-s * 0.2, -5 + step, s * 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(s * 0.2, -5 - step, s * 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, -s * 0.42 + bob, s * 0.42, 0, Math.PI * 2);
        ctx.fillStyle = '#ffe56f';
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#5a3300';
        ctx.beginPath();
        ctx.ellipse(0, -s * 0.82 + bob, s * 0.16, s * 0.07, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, -s * 0.86 + bob, s * 0.04, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffe56f';
        ctx.save();
        ctx.translate(-s * 0.38, -s * 0.5 + bob);
        ctx.rotate(0.3);
        ctx.beginPath();
        ctx.ellipse(0, 0, s * 0.1, s * 0.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        ctx.save();
        ctx.translate(s * 0.38, -s * 0.5 + bob);
        ctx.rotate(-0.3);
        ctx.beginPath();
        ctx.ellipse(0, 0, s * 0.1, s * 0.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        const eyeY = -s * 0.45 + bob;
        const mouthY = -s * 0.37 + bob;
        ctx.strokeStyle = '#3d2000';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';

        if (expression === 'happy') {
            for (const cx of [-s * 0.15, s * 0.15]) {
                ctx.beginPath();
                ctx.moveTo(cx - s * 0.055, eyeY + s * 0.02);
                ctx.lineTo(cx, eyeY - s * 0.035);
                ctx.lineTo(cx + s * 0.055, eyeY + s * 0.02);
                ctx.stroke();
            }
            ctx.fillStyle = '#3d2000';
            ctx.beginPath();
            ctx.arc(0, mouthY - s * 0.01, s * 0.07, 0.1, Math.PI - 0.1);
            ctx.closePath();
            ctx.fill();
        } else if (expression === 'hurt') {
            ctx.beginPath();
            ctx.moveTo(-s * 0.2, eyeY - s * 0.04);
            ctx.lineTo(-s * 0.1, eyeY);
            ctx.lineTo(-s * 0.2, eyeY + s * 0.04);
            ctx.moveTo(s * 0.2, eyeY - s * 0.04);
            ctx.lineTo(s * 0.1, eyeY);
            ctx.lineTo(s * 0.2, eyeY + s * 0.04);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(0, mouthY + s * 0.04, s * 0.045, Math.PI + 0.2, -0.2);
            ctx.stroke();
        } else {
            ctx.fillStyle = '#3d2000';
            ctx.beginPath();
            ctx.arc(-s * 0.15, eyeY, s * 0.04, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(s * 0.15, eyeY, s * 0.04, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(0, -s * 0.4 + bob, s * 0.025, 0, Math.PI * 2);
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(-s * 0.04, mouthY, s * 0.04, 0.2, Math.PI - 0.2);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(s * 0.04, mouthY, s * 0.04, 0.2, Math.PI - 0.2);
            ctx.stroke();
        }

        ctx.fillStyle = expression === 'happy'
            ? 'rgba(255, 120, 150, 0.9)'
            : expression === 'hurt'
                ? 'rgba(160, 190, 220, 0.65)'
                : 'rgba(255, 160, 175, 0.75)';
        ctx.beginPath();
        ctx.ellipse(-s * 0.24, mouthY, s * 0.06, s * 0.04, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(s * 0.24, mouthY, s * 0.06, s * 0.04, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    _drawFlan(ctx, flan) {
        const { x, y, size: s, isTrap } = flan;
        const tilt = isTrap ? 0 : Math.sin(flan.wobble) * 0.08;
        const sprite = this.assets && this.assets.get(
            flan.isGolden ? 'flan-gold' : isTrap ? 'flan-bomb' : 'flan'
        );

        if (sprite) {
            const entry = easeOutCubic(clamp((flan.spawnAge ?? 1) / CONFIG.FLAN_ENTRY_DURATION, 0, 1));
            const size = s * 1.15;
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(tilt * 0.8);
            ctx.globalAlpha = entry;
            ctx.scale(0.45 + 0.55 * entry, 0.45 + 0.55 * entry);
            ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
            ctx.restore();
            return;
        }

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(tilt);

        if (flan.isGolden) {
            ctx.fillStyle = 'rgba(255, 230, 120, 0.28)';
            ctx.beginPath();
            ctx.arc(0, -s * 0.5, s * 0.52, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffd93b';
            ctx.strokeStyle = '#b8860b';
            ctx.lineWidth = 2.5;
        } else if (isTrap) {
            ctx.fillStyle = 'rgba(255, 60, 60, 0.2)';
            ctx.beginPath();
            ctx.arc(0, -s * 0.6, s * 0.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ff4d4d';
            ctx.strokeStyle = '#b30000';
            ctx.lineWidth = 2.5;
        } else {
            ctx.fillStyle = '#fbd96d';
            ctx.strokeStyle = '#c99e18';
            ctx.lineWidth = 2;
        }

        ctx.beginPath();
        ctx.moveTo(-s * 0.4, s * 0.3);
        ctx.lineTo(-s * 0.3, -s * 0.2);
        ctx.quadraticCurveTo(0, -s * 0.3, s * 0.3, -s * 0.2);
        ctx.lineTo(s * 0.4, s * 0.3);
        ctx.quadraticCurveTo(0, s * 0.4, -s * 0.4, s * 0.3);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = flan.isGolden ? '#c98b1b' : isTrap ? '#990000' : '#b06d2b';
        ctx.beginPath();
        ctx.moveTo(-s * 0.3, -s * 0.2);
        ctx.quadraticCurveTo(0, -s * 0.3, s * 0.3, -s * 0.2);
        ctx.quadraticCurveTo(s * 0.25, -s * 0.05, 0, -s * 0.05);
        ctx.quadraticCurveTo(-s * 0.25, -s * 0.05, -s * 0.3, -s * 0.2);
        ctx.fill();

        const faceColor = flan.isGolden ? '#5a3a00' : isTrap ? '#ffffff' : '#4a2a00';
        ctx.fillStyle = faceColor;
        ctx.beginPath();
        ctx.arc(-s * 0.1, s * 0.05, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(s * 0.1, s * 0.05, 2.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = faceColor;
        ctx.lineWidth = 1.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (isTrap) {
            ctx.moveTo(-s * 0.05, s * 0.12);
            ctx.lineTo(s * 0.05, s * 0.08);
        } else {
            ctx.arc(0, s * 0.1, s * 0.06, 0.2, Math.PI - 0.2);
        }
        ctx.stroke();

        if (flan.isGolden) {
            ctx.save();
            ctx.rotate(flan.sparkle);
            ctx.strokeStyle = '#fff8d0';
            ctx.lineWidth = 2;
            const radius = s * 0.52;
            for (let i = 0; i < 4; i++) {
                ctx.rotate(Math.PI / 2);
                ctx.beginPath();
                ctx.moveTo(radius, 0);
                ctx.lineTo(radius + 7, 0);
                ctx.stroke();
            }
            ctx.restore();
        }

        ctx.restore();
    }
}
