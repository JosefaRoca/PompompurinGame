import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CONFIG, playfieldBounds } from '../js/config.js';
import { Purin, createFlan, updateFlan } from '../js/entities.js';

describe('Purin', () => {
    it('reset sitúa al personaje en el centro y estado neutral', () => {
        const purin = new Purin();
        purin.setExpression('happy', 0.4);
        purin.reset(390);
        assert.equal(purin.x, 195);
        assert.equal(purin.vx, 0);
        assert.equal(purin.expression, 'normal');
    });

    it('reposition conserva la posición relativa en la banda jugable', () => {
        const purin = new Purin();
        purin.reset(1920);
        purin.reposition(1920, 390);
        assert.equal(purin.x, 195);
    });

    it('update respeta los límites y agota la expresión temporal', () => {
        const purin = new Purin();
        purin.reset(390);
        purin.setExpression('hurt', 0.1);
        for (let i = 0; i < 20; i++) purin.update(0.016, 1, 390);
        const bounds = playfieldBounds(390);
        assert.ok(purin.x <= bounds.right - CONFIG.PURIN_SIZE / 2);
        assert.equal(purin.expression, 'normal');
    });

    it('bounce activa squash y moving refleja la velocidad', () => {
        const purin = new Purin();
        purin.reset(390);
        purin.bounce();
        assert.equal(purin.squash, 1);
        purin.update(0.016, 1, 390);
        assert.equal(purin.moving, true);
    });
});

describe('createFlan', () => {
    it('crea flanes dentro de la banda jugable', () => {
        for (let i = 0; i < 30; i++) {
            const flan = createFlan(1920, 1);
            const bounds = playfieldBounds(1920);
            assert.ok(flan.x >= bounds.left && flan.x <= bounds.right);
            assert.equal(flan.isTrap, false);
            assert.equal(flan.isGolden, false);
            assert.equal(flan.spawnAge, 0);
        }
    });

    it('fuerza flanes bomba desde el nivel de trampas', () => {
        const original = Math.random;
        Math.random = () => 0.01;
        try {
            const flan = createFlan(390, CONFIG.TRAP_LEVEL);
            assert.equal(flan.isTrap, true);
            assert.ok(flan.vy > 0);
        } finally {
            Math.random = original;
        }
    });

    it('updateFlan avanza caída y tiempo de entrada', () => {
        const flan = createFlan(390, 1);
        const y = flan.y;
        updateFlan(flan, 0.1);
        assert.equal(flan.y, y + flan.vy * 0.1);
        assert.ok(Math.abs(flan.spawnAge - 0.1) < 1e-9);
    });
});
