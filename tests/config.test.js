import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
    CONFIG, fallSpeedFor, moveSpeedFor, multiplierFor, phaseForLevel,
    playfieldBounds, spawnIntervalFor
} from '../js/config.js';

describe('config', () => {
    it('moveSpeedFor acota la velocidad y escala con el ancho', () => {
        assert.equal(moveSpeedFor(200), CONFIG.MOVE_SPEED_MIN);
        assert.equal(moveSpeedFor(4000), CONFIG.MOVE_SPEED_MAX);
        assert.equal(moveSpeedFor(800), 680);
    });

    it('playfieldBounds centra la banda en pantallas anchas', () => {
        assert.deepEqual(playfieldBounds(390), { left: 0, right: 390 });
        assert.deepEqual(playfieldBounds(1920), { left: 410, right: 1510 });
    });

    it('fallSpeedFor aumenta con el nivel', () => {
        assert.equal(fallSpeedFor(1), CONFIG.FALL_BASE + CONFIG.FALL_PER_LEVEL);
        assert.ok(fallSpeedFor(10) > fallSpeedFor(1));
    });

    it('spawnIntervalFor respeta el mínimo', () => {
        assert.ok(Math.abs(spawnIntervalFor(1) - 2.05) < 1e-9);
        assert.equal(spawnIntervalFor(50), CONFIG.SPAWN_MIN);
    });

    it('phaseForLevel cambia en los umbrales', () => {
        assert.equal(phaseForLevel(1), 'day');
        assert.equal(phaseForLevel(CONFIG.SUNSET_LEVEL), 'sunset');
        assert.equal(phaseForLevel(CONFIG.TRAP_LEVEL), 'night');
    });

    it('multiplierFor sube cada COMBO_STEP hasta COMBO_MAX', () => {
        assert.equal(multiplierFor(0), 1);
        assert.equal(multiplierFor(CONFIG.COMBO_STEP), 2);
        assert.equal(multiplierFor(100), CONFIG.COMBO_MAX);
    });
});
