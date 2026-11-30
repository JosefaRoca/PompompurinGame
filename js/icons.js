const FALLBACK = {
    'volume-2': '🔊',
    'volume-x': '🔇',
    pause: '⏸️',
    play: '▶️',
    'chevron-left': '◀',
    'chevron-right': '▶'
};

export class Icons {
    constructor() {
        this.library = window.lucide || null;
    }

    set(id, name, size = 22) {
        const element = document.getElementById(id);
        if (!element) return;

        if (this.library) {
            element.innerHTML = `<i data-lucide="${name}" width="${size}" height="${size}"></i>`;
            this.library.createIcons();
            return;
        }

        element.textContent = FALLBACK[name] || '';
    }

    syncAll({ muted = false, paused = false } = {}) {
        this.set('muteBtn', muted ? 'volume-x' : 'volume-2');
        this.set('pauseIconBtn', paused ? 'play' : 'pause');
        this.set('btnLeft', 'chevron-left', 32);
        this.set('btnRight', 'chevron-right', 32);
    }
}
