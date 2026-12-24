import { clamp } from './utils.js';

export const CONFIG = Object.freeze({
    PURIN_SIZE: 65,
    FLAN_BASE_SIZE: 58,
    FLANS_PER_LEVEL: 5,
    START_LIVES: 3,
    TRAP_LEVEL: 10,
    TRAP_CHANCE: 0.35,
    MAX_FLANS: 4,
    MOVE_SPEED_MIN: 420,
    MOVE_SPEED_MAX: 820,
    MOVE_SPEED_RATIO: 0.85,
    PLAYFIELD_MAX_WIDTH: 1100,
    FRICTION: 36,
    FALL_BASE: 140,
    FALL_PER_LEVEL: 15,
    SPAWN_BASE: 2.2,
    SPAWN_MIN: 0.6,
    SPAWN_STEP: 0.15,
    FIRST_SPAWN_DELAY: 0.35,
    CATCH_RATIO: 0.85,
    MAX_DT: 0.05,
    SHAKE_DURATION: 0.28,
    SHAKE_MAGNITUDE: 7,
    FLASH_DURATION: 0.22,
    FLOWER_COUNT: 35,
    CLOUD_COUNT: 4,
    STAR_COUNT: 40,
    COMBO_STEP: 3,
    COMBO_MAX: 5,
    GOLDEN_CHANCE: 0.08,
    GOLDEN_MIN_LEVEL: 3,
    GOLDEN_BONUS: 100,
    SUNSET_LEVEL: 5,
    HAPPY_DURATION: 0.4,
    HURT_DURATION: 0.5,
    DUST_INTERVAL: 0.055,
    DUST_SPEED_RATIO: 0.7,
    MAX_PARTICLES: 160,
    HIT_STOP: 0.06,
    FLAN_ENTRY_DURATION: 0.22,
    POINT_SPRITES: ['sparkle', 'star', 'heart'],
    FLOWER_COLORS: ['#ff6b8b', '#ff4757', '#ffffff', '#ffa502', '#1e90ff', '#ed4c67'],
    BEST_SCORE_KEY: 'pompompurin.bestScore'
});

export const SKY_PHASES = Object.freeze({
    day: {
        sky: ['#fff3da', '#e3f7ff', '#c8f2e2'],
        sunCenter: 'rgba(255, 255, 220, 1)',
        sunMid: 'rgba(255, 243, 180, 0.4)',
        sunEdge: 'rgba(255, 243, 180, 0)',
        sunX: 0.2,
        sunY: 0.2,
        sunRadius: 60,
        leaves: ['rgba(150, 210, 80, 0.65)', 'rgba(110, 185, 55, 0.8)'],
        hillFar: '#a9dd8c',
        hillNear: '#85c963',
        bush: '#5fa83d',
        fence: '#b98a54',
        grass: ['#7bc44c', '#5da132', '#3f741f'],
        grassEdge: '#9be366',
        cloud: 'rgba(255, 255, 255, 0.85)',
        stars: false
    },
    sunset: {
        sky: ['#ffd9a0', '#ffc1a8', '#f6d9b0'],
        sunCenter: 'rgba(255, 240, 180, 1)',
        sunMid: 'rgba(255, 160, 90, 0.45)',
        sunEdge: 'rgba(255, 140, 80, 0)',
        sunX: 0.3,
        sunY: 0.3,
        sunRadius: 80,
        leaves: ['rgba(180, 170, 70, 0.6)', 'rgba(150, 120, 55, 0.75)'],
        hillFar: '#c8b874',
        hillNear: '#9aa455',
        bush: '#758c3a',
        fence: '#a4784a',
        grass: ['#8fae48', '#6f8f2e', '#4a6a1c'],
        grassEdge: '#bcd96a',
        cloud: 'rgba(255, 225, 205, 0.8)',
        stars: false
    },
    night: {
        sky: ['#1d2a4d', '#2c3e65', '#40587a'],
        sunCenter: 'rgba(245, 248, 255, 1)',
        sunMid: 'rgba(200, 220, 255, 0.35)',
        sunEdge: 'rgba(180, 210, 255, 0)',
        sunX: 0.78,
        sunY: 0.16,
        sunRadius: 50,
        leaves: ['rgba(35, 70, 55, 0.75)', 'rgba(25, 55, 45, 0.85)'],
        hillFar: '#33594a',
        hillNear: '#274739',
        bush: '#1d382c',
        fence: '#5b4a3a',
        grass: ['#3e6b45', '#2d5236', '#1c3a27'],
        grassEdge: '#5d9260',
        cloud: 'rgba(180, 195, 220, 0.35)',
        stars: true
    }
});

export const fallSpeedFor = level => CONFIG.FALL_BASE + level * CONFIG.FALL_PER_LEVEL;

export const spawnIntervalFor = level => Math.max(
    CONFIG.SPAWN_MIN,
    CONFIG.SPAWN_BASE - level * CONFIG.SPAWN_STEP
);

export const phaseForLevel = level =>
    level >= CONFIG.TRAP_LEVEL ? 'night' : level >= CONFIG.SUNSET_LEVEL ? 'sunset' : 'day';

export const multiplierFor = combo =>
    Math.min(CONFIG.COMBO_MAX, 1 + Math.floor(combo / CONFIG.COMBO_STEP));

/** Velocidad horizontal proporcional al ancho, acotada para mantener el game feel. */
export const moveSpeedFor = width => clamp(
    width * CONFIG.MOVE_SPEED_RATIO,
    CONFIG.MOVE_SPEED_MIN,
    CONFIG.MOVE_SPEED_MAX
);

/** Banda horizontal jugable centrada para que el spawn sea justo en monitores anchos. */
export const playfieldBounds = width => {
    const span = Math.min(width, CONFIG.PLAYFIELD_MAX_WIDTH);
    const margin = (width - span) / 2;
    return { left: margin, right: width - margin };
};
