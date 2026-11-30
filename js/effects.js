const CONFETTI_COLORS = ['#ffe56f', '#ffdb58', '#ff9f1c', '#ffb6c1', '#fff0f5', '#ffffff'];

export class Effects {
    constructor() {
        this.gsap = window.gsap || null;
        this.confetti = window.confetti || null;
    }

    cardIn(card) {
        if (!card || !this.gsap) return;
        this.gsap.killTweensOf(card);
        this.gsap.fromTo(
            card,
            { scale: 0.72, opacity: 0, y: 24 },
            {
                scale: 1,
                opacity: 1,
                y: 0,
                duration: 0.55,
                ease: 'back.out(1.7)',
                clearProps: 'transform,opacity'
            }
        );
    }

    cardOut(card, done) {
        if (!card || !this.gsap) {
            if (done) done();
            return;
        }
        this.gsap.killTweensOf(card);
        this.gsap.to(card, {
            scale: 0.86,
            opacity: 0,
            y: -12,
            duration: 0.2,
            ease: 'power2.in',
            onComplete: () => {
                if (done) done();
            }
        });
    }

    popScore(element) {
        this._pop(element, '#555');
    }

    popLives(element) {
        this._pop(element, '#111');
    }

    _pop(element, color) {
        if (!element || !this.gsap) return;
        this.gsap.killTweensOf(element);
        this.gsap.fromTo(
            element,
            { scale: 1.35, color: '#f5a623' },
            {
                scale: 1,
                color,
                duration: 0.4,
                ease: 'back.out(2)',
                clearProps: 'transform,color'
            }
        );
    }

    alertIn(element) {
        if (!element) return;
        if (!this.gsap) {
            element.style.opacity = '1';
            return;
        }
        this.gsap.killTweensOf(element);
        this.gsap.fromTo(
            element,
            { opacity: 0, y: -14, scale: 0.9 },
            {
                opacity: 1,
                y: 0,
                scale: 1,
                duration: 0.35,
                ease: 'back.out(1.7)'
            }
        );
    }

    alertOut(element) {
        if (!element) return;
        if (!this.gsap) {
            element.style.opacity = '0';
            return;
        }
        this.gsap.to(element, {
            opacity: 0,
            y: -10,
            scale: 0.96,
            duration: 0.3,
            ease: 'power2.in'
        });
    }

    celebrate(kind, origin) {
        if (!this.confetti) return;

        const base = {
            colors: CONFETTI_COLORS,
            disableForReducedMotion: true,
            zIndex: 100
        };

        if (kind === 'level') {
            this.confetti({
                ...base,
                particleCount: 60,
                spread: 70,
                startVelocity: 32,
                origin: { x: 0.5, y: 0.4 }
            });
            return;
        }

        if (kind === 'golden') {
            this.confetti({
                ...base,
                particleCount: 40,
                spread: 55,
                startVelocity: 28,
                scalar: 0.9,
                origin: origin || { x: 0.5, y: 0.5 }
            });
            return;
        }

        if (kind === 'record') {
            this.confetti({
                ...base,
                particleCount: 110,
                spread: 100,
                startVelocity: 34,
                gravity: 0.9,
                origin: { x: 0.5, y: 0.35 }
            });
            setTimeout(() => {
                this.confetti({
                    ...base,
                    particleCount: 90,
                    spread: 110,
                    startVelocity: 26,
                    origin: { x: 0.2, y: 0.4 }
                });
            }, 280);
            setTimeout(() => {
                this.confetti({
                    ...base,
                    particleCount: 90,
                    spread: 110,
                    startVelocity: 26,
                    origin: { x: 0.8, y: 0.4 }
                });
            }, 460);
        }
    }
}
