class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxVol = 0.85;
  private musicVol = 0.55;
  private ambientTimer: number | null = null;
  private mood: 'calm' | 'tense' | 'underground' = 'calm';

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setVolumes(music: number, sfx: number) {
    this.musicVol = Math.max(0, Math.min(1, music / 100));
    this.sfxVol = Math.max(0, Math.min(1, sfx / 100));
  }

  public setAmbientMood(mood: 'calm' | 'tense' | 'underground') {
    this.mood = mood;
  }

  public unlockAndStartAmbient() {
    this.ensureContext();
    if (this.ambientTimer !== null || typeof window === 'undefined') return;
    const calmNotes = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    const tenseNotes = [110.0, 116.54, 130.81, 146.83, 164.81];
    const undergroundNotes = [98.0, 130.81, 155.56, 196.0];

    this.ambientTimer = window.setInterval(() => {
      if (this.musicVol <= 0.02) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;

      const palette =
        this.mood === 'underground'
          ? undergroundNotes
          : this.mood === 'tense'
          ? tenseNotes
          : calmNotes;
      const freq = palette[Math.floor(Math.random() * palette.length)];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = this.mood === 'calm' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (this.mood !== 'calm') {
        osc.frequency.exponentialRampToValueAtTime(freq * 0.96, ctx.currentTime + 2.1);
      }
      const peak = (this.mood === 'calm' ? 0.025 : 0.032) * this.musicVol;
      const dur = this.mood === 'calm' ? 1.45 : 2.3;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(peak, ctx.currentTime + 0.16);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur - 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    }, 3100);
  }

  public play(
    kind:
      | 'tap'
      | 'chop'
      | 'mine'
      | 'pickup'
      | 'craft'
      | 'build'
      | 'slash'
      | 'hit'
      | 'eat'
      | 'drink'
      | 'milestone'
      | 'heartbeat'
      | 'thunder'
      | 'howl'
      | 'horn'
      | 'whisper'
  ) {
    if (this.sfxVol <= 0.02) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const v = 0.12 * this.sfxVol;

    switch (kind) {
      case 'tap':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(680, now + 0.06);
        gain.gain.setValueAtTime(v * 0.6, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        osc.start(now);
        osc.stop(now + 0.08);
        break;
      case 'chop':
        osc.type = 'square';
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(85, now + 0.1);
        gain.gain.setValueAtTime(v, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.start(now);
        osc.stop(now + 0.12);
        break;
      case 'mine':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(820, now);
        osc.frequency.exponentialRampToValueAtTime(340, now + 0.12);
        gain.gain.setValueAtTime(v, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.start(now);
        osc.stop(now + 0.14);
        break;
      case 'pickup':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(580, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.12);
        gain.gain.setValueAtTime(v * 0.8, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.start(now);
        osc.stop(now + 0.15);
        break;
      case 'craft':
      case 'build':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(330, now);
        osc.frequency.setValueAtTime(440, now + 0.08);
        osc.frequency.setValueAtTime(660, now + 0.16);
        gain.gain.setValueAtTime(v, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.start(now);
        osc.stop(now + 0.3);
        break;
      case 'slash':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.1);
        gain.gain.setValueAtTime(v * 0.85, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.start(now);
        osc.stop(now + 0.12);
        break;
      case 'hit':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(65, now + 0.16);
        gain.gain.setValueAtTime(v * 1.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.start(now);
        osc.stop(now + 0.19);
        break;
      case 'eat':
      case 'drink':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(390, now);
        osc.frequency.exponentialRampToValueAtTime(590, now + 0.14);
        gain.gain.setValueAtTime(v * 0.8, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.start(now);
        osc.stop(now + 0.17);
        break;
      case 'milestone':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(554.37, now + 0.1);
        osc.frequency.setValueAtTime(659.25, now + 0.2);
        osc.frequency.setValueAtTime(880, now + 0.3);
        gain.gain.setValueAtTime(v * 1.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
        osc.start(now);
        osc.stop(now + 0.58);
        break;
      case 'heartbeat':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(64, now);
        osc.frequency.exponentialRampToValueAtTime(40, now + 0.12);
        gain.gain.setValueAtTime(v * 1.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.start(now);
        osc.stop(now + 0.18);
        break;
      case 'thunder':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(92, now);
        osc.frequency.exponentialRampToValueAtTime(34, now + 0.85);
        gain.gain.setValueAtTime(v * 1.25, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
        osc.start(now);
        osc.stop(now + 0.92);
        break;
      case 'howl':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(370, now + 0.28);
        osc.frequency.exponentialRampToValueAtTime(195, now + 0.85);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(v * 0.85, now + 0.2);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
        osc.start(now);
        osc.stop(now + 0.92);
        break;
      case 'horn':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(145, now);
        osc.frequency.exponentialRampToValueAtTime(182, now + 0.14);
        osc.frequency.setValueAtTime(175, now + 0.35);
        gain.gain.setValueAtTime(v * 0.9, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
        osc.start(now);
        osc.stop(now + 0.58);
        break;
      case 'whisper':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(540, now);
        osc.frequency.exponentialRampToValueAtTime(310, now + 0.65);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(v * 0.45, now + 0.2);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
        osc.start(now);
        osc.stop(now + 0.7);
        break;
    }
  }
}

export const soundEngine = new SoundEngine();
