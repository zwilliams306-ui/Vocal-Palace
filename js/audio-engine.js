/**
 * AudioEngine — synthesizes the sing-along guide tracks with the Web Audio API.
 *
 * An exercise's audio spec is compiled into a flat timeline of events:
 *   { t, dur, kind: 'note'|'glide'|'hiss'|'tick'|'lowHum', midi, midi2,
 *     env, label, sublabel, countdown }
 * Events are scheduled just-in-time with a lookahead loop so play/pause/stop
 * stay responsive, and the UI polls getCue()/getProgress() each frame.
 */

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function midiToName(midi) {
  const m = Math.round(midi);
  return NOTE_NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
}

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    this.timeline = [];
    this.totalDur = 0;
    this.startTime = 0; // ctx time corresponding to timeline t=0
    this.nextEventIdx = 0;
    this.schedulerId = null;
    this.activeNodes = new Set();
    this.state = "idle"; // idle | playing | paused | done
    this.onEnd = null;
  }

  _ensureContext() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(this.ctx.destination);
      // Pre-render 2s of white noise for hiss cues.
      const len = this.ctx.sampleRate * 2;
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Timeline compilation                                                */
  /* ------------------------------------------------------------------ */

  buildTimeline(spec, durationSec) {
    const events = [];
    if (spec.type === "pattern") this._buildPattern(spec, durationSec, events);
    else if (spec.type === "glide") this._buildGlide(spec, durationSec, events);
    else if (spec.type === "breath") this._buildBreath(spec, durationSec, events);

    // Closing chime: three quick ascending notes.
    let t = events.length ? Math.max(...events.map((e) => e.t + e.dur)) + 0.6 : durationSec;
    [72, 76, 79].forEach((midi, i) => {
      events.push({
        t: t + i * 0.18, dur: i === 2 ? 0.7 : 0.16, kind: "note", midi,
        env: "flat", gain: 0.35, label: "Done!", sublabel: "Great work 🎉",
      });
    });
    this.timeline = events.sort((a, b) => a.t - b.t);
    this.totalDur = t + 1.3;
    return this.totalDur;
  }

  _buildPattern(spec, duration, events) {
    const beat = 60 / spec.tempo;
    const rest = (spec.restBeats != null ? spec.restBeats : 2) * beat;

    // Transposition sequence: up by `step` each round to `max`, then back down.
    let transSeq = [0];
    if (spec.transpose) {
      transSeq = [];
      for (let s = 0; s <= spec.transpose.max; s += spec.transpose.step) transSeq.push(s);
      for (let s = transSeq[transSeq.length - 1] - spec.transpose.step; s > 0; s -= spec.transpose.step) {
        transSeq.push(s);
      }
    }

    // Two count-in ticks before the first phrase.
    events.push({ t: 0, dur: 0.05, kind: "tick", label: "Ready…", sublabel: "Listen, then sing along" });
    events.push({ t: beat, dur: 0.05, kind: "tick", label: "Ready…", sublabel: "Listen, then sing along" });

    let t = beat * 2 + 0.1;
    let round = 0;
    while (t < duration) {
      const trans = transSeq[round % transSeq.length];
      const keyName = midiToName(spec.rootMidi + trans);
      for (const n of spec.notes) {
        const midi = spec.rootMidi + trans + n.st;
        const fullDur = n.beats * beat;
        const soundDur = n.staccato ? Math.min(0.18, fullDur * 0.3) : fullDur * 0.96;
        events.push({
          t, dur: soundDur, kind: "note", midi,
          env: n.env || "flat", gain: 0.5,
          label: midiToName(midi),
          sublabel: `Round ${round + 1} · key of ${keyName}`,
        });
        t += fullDur;
      }
      events.push({
        t, dur: rest, kind: "rest",
        label: "Breathe…", sublabel: `Next: key of ${midiToName(spec.rootMidi + transSeq[(round + 1) % transSeq.length])}`,
      });
      t += rest;
      round++;
    }
  }

  _buildGlide(spec, duration, events) {
    const lo = spec.rootMidi + spec.fromSt;
    const hi = spec.rootMidi + spec.toSt;
    let t = 0.5;
    let round = 0;
    while (t < duration) {
      events.push({
        t, dur: spec.upSec, kind: "glide", midi: lo, midi2: hi, gain: 0.45,
        label: "Slide up ⤴", sublabel: `${midiToName(lo)} → ${midiToName(hi)} · round ${round + 1}`,
      });
      t += spec.upSec;
      events.push({
        t, dur: spec.downSec, kind: "glide", midi: hi, midi2: lo, gain: 0.45,
        label: "Slide down ⤵", sublabel: `${midiToName(hi)} → ${midiToName(lo)} · round ${round + 1}`,
      });
      t += spec.downSec;
      events.push({ t, dur: spec.restSec, kind: "rest", label: "Breathe…", sublabel: "Relax, then slide again" });
      t += spec.restSec;
      round++;
    }
  }

  _buildBreath(spec, duration, events) {
    const phaseSec = (phase, cycle) =>
      phase.grow ? Math.min(phase.sec + cycle * phase.grow.step, phase.grow.max) : phase.sec;
    let t = 0.5;
    let cycle = 0;
    while (t < duration) {
      // Don't start a cycle that would run more than a few seconds long.
      const cycleLen = spec.phases.reduce((sum, p) => sum + phaseSec(p, cycle), 0);
      if (cycle > 0 && t + cycleLen > duration + 5) break;
      for (const phase of spec.phases) {
        const sec = phaseSec(phase, cycle);
        events.push({ t, dur: 0.05, kind: "tick" });
        const cue = {
          t, dur: sec, countdown: true,
          label: phase.name, sublabel: `${sec} counts · cycle ${cycle + 1}`,
        };
        if (phase.sound === "riseTone") Object.assign(cue, { kind: "glide", midi: 55, midi2: 62, gain: 0.3 });
        else if (phase.sound === "fallTone") Object.assign(cue, { kind: "glide", midi: 62, midi2: 55, gain: 0.3 });
        else if (phase.sound === "hiss") Object.assign(cue, { kind: "hiss", gain: 0.25 });
        else if (phase.sound === "lowHum") Object.assign(cue, { kind: "note", midi: 43, env: "flat", gain: 0.18 });
        else cue.kind = "rest";
        events.push(cue);
        t += sec;
      }
      cycle++;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Playback                                                            */
  /* ------------------------------------------------------------------ */

  play(spec, minutes, onEnd) {
    this.stop();
    this._ensureContext();
    if (this.ctx.state === "suspended") this.ctx.resume();
    this.onEnd = onEnd || null;
    this.buildTimeline(spec, minutes * 60);
    this.startTime = this.ctx.currentTime + 0.15;
    this.nextEventIdx = 0;
    this.state = "playing";
    this._scheduleLoop();
  }

  pause() {
    if (this.state !== "playing") return;
    this.ctx.suspend();
    this.state = "paused";
  }

  resume() {
    if (this.state !== "paused") return;
    this.ctx.resume();
    this.state = "playing";
  }

  stop() {
    if (this.schedulerId) {
      clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    for (const node of this.activeNodes) {
      try { node.stop(); } catch (e) { /* already stopped */ }
    }
    this.activeNodes.clear();
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    this.state = "idle";
  }

  getProgress() {
    if (!this.ctx || this.state === "idle") return { elapsed: 0, total: this.totalDur || 1 };
    const elapsed = Math.max(0, Math.min(this.ctx.currentTime - this.startTime, this.totalDur));
    return { elapsed, total: this.totalDur };
  }

  /** Current cue for the UI: { label, sublabel } or null. */
  getCue() {
    if (!this.ctx || this.state === "idle") return null;
    const now = this.ctx.currentTime - this.startTime;
    let cue = null; // last labeled event that has started
    for (const e of this.timeline) {
      if (e.t > now) break;
      if (e.label) cue = e;
    }
    if (!cue) return null;
    let label = cue.label;
    if (cue.countdown) {
      const remaining = Math.max(0, Math.ceil(cue.t + cue.dur - now));
      label = `${cue.label} · ${remaining}`;
    }
    return { label, sublabel: cue.sublabel || "" };
  }

  _scheduleLoop() {
    const LOOKAHEAD = 0.6; // seconds of audio scheduled ahead
    const tick = () => {
      if (this.state !== "playing") return;
      const horizon = this.ctx.currentTime - this.startTime + LOOKAHEAD;
      while (
        this.nextEventIdx < this.timeline.length &&
        this.timeline[this.nextEventIdx].t <= horizon
      ) {
        this._scheduleEvent(this.timeline[this.nextEventIdx]);
        this.nextEventIdx++;
      }
      if (this.ctx.currentTime - this.startTime >= this.totalDur) {
        const cb = this.onEnd;
        this.stop();
        this.state = "done";
        if (cb) cb();
      }
    };
    tick();
    this.schedulerId = setInterval(tick, 120);
  }

  _scheduleEvent(e) {
    const at = this.startTime + e.t;
    if (e.kind === "note" || e.kind === "glide") this._playVoice(e, at);
    else if (e.kind === "hiss") this._playHiss(e, at);
    else if (e.kind === "tick") this._playTick(at);
  }

  /** Vocal-ish tone: sine + filtered triangle an octave-rich layer + vibrato. */
  _playVoice(e, at) {
    const ctx = this.ctx;
    const dur = e.dur;
    const f1 = midiToFreq(e.midi);
    const f2 = e.kind === "glide" ? midiToFreq(e.midi2) : f1;

    const oscA = ctx.createOscillator();
    oscA.type = "sine";
    const oscB = ctx.createOscillator();
    oscB.type = "triangle";
    const filt = ctx.createBiquadFilter();
    filt.type = "lowpass";
    filt.frequency.value = 1800;
    const gain = ctx.createGain();

    for (const osc of [oscA, oscB]) {
      osc.frequency.setValueAtTime(f1, at);
      if (e.kind === "glide") osc.frequency.exponentialRampToValueAtTime(f2, at + dur);
    }

    // Gentle vibrato on sustained notes.
    let lfo = null;
    if (dur > 0.5) {
      lfo = ctx.createOscillator();
      lfo.frequency.value = 5.2;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = Math.min(f1, f2) * 0.006;
      lfo.connect(lfoGain);
      lfoGain.connect(oscA.frequency);
      lfoGain.connect(oscB.frequency);
      lfo.start(at);
      lfo.stop(at + dur + 0.1);
    }

    const peak = e.gain != null ? e.gain : 0.5;
    const g = gain.gain;
    g.setValueAtTime(0.0001, at);
    if (e.env === "cresc") {
      g.exponentialRampToValueAtTime(peak, at + dur * 0.9);
      g.linearRampToValueAtTime(0.0001, at + dur);
    } else if (e.env === "decresc") {
      g.linearRampToValueAtTime(peak, at + 0.05);
      g.exponentialRampToValueAtTime(0.001, at + dur);
      g.linearRampToValueAtTime(0.0001, at + dur);
    } else if (e.env === "swell") {
      g.exponentialRampToValueAtTime(peak, at + dur * 0.5);
      g.exponentialRampToValueAtTime(0.001, at + dur);
      g.linearRampToValueAtTime(0.0001, at + dur);
    } else {
      g.linearRampToValueAtTime(peak, at + Math.min(0.04, dur * 0.2));
      g.setValueAtTime(peak, at + Math.max(dur - 0.08, dur * 0.5));
      g.linearRampToValueAtTime(0.0001, at + dur);
    }

    oscA.connect(gain);
    const triGain = ctx.createGain();
    triGain.gain.value = 0.35;
    oscB.connect(triGain);
    triGain.connect(filt);
    filt.connect(gain);
    gain.connect(this.master);

    for (const osc of [oscA, oscB]) {
      osc.start(at);
      osc.stop(at + dur + 0.05);
      this.activeNodes.add(osc);
      osc.onended = () => this.activeNodes.delete(osc);
    }
    if (lfo) {
      this.activeNodes.add(lfo);
      lfo.onended = () => this.activeNodes.delete(lfo);
    }
  }

  _playHiss(e, at) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filt = ctx.createBiquadFilter();
    filt.type = "bandpass";
    filt.frequency.value = 5200;
    filt.Q.value = 0.6;
    const gain = ctx.createGain();
    const peak = e.gain != null ? e.gain : 0.25;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(peak, at + 0.15);
    gain.gain.setValueAtTime(peak, at + e.dur - 0.2);
    gain.gain.linearRampToValueAtTime(0.0001, at + e.dur);
    src.connect(filt);
    filt.connect(gain);
    gain.connect(this.master);
    src.start(at);
    src.stop(at + e.dur + 0.05);
    this.activeNodes.add(src);
    src.onended = () => this.activeNodes.delete(src);
  }

  _playTick(at) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = "square";
    osc.frequency.value = 1100;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.06);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(at);
    osc.stop(at + 0.08);
    this.activeNodes.add(osc);
    osc.onended = () => this.activeNodes.delete(osc);
  }
}
