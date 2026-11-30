import { CONFIG } from './config.js';
import { randomFlower } from './entities.js';
import { rnd } from './utils.js';

export class Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.background = document.createElement('canvas');
        this.bgCtx = this.background.getContext('2d');
        this.dpr = 1;
        this.width = 0;
        this.height = 0;
        this.groundY = 0;
        this.shakeTime = 0;
        this.flashTime = 0;
        this.flowers = [];
    }

    resize(width, height) {
        const previousWidth = this.width;
        this.dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.width = width;
        this.height = height;
        this.groundY = height - 75;

        for (const surface of [this.canvas, this.background]) {
            surface.width = Math.round(width * this.dpr);
            surface.height = Math.round(height * this.dpr);
        }

        this.canvas.style.width = `${width}px`;
        this.canvas.style.height = `${height}px`;
        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        this.bgCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

        this.flowers = Array.from(
            { length: CONFIG.FLOWER_COUNT },
            () => randomFlower(width, this.groundY)
        );
        this._drawBackground();

        return previousWidth > 0 ? width / previousWidth : 1;
    }

    shake() {
        this.shakeTime = CONFIG.SHAKE_DURATION;
    }

    flash() {
        this.flashTime = CONFIG.FLASH_DURATION;
    }

    update(dt) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
        this.flashTime = Math.max(0, this.flashTime - dt);
    }

    draw(purin, flanes, particles) {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.width, this.height);
        ctx.save();

        if (this.shakeTime > 0) {
            const strength = CONFIG.SHAKE_MAGNITUDE * (this.shakeTime / CONFIG.SHAKE_DURATION);
            ctx.translate(rnd(-strength, strength), rnd(-strength * 0.6, strength * 0.6));
        }

        ctx.drawImage(this.background, 0, 0, this.width, this.height);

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

    _drawBackground() {
        const ctx = this.bgCtx;
        const { width: W, height: H, groundY } = this;

        const sky = ctx.createLinearGradient(0, 0, 0, groundY);
        sky.addColorStop(0, '#fff3da');
        sky.addColorStop(0.3, '#e3f7ff');
        sky.addColorStop(1, '#c8f2e2');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        ctx.save();
        const sun = ctx.createRadialGradient(W * 0.2, H * 0.2, 5, W * 0.2, H * 0.2, 60);
        sun.addColorStop(0, 'rgba(255, 255, 220, 1)');
        sun.addColorStop(0.5, 'rgba(255, 243, 180, 0.4)');
        sun.addColorStop(1, 'rgba(255, 243, 180, 0)');
        ctx.fillStyle = sun;
        ctx.beginPath();
        ctx.arc(W * 0.2, H * 0.2, 60, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.fillStyle = 'rgba(150, 210, 80, 0.65)';
        ctx.beginPath();
        ctx.arc(0, 0, 110, 0, Math.PI * 2);
        ctx.arc(W, 0, 80, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(110, 185, 55, 0.8)';
        ctx.beginPath();
        ctx.arc(-20, -10, 90, 0, Math.PI * 2);
        ctx.arc(W + 10, -20, 65, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        const grass = ctx.createLinearGradient(0, groundY, 0, H);
        grass.addColorStop(0, '#7bc44c');
        grass.addColorStop(0.2, '#5da132');
        grass.addColorStop(1, '#3f741f');
        ctx.fillStyle = grass;
        ctx.fillRect(0, groundY, W, H - groundY);

        ctx.fillStyle = '#9be366';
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
        const { x, facing, frame, squash, time } = purin;
        const y = this.groundY;
        const s = CONFIG.PURIN_SIZE;
        const moving = purin.moving;
        const bob = moving ? Math.sin(frame * Math.PI / 2) * 4 : Math.sin(time * 6.3);

        ctx.save();
        ctx.translate(x, y);
        if (facing < 0) ctx.scale(-1, 1);
        if (squash > 0) ctx.scale(1 + squash * 0.14, 1 - squash * 0.16);

        ctx.beginPath();
        ctx.ellipse(0, -2, s * 0.45, s * 0.1, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        ctx.fill();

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

        ctx.fillStyle = '#3d2000';
        ctx.beginPath();
        ctx.arc(-s * 0.15, -s * 0.45 + bob, s * 0.04, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(s * 0.15, -s * 0.45 + bob, s * 0.04, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, -s * 0.4 + bob, s * 0.025, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#3d2000';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(-s * 0.04, -s * 0.37 + bob, s * 0.04, 0.2, Math.PI - 0.2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(s * 0.04, -s * 0.37 + bob, s * 0.04, 0.2, Math.PI - 0.2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(255,160,175,0.75)';
        ctx.beginPath();
        ctx.ellipse(-s * 0.24, -s * 0.37 + bob, s * 0.06, s * 0.04, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(s * 0.24, -s * 0.37 + bob, s * 0.06, s * 0.04, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    _drawFlan(ctx, flan) {
        const { x, y, size: s, isTrap } = flan;
        const tilt = isTrap ? 0 : Math.sin(flan.wobble) * 0.08;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(tilt);

        if (isTrap) {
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

        ctx.fillStyle = isTrap ? '#990000' : '#b06d2b';
        ctx.beginPath();
        ctx.moveTo(-s * 0.3, -s * 0.2);
        ctx.quadraticCurveTo(0, -s * 0.3, s * 0.3, -s * 0.2);
        ctx.quadraticCurveTo(s * 0.25, -s * 0.05, 0, -s * 0.05);
        ctx.quadraticCurveTo(-s * 0.25, -s * 0.05, -s * 0.3, -s * 0.2);
        ctx.fill();

        ctx.fillStyle = isTrap ? '#ffffff' : '#4a2a00';
        ctx.beginPath();
        ctx.arc(-s * 0.1, s * 0.05, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(s * 0.1, s * 0.05, 2.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = isTrap ? '#ffffff' : '#4a2a00';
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

        ctx.restore();
    }
}
