const MELODY = [
    523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.00, 698.46,
    659.25, 783.99, 987.77, 783.99, 587.33, 698.46, 783.99, 523.25
];

const COMBO_NOTES = [
    523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66, 1318.51
];

class FallbackAudio {
    constructor() {
        this.context = null;
        this.muted = false;
    }

    unlock() {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return null;

        if (!this.context) this.context = new AudioContextClass();
        if (this.context.state === 'suspended') this.context.resume();
        return this.context;
    }

    setMuted(muted) {
        this.muted = muted;
    }

    beat(note, step) {
        this.tone(note, 'sine', 0.05, 0.02, 0.33);
        if (step % 2 === 0) this.tone(note * 0.5, 'sine', 0.02, 0.03, 0.47);
    }

    playEat() {
        this.tone(580, 'sine', 0.12, 0.008, 0.1, 1100);
    }

    playLose() {
        this.tone(280, 'triangle', 0.14, 0.01, 0.2, 90);
    }

    playGolden() {
        this.tone(784, 'sine', 0.1, 0.01, 0.18, 1318);
    }

    playUiClick() {
        this.tone(660, 'sine', 0.06, 0.004, 0.05, 880);
    }

    tone(frequency, type, peak, attack, decay, slideTo = null) {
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
}

export class AudioManager {
    constructor() {
        this.tone = window.Tone || null;
        this.fallback = new FallbackAudio();
        this.muted = false;
        this.playing = false;
        this.step = 0;
        this.elapsed = 0;
        this.beatLength = 0.32;
        this.ready = false;
        this.initPromise = null;
    }

    async unlock() {
        if (!this.tone) return this.fallback.unlock();

        if (!this.initPromise) {
            this.initPromise = this._setupTone().catch(() => {
                this.tone = null;
                return this.fallback.unlock();
            });
        }

        return this.initPromise;
    }

    async _setupTone() {
        const Tone = this.tone;
        await Tone.start();

        this.delay = new Tone.PingPongDelay({ delayTime: '8n', feedback: 0.18, wet: 0.12 });
        this.reverb = new Tone.Freeverb({ roomSize: 0.72, dampening: 2800, wet: 0.2 });

        this.melodySynth = new Tone.PolySynth(Tone.Synth, {
            oscillator: { type: 'triangle' },
            envelope: { attack: 0.01, decay: 0.18, sustain: 0.12, release: 0.55 }
        });
        this.effectSynth = new Tone.PolySynth(Tone.Synth, {
            oscillator: { type: 'sine' },
            envelope: { attack: 0.005, decay: 0.12, sustain: 0.08, release: 0.25 }
        });

        this.melodySynth.volume.value = -13;
        this.effectSynth.volume.value = -10;
        this.melodySynth.chain(this.delay, this.reverb, Tone.Destination);
        this.effectSynth.connect(this.reverb);

        Tone.Destination.mute = this.muted;
        this.ready = true;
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
        this.fallback.setMuted(this.muted);
        if (this.ready && this.tone) this.tone.Destination.mute = this.muted;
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

    playEat(combo = 0) {
        if (this.muted) return;

        if (this.ready && this.tone) {
            const index = Math.min(Math.max(combo, 0), COMBO_NOTES.length - 1);
            const now = this.tone.now();
            this.effectSynth.triggerAttackRelease(COMBO_NOTES[index], '16n', now, 0.5);
            this.effectSynth.triggerAttackRelease(
                COMBO_NOTES[Math.min(index + 2, COMBO_NOTES.length - 1)],
                '16n',
                now + 0.06,
                0.35
            );
            return;
        }

        this.fallback.playEat();
    }

    playGolden() {
        if (this.muted) return;

        if (this.ready && this.tone) {
            const now = this.tone.now();
            [523.25, 659.25, 783.99, 1046.5].forEach((note, index) => {
                this.effectSynth.triggerAttackRelease(note, '16n', now + index * 0.07, 0.45);
            });
            return;
        }

        this.fallback.playGolden();
    }

    playUiClick() {
        if (this.muted) return;

        if (this.ready && this.tone) {
            this.effectSynth.triggerAttackRelease(880, '32n', this.tone.now(), 0.3);
            return;
        }

        this.fallback.playUiClick();
    }

    playLose() {
        if (this.muted) return;

        if (this.ready && this.tone) {
            const now = this.tone.now();
            this.effectSynth.triggerAttackRelease(196, '8n', now, 0.5);
            this.effectSynth.triggerAttackRelease(155.56, '4n', now + 0.09, 0.4);
            return;
        }

        this.fallback.playLose();
    }

    _playBeat() {
        const note = MELODY[this.step % MELODY.length];

        if (this.ready && this.tone) {
            this.melodySynth.triggerAttackRelease(note, '8n');
            if (this.step % 2 === 0) {
                this.melodySynth.triggerAttackRelease(note * 0.5, '4n', '+0.02', 0.35);
            }
        } else {
            this.fallback.beat(note, this.step);
        }

        this.step++;
    }
}
