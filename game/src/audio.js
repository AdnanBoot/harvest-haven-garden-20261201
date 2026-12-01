/**
 * Lightweight WebAudio synthesizer for cosy gardening sound effects.
 * No external audio files or network requests.
 */
export class SoundEffects {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        try {
          this.ctx = new AudioCtx();
        } catch {
          return null;
        }
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, duration, type = 'sine', volume = 0.08, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playPlant() {
    this.playTone(260, 0.08, 'triangle', 0.09, 0);
    this.playTone(340, 0.09, 'triangle', 0.07, 0.04);
  }

  playWater() {
    this.playTone(520, 0.07, 'sine', 0.06, 0);
    this.playTone(680, 0.08, 'sine', 0.05, 0.035);
    this.playTone(820, 0.09, 'sine', 0.04, 0.07);
  }

  playHarvest() {
    this.playTone(440, 0.09, 'triangle', 0.09, 0);
    this.playTone(587, 0.11, 'triangle', 0.09, 0.06);
    this.playTone(880, 0.14, 'sine', 0.08, 0.12);
  }

  playCoin() {
    this.playTone(987, 0.08, 'sine', 0.08, 0);
    this.playTone(1318, 0.18, 'sine', 0.09, 0.07);
  }

  playEndDay() {
    this.playTone(392, 0.12, 'sine', 0.06, 0);
    this.playTone(494, 0.14, 'sine', 0.06, 0.09);
    this.playTone(587, 0.18, 'sine', 0.06, 0.18);
  }

  playSeasonChange() {
    this.playTone(523, 0.12, 'triangle', 0.08, 0);
    this.playTone(659, 0.12, 'triangle', 0.08, 0.1);
    this.playTone(784, 0.14, 'triangle', 0.08, 0.2);
    this.playTone(1046, 0.26, 'sine', 0.09, 0.3);
  }
}
