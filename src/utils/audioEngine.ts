import { SoundscapeId } from '../types/mood';

class AmbientSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeCleanup: (() => void) | null = null;
  private currentId: SoundscapeId | null = null;
  private volume = 0.45;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setVolume(val: number) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public stop() {
    if (this.activeCleanup) {
      this.activeCleanup();
      this.activeCleanup = null;
    }
    this.currentId = null;
  }

  public play(id: SoundscapeId) {
    if (this.currentId === id && this.activeCleanup) {
      return;
    }
    this.stop();

    const ctx = this.ensureContext();
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(Math.max(0.01, this.volume), ctx.currentTime + 0.8);
    master.connect(ctx.destination);
    this.masterGain = master;
    this.currentId = id;

    if (id === 'bowl') {
      this.activeCleanup = this.startSingingBowl(ctx, master);
    } else {
      this.activeCleanup = this.startNoiseScape(ctx, master, id);
    }
  }

  public playSoftChime() {
    try {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(528, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.08, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.45);
    } catch {
      // Ignore if audio context cannot start without gesture
    }
  }

  private createPinkNoiseBuffer(ctx: AudioContext, seconds = 4): AudioBuffer {
    const bufferSize = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  private startNoiseScape(ctx: AudioContext, master: GainNode, id: 'rain' | 'waves' | 'forest'): () => void {
    const source = ctx.createBufferSource();
    source.buffer = this.createPinkNoiseBuffer(ctx, 5);
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    const secondaryGain = ctx.createGain();
    let lfo: OscillatorNode | null = null;
    let lfoGain: GainNode | null = null;

    if (id === 'rain') {
      filter.type = 'bandpass';
      filter.frequency.value = 1150;
      filter.Q.value = 0.45;
      secondaryGain.gain.value = 0.85;
    } else if (id === 'waves') {
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      filter.Q.value = 0.7;
      secondaryGain.gain.value = 0.55;

      lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.11; // ~9s ocean swell
      lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.38;
      lfo.connect(lfoGain);
      lfoGain.connect(secondaryGain.gain);
      lfo.start();
    } else {
      // forest wind
      filter.type = 'bandpass';
      filter.frequency.value = 580;
      filter.Q.value = 1.1;
      secondaryGain.gain.value = 0.6;

      lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.17;
      lfoGain = ctx.createGain();
      lfoGain.gain.value = 240;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
    }

    source.connect(filter);
    filter.connect(secondaryGain);
    secondaryGain.connect(master);
    source.start();

    return () => {
      try {
        master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12);
      } catch {
        // noop
      }
      setTimeout(() => {
        try {
          source.stop();
          lfo?.stop();
          source.disconnect();
          filter.disconnect();
          secondaryGain.disconnect();
          master.disconnect();
        } catch {
          // noop
        }
      }, 220);
    };
  }

  private startSingingBowl(ctx: AudioContext, master: GainNode): () => void {
    const freqs = [216, 432, 648];
    const oscs: OscillatorNode[] = [];
    const gains: GainNode[] = [];

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.18;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.08;
    lfo.connect(lfoGain);

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f + (idx === 1 ? 0.6 : 0);
      const g = ctx.createGain();
      g.gain.value = idx === 0 ? 0.22 : idx === 1 ? 0.16 : 0.06;
      if (idx === 1) {
        lfoGain.connect(g.gain);
      }
      osc.connect(g);
      g.connect(master);
      osc.start();
      oscs.push(osc);
      gains.push(g);
    });
    lfo.start();

    return () => {
      try {
        master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.15);
      } catch {
        // noop
      }
      setTimeout(() => {
        try {
          oscs.forEach((o) => {
            o.stop();
            o.disconnect();
          });
          gains.forEach((g) => g.disconnect());
          lfo.stop();
          lfo.disconnect();
          master.disconnect();
        } catch {
          // noop
        }
      }, 240);
    };
  }
}

export const soundEngine = new AmbientSoundEngine();
