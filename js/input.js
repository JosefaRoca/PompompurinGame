export class Input {
    constructor({ onPause, onConfirm, onBlur } = {}) {
        this.left = false;
        this.right = false;
        this.targetX = null;
        this.width = 0;
        this.onPause = onPause || (() => {});
        this.onConfirm = onConfirm || (() => {});
        this.onBlur = onBlur || (() => {});
        this._bindKeyboard();
        this._bindTouch();
        this._bindDrag();
    }

    get axis() {
        return (this.right ? 1 : 0) - (this.left ? 1 : 0);
    }

    setWidth(width) {
        this.width = width;
    }

    clear() {
        this.left = false;
        this.right = false;
        this.targetX = null;
    }

    _bindKeyboard() {
        window.addEventListener('keydown', event => {
            const key = event.key;

            if (['ArrowLeft', 'ArrowRight', ' ', 'Enter'].includes(key)) {
                event.preventDefault();
            }

            if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
                this.left = true;
                this.targetX = null;
            }
            if (key === 'ArrowRight' || key === 'd' || key === 'D') {
                this.right = true;
                this.targetX = null;
            }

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
                this.targetX = null;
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

    _bindDrag() {
        const canvas = document.getElementById('gameCanvas');
        if (!canvas) return;

        let activePointer = null;

        const updateTarget = event => {
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !this.width) return;
            this.targetX = ((event.clientX - rect.left) / rect.width) * this.width;
        };

        canvas.addEventListener('pointerdown', event => {
            if (event.pointerType === 'mouse' && event.button !== 0) return;
            event.preventDefault();
            activePointer = event.pointerId;
            canvas.setPointerCapture(event.pointerId);
            updateTarget(event);
        });

        canvas.addEventListener('pointermove', event => {
            if (event.pointerId === activePointer) updateTarget(event);
        });

        const release = event => {
            if (event.pointerId !== activePointer) return;
            activePointer = null;
            this.targetX = null;
        };

        canvas.addEventListener('pointerup', release);
        canvas.addEventListener('pointercancel', release);
        canvas.addEventListener('lostpointercapture', release);
    }
}
