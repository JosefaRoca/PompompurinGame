const MELODY = [
    523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.00, 698.46,
    659.25, 783.99, 987.77, 783.99, 587.33, 698.46, 783.99, 523.25
];

export class AudioManager {
    constructor() {
        this.context = null;
        this.muted = false;
        this.playing = false;
        this.step = 0;
        this.elapsed = 0;
        this.beatLength = 0.32;
    }

    unlock() {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return null;

        if (!this.context) this.context = new AudioContextClass();
        if (this.context.state === 'suspended') this.context.resume();
        return this.context;
    }

    startMusic() {
        this.playing = true;
        this.elapsed = 0;
        this.unlock();
    }

    stopMusic() {
        this.playing = false;
        this.elapsed = 0;
    }

    toggleMute() {
        this.muted = !this.muted;
        return this.muted;
    }

    update(dt) {
        if (!this.playing) return;
        this.elapsed += dt;

        while (this.elapsed >= this.beatLength) {
            this.elapsed -= this.beatLength;
            this._playBeat();
        }
    }

    playEat() {
        this._tone(580, 'sine', 0.12, 0.008, 0.1, 1100);
    }

    playLose() {
        this._tone(280, 'triangle', 0.14, 0.01, 0.2, 90);
    }

    _tone(frequency, type, peak, attack, decay, slideTo = null) {
        if (this.muted) return;

        const context = this.unlock();
        if (!context) return;

        const now = context.currentTime;
        const oscillator = context.createOscillator();
        const gain = context.createGain();

        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, now);
        if (slideTo !== null) {
            oscillator.frequency.exponentialRampToValueAtTime(slideTo, now + attack + decay);
        }

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peak, now + attack);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + attack + decay);

        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(now);
        oscillator.stop(now + attack + decay + 0.02);
    }

    _playBeat() {
        const note = MELODY[this.step % MELODY.length];
        this._tone(note, 'sine', 0.05, 0.02, 0.33);

        if (this.step % 2 === 0) {
            this._tone(note * 0.5, 'sine', 0.02, 0.03, 0.47);
        }

        this.step++;
    }
}
