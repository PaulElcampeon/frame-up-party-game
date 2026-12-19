/**
 * Dual-Layer Party Audio Engine:
 * 1) Zero-latency Web Audio API procedural game-show SFX (clicks, chimes, ticks, reveals, fanfares)
 * 2) Cloudflare Workers AI (@cf/deepgram/aura-2-en) Game-Show Voice Announcer served from /api/voice/<key>
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxMuted = false;
  private voiceMuted = false;
  private currentVoice: HTMLAudioElement | null = null;
  private lastVoiceId = '';

  public isSfxMuted(): boolean {
    return this.sfxMuted;
  }

  public isVoiceMuted(): boolean {
    return this.voiceMuted;
  }

  public toggleMuteAll(): boolean {
    const next = !this.sfxMuted;
    this.sfxMuted = next;
    this.voiceMuted = next;
    if (next && this.currentVoice) {
      this.currentVoice.pause();
    }
    return next;
  }

  public setVoiceEnabled(enabled: boolean): void {
    this.voiceMuted = !enabled;
    if (!enabled && this.currentVoice) {
      this.currentVoice.pause();
    }
  }

  private ensureCtx(): AudioContext | null {
    if (this.sfxMuted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureCtx();
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.14,
    delay = 0,
    endFreq?: number
  ): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick(): void {
    this.playTone(540, 0.06, 'triangle', 0.1, 0, 780);
  }

  public playPop(): void {
    this.playTone(340, 0.09, 'sine', 0.14, 0, 680);
  }

  public playReaction(): void {
    const base = 480 + Math.random() * 240;
    this.playTone(base, 0.09, 'sine', 0.08, 0, base * 1.45);
  }

  public playSubmit(): void {
    this.playTone(523.25, 0.11, 'triangle', 0.14, 0);
    this.playTone(659.25, 0.12, 'triangle', 0.14, 0.07);
    this.playTone(783.99, 0.18, 'sine', 0.16, 0.14);
  }

  public playTick(urgent = false): void {
    if (urgent) {
      this.playTone(880, 0.06, 'square', 0.08, 0, 620);
    } else {
      this.playTone(620, 0.04, 'sine', 0.05);
    }
  }

  public playRoundIntro(): void {
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((n, i) => {
      this.playTone(n, 0.16, 'triangle', 0.13, i * 0.075);
    });
  }

  public playRevealBoom(): void {
    this.playTone(130, 0.35, 'sawtooth', 0.14, 0, 58);
    this.playTone(523.25, 0.18, 'triangle', 0.13, 0.08);
    this.playTone(659.25, 0.22, 'triangle', 0.14, 0.16);
    this.playTone(1046.5, 0.34, 'sine', 0.15, 0.24);
  }

  public playFanfare(): void {
    const melody = [
      { f: 523.25, d: 0.14, t: 0 },
      { f: 659.25, d: 0.14, t: 0.12 },
      { f: 783.99, d: 0.14, t: 0.24 },
      { f: 1046.5, d: 0.42, t: 0.36 },
      { f: 783.99, d: 0.14, t: 0.56 },
      { f: 1046.5, d: 0.52, t: 0.7 },
    ];
    melody.forEach((m) => {
      this.playTone(m.f, m.d, 'triangle', 0.15, m.t);
      this.playTone(m.f * 0.5, m.d, 'sine', 0.08, m.t);
    });
  }

  public playAnnouncerVoice(voiceKey: string | undefined, lineId: string): void {
    if (!voiceKey || this.voiceMuted || this.sfxMuted) return;
    if (this.lastVoiceId === lineId) return;
    this.lastVoiceId = lineId;

    try {
      if (this.currentVoice) {
        this.currentVoice.pause();
        this.currentVoice = null;
      }
      const audio = new Audio(`/api/voice/${encodeURIComponent(voiceKey)}`);
      audio.volume = 0.88;
      this.currentVoice = audio;
      void audio.play().catch(() => {
        // Autoplay policy until user taps; ignore silently
      });
    } catch {
      // Ignore audio errors
    }
  }
}

export const soundEngine = new SoundEngine();
