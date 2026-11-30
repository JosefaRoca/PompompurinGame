export const CONFIG = Object.freeze({
    PURIN_SIZE: 65,
    FLAN_BASE_SIZE: 58,
    FLANS_PER_LEVEL: 5,
    START_LIVES: 3,
    TRAP_LEVEL: 10,
    TRAP_CHANCE: 0.35,
    MAX_FLANS: 4,
    MOVE_SPEED: 490,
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
    POINT_EMOJIS: ['✨', '⭐', '💖'],
    FLOWER_COLORS: ['#ff6b8b', '#ff4757', '#ffffff', '#ffa502', '#1e90ff', '#ed4c67'],
    BEST_SCORE_KEY: 'pompompurin.bestScore'
});

export const fallSpeedFor = level => CONFIG.FALL_BASE + level * CONFIG.FALL_PER_LEVEL;

export const spawnIntervalFor = level => Math.max(
    CONFIG.SPAWN_MIN,
    CONFIG.SPAWN_BASE - level * CONFIG.SPAWN_STEP
);
