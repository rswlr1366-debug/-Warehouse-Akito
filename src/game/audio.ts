import type { WeaponCategory } from '../shared/gameData.ts';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  public masterVolume = 0.8;
  public sfxVolume = 0.9;
  public muted = false;

  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended' && !this.muted) this.ctx.resume().catch(() => {});
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 1;
    this.masterGain.connect(this.ctx.destination);
    // Create reusable white noise buffer
    const len = this.ctx.sampleRate * 1.2;
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(muted ? 0 : 1, this.ctx.currentTime);
    }
    if (muted && this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    } else if (!muted && this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private get output(): AudioNode {
    return this.masterGain ?? this.ctx!.destination;
  }

  private gainVal(scale: number): number {
    if (this.muted) return 0;
    return Math.max(0.0001, scale * this.masterVolume * this.sfxVolume);
  }

  private ready(): AudioContext | null {
    if (this.muted || !this.ctx || !this.noiseBuffer) return null;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  playGunshot(category: WeaponCategory, distanceFactor = 1.0): void {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;
    const t = ctx.currentTime;
    const d = Math.max(0.08, Math.min(1, distanceFactor));

    // Noise crack
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = category === 'shotgun' ? 'lowpass' : 'bandpass';
    const baseFreq = category === 'sniper' ? 950 : category === 'shotgun' ? 620 : category === 'smg' ? 1850 : category === 'pistol' ? 1550 : 1200;
    filter.frequency.setValueAtTime(baseFreq, t);
    filter.frequency.exponentialRampToValueAtTime(220, t + (category === 'sniper' ? 0.32 : 0.14));
    filter.Q.value = category === 'shotgun' ? 0.9 : 1.1;

    const g = ctx.createGain();
    const vol = (category === 'sniper' ? 0.55 : category === 'shotgun' ? 0.52 : category === 'ar' ? 0.36 : category === 'pistol' ? 0.28 : 0.24) * d;
    g.gain.setValueAtTime(this.gainVal(vol), t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + (category === 'sniper' ? 0.42 : category === 'shotgun' ? 0.26 : 0.13));

    noise.connect(filter).connect(g).connect(this.output);
    noise.start(t);
    noise.stop(t + 0.45);

    // Low mechanical punch
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = category === 'sniper' ? 'sawtooth' : 'triangle';
    const startHz = category === 'sniper' ? 170 : category === 'shotgun' ? 130 : category === 'smg' ? 210 : 160;
    osc.frequency.setValueAtTime(startHz, t);
    osc.frequency.exponentialRampToValueAtTime(36, t + (category === 'sniper' ? 0.2 : 0.08));
    og.gain.setValueAtTime(this.gainVal(vol * 0.8), t);
    og.gain.exponentialRampToValueAtTime(0.0008, t + (category === 'sniper' ? 0.22 : 0.09));
    osc.connect(og).connect(this.output);
    osc.start(t);
    osc.stop(t + 0.24);
  }

  playReload(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    const click = (offset: number, hz: number, dur: number) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(hz, t + offset);
      o.frequency.exponentialRampToValueAtTime(hz * 0.45, t + offset + dur);
      g.gain.setValueAtTime(this.gainVal(0.1), t + offset);
      g.gain.exponentialRampToValueAtTime(0.0008, t + offset + dur);
      o.connect(g).connect(this.output);
      o.start(t + offset);
      o.stop(t + offset + dur + 0.01);
    };
    click(0, 740, 0.045);
    click(0.32, 420, 0.06);
    click(0.75, 980, 0.05);
  }

  playFootstep(sprinting: boolean): void {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = sprinting ? 480 : 320;
    const g = ctx.createGain();
    g.gain.setValueAtTime(this.gainVal(sprinting ? 0.09 : 0.055), t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.075);
    src.connect(f).connect(g).connect(this.output);
    src.start(t);
    src.stop(t + 0.08);
  }

  playHitmarker(headshot: boolean): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = headshot ? 'sine' : 'triangle';
    o.frequency.setValueAtTime(headshot ? 1480 : 880, t);
    o.frequency.exponentialRampToValueAtTime(headshot ? 1960 : 520, t + (headshot ? 0.09 : 0.045));
    g.gain.setValueAtTime(this.gainVal(headshot ? 0.22 : 0.14), t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + (headshot ? 0.11 : 0.055));
    o.connect(g).connect(this.output);
    o.start(t);
    o.stop(t + 0.12);
  }

  playTargetPing(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(1180, t);
    o.frequency.exponentialRampToValueAtTime(760, t + 0.18);
    g.gain.setValueAtTime(this.gainVal(0.18), t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.2);
    o.connect(g).connect(this.output);
    o.start(t);
    o.stop(t + 0.22);
  }

  playPickup(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(560, t);
    o.frequency.exponentialRampToValueAtTime(840, t + 0.09);
    g.gain.setValueAtTime(this.gainVal(0.14), t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.11);
    o.connect(g).connect(this.output);
    o.start(t);
    o.stop(t + 0.12);
  }

  playExplosion(): void {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(520, t);
    f.frequency.exponentialRampToValueAtTime(65, t + 0.9);
    const g = ctx.createGain();
    g.gain.setValueAtTime(this.gainVal(0.7), t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 1.0);
    src.connect(f).connect(g).connect(this.output);
    src.start(t);
    src.stop(t + 1.05);
  }

  playSmokeHiss(): void {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 1800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(this.gainVal(0.16), t + 0.15);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 1.2);
    src.connect(f).connect(g).connect(this.output);
    src.start(t);
    src.stop(t + 1.22);
  }

  playFlashBang(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = 3400;
    g.gain.setValueAtTime(this.gainVal(0.12), t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 1.8);
    o.connect(g).connect(this.output);
    o.start(t);
    o.stop(t + 1.85);
    this.playGunshot('shotgun', 0.8);
  }

  playHeal(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    [440, 554, 659].forEach((freq, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(this.gainVal(0.09), t + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.0008, t + i * 0.08 + 0.18);
      o.connect(g).connect(this.output);
      o.start(t + i * 0.08);
      o.stop(t + i * 0.08 + 0.2);
    });
  }

  playDamageTaken(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.16);
    g.gain.setValueAtTime(this.gainVal(0.24), t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.18);
    o.connect(g).connect(this.output);
    o.start(t);
    o.stop(t + 0.2);
  }
}
