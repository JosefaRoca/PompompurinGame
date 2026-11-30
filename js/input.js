export class Input {
    constructor({ onPause, onConfirm, onBlur } = {}) {
        this.left = false;
        this.right = false;
        this.onPause = onPause || (() => {});
        this.onConfirm = onConfirm || (() => {});
        this.onBlur = onBlur || (() => {});
        this._bindKeyboard();
        this._bindTouch();
    }

    get axis() {
        return (this.right ? 1 : 0) - (this.left ? 1 : 0);
    }

    clear() {
        this.left = false;
        this.right = false;
    }

    _bindKeyboard() {
        window.addEventListener('keydown', event => {
            const key = event.key;

            if (['ArrowLeft', 'ArrowRight', ' ', 'Enter'].includes(key)) {
                event.preventDefault();
            }

            if (key === 'ArrowLeft' || key === 'a' || key === 'A') this.left = true;
            if (key === 'ArrowRight' || key === 'd' || key === 'D') this.right = true;

            if (event.repeat) return;

            if (key === 'p' || key === 'P' || key === 'Escape') this.onPause();
            if (key === 'Enter' || key === ' ') this.onConfirm();
        });

        window.addEventListener('keyup', event => {
            const key = event.key;
            if (key === 'ArrowLeft' || key === 'a' || key === 'A') this.left = false;
            if (key === 'ArrowRight' || key === 'd' || key === 'D') this.right = false;
        });

        window.addEventListener('blur', () => {
            this.clear();
            this.onBlur();
        });

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.clear();
                this.onBlur();
            }
        });
    }

    _bindTouch() {
        const bind = (id, direction) => {
            const button = document.getElementById(id);
            if (!button) return;

            button.addEventListener('pointerdown', event => {
                event.preventDefault();
                button.setPointerCapture(event.pointerId);
                this[direction] = true;
            });

            const release = event => {
                event.preventDefault();
                this[direction] = false;
            };

            button.addEventListener('pointerup', release);
            button.addEventListener('pointercancel', release);
            button.addEventListener('lostpointercapture', () => {
                this[direction] = false;
            });
        };

        bind('btnLeft', 'left');
        bind('btnRight', 'right');
    }
}
