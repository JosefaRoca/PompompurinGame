const SPRITE_SOURCES = Object.freeze({
    'mochi-normal': './assets/mochi-normal.svg',
    'mochi-happy': './assets/mochi-happy.svg',
    'mochi-hurt': './assets/mochi-hurt.svg',
    flan: './assets/flan.svg',
    'flan-gold': './assets/flan-gold.svg',
    'flan-bomb': './assets/flan-bomb.svg',
    heart: './assets/heart.svg',
    star: './assets/star.svg',
    sparkle: './assets/sparkle.svg'
});

/** Carga y cachea los sprites SVG del juego sin bloquear el arranque. */
export class Assets {
    constructor() {
        this.images = new Map();
        this.loaded = false;
    }

    async load() {
        await Promise.all(
            Object.entries(SPRITE_SOURCES).map(([key, src]) => this._load(key, src))
        );
        this.loaded = true;
    }

    _load(key, src) {
        return new Promise(resolve => {
            const image = new Image();
            image.onload = () => {
                if (image.naturalWidth > 0) this.images.set(key, image);
                resolve();
            };
            image.onerror = () => resolve();
            image.src = src;
        });
    }

    get(key) {
        return this.images.get(key) || null;
    }
}
