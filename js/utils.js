export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export const rnd = (min, max) => Math.random() * (max - min) + min;

export const rndInt = (min, max) => Math.floor(rnd(min, max + 1));

export const distance = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

export const easeOutCubic = t => 1 - Math.pow(1 - t, 3);

export const formatScore = value => String(value).padStart(4, '0');
