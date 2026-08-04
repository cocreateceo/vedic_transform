// Audio for guided sessions: one spoken-voice channel, one ambience channel.
//
// Ported from the bespoke meditation timer so every engine session gets the
// same tambura-like drone and bell. Invariants the engine relies on:
//   - Voice never overlaps: playing a cue stops the previous one.
//   - Ambience ducks under a spoken cue and recovers after it ends.
//   - A missing/failed audio file resolves silently — captions carry the cue.

const DRONE_FREQS = [110, 165, 220];
const DRONE_GAIN = 0.06;
const DUCKED_GAIN = 0.02;
const BELL_FREQ = 528;

export class SessionAudio {
  private ctx: AudioContext | null = null;
  private droneOscs: OscillatorNode[] = [];
  private droneGain: GainNode | null = null;
  private omEl: HTMLAudioElement | null = null;
  private voiceEl: HTMLAudioElement | null = null;

  private ensureCtx(): AudioContext | null {
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext();
      } catch {
        return null;
      }
    }
    return this.ctx;
  }

  playBell(durationSec = 2, gain = 0.3): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.connect(g);
    g.connect(ctx.destination);
    osc.type = "sine";
    osc.frequency.setValueAtTime(BELL_FREQ, ctx.currentTime);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationSec);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + durationSec);
  }

  startAmbience(kind: "drone" | "om"): void {
    if (kind === "om") {
      if (this.omEl) return;
      const om = new Audio("/audio/om-ambient-loop.mp3");
      om.loop = true;
      om.volume = 0.2;
      om.play().catch(() => {});
      this.omEl = om;
      return;
    }
    const ctx = this.ensureCtx();
    if (!ctx || this.droneOscs.length > 0) return;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0, ctx.currentTime);
    master.gain.linearRampToValueAtTime(DRONE_GAIN, ctx.currentTime + 3);
    master.connect(ctx.destination);
    this.droneGain = master;
    this.droneOscs = DRONE_FREQS.map((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.detune.setValueAtTime(i === 0 ? 0 : i === 1 ? -3 : 4, ctx.currentTime);
      osc.connect(master);
      osc.start(ctx.currentTime);
      return osc;
    });
  }

  stopAmbience(): void {
    if (this.omEl) {
      try {
        this.omEl.pause();
        this.omEl.currentTime = 0;
      } catch {}
      this.omEl = null;
    }
    const ctx = this.ctx;
    const gain = this.droneGain;
    if (ctx && gain) {
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(0, now + 1.5);
      this.droneOscs.forEach((osc) => {
        try {
          osc.stop(now + 1.6);
        } catch {}
      });
    }
    this.droneOscs = [];
    this.droneGain = null;
  }

  private duck(down: boolean): void {
    const ctx = this.ctx;
    const gain = this.droneGain;
    if (ctx && gain) {
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(down ? DUCKED_GAIN : DRONE_GAIN, now + 0.5);
    }
    if (this.omEl) this.omEl.volume = down ? 0.08 : 0.2;
  }

  /** Play a spoken cue. Stops any current cue first; ducks ambience while
   *  speaking. Failure (missing file, autoplay block) is silent by design. */
  playVoice(src: string): void {
    this.stopVoice();
    const a = new Audio(src);
    a.volume = 0.9;
    this.duck(true);
    const restore = () => this.duck(false);
    a.onended = restore;
    a.onerror = restore;
    a.play().catch(restore);
    this.voiceEl = a;
  }

  stopVoice(): void {
    const a = this.voiceEl;
    if (a) {
      try {
        a.pause();
        a.currentTime = 0;
      } catch {}
      this.voiceEl = null;
    }
    this.duck(false);
  }

  dispose(): void {
    this.stopVoice();
    this.stopAmbience();
    try {
      this.ctx?.close();
    } catch {}
    this.ctx = null;
  }
}
