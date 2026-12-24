import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { clamp, distance, easeOutCubic, formatScore, rnd, rndInt } from '../js/utils.js';

describe('utils', () => {
    it('clamp acota valores a los límites', () => {
        assert.equal(clamp(-5, 0, 10), 0);
        assert.equal(clamp(15, 0, 10), 10);
        assert.equal(clamp(4, 0, 10), 4);
    });

    it('rnd devuelve valores dentro del intervalo', () => {
        for (let i = 0; i < 50; i++) {
            const value = rnd(2, 5);
            assert.ok(value >= 2 && value < 5);
        }
    });

    it('rndInt devuelve enteros inclusivos', () => {
        const original = Math.random;
        Math.random = () => 0.99;
        try {
            assert.equal(rndInt(1, 4), 4);
        } finally {
            Math.random = original;
        }
        for (let i = 0; i < 50; i++) {
            const value = rndInt(1, 4);
            assert.ok(Number.isInteger(value) && value >= 1 && value <= 4);
        }
    });

    it('distance calcula la hipotenusa', () => {
        assert.equal(distance(0, 0, 3, 4), 5);
    });

    it('easeOutCubic interpola de 0 a 1', () => {
        assert.equal(easeOutCubic(0), 0);
        assert.equal(easeOutCubic(1), 1);
        assert.ok(easeOutCubic(0.5) > 0.5);
    });

    it('formatScore rellena con ceros a 4 dígitos', () => {
        assert.equal(formatScore(7), '0007');
        assert.equal(formatScore(12345), '12345');
    });
});
