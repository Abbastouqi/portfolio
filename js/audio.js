/* All sound is synthesised in code with the Web Audio API: no audio files, no paid APIs.
   Music: an original slow cinematic loop in D Hijaz (pad + dhol-style drums + a plucked rubab-like line).
   SFX: a multi-tone Pakistani truck "pressure horn", diesel engine, air brake, station reveal, ignition.
   Every voice takes a bus {ctx,...}, so the same code can also render offline (for the video). */
(function () {
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);
  const BPM = 84, BEAT = 60 / BPM, BAR = BEAT * 4;
  const CHORDS = [
    { pad: [50, 54, 57, 62], bass: 38, line: [62, 66, 69, 66, 74, 69, 66, 63] },   // D
    { pad: [50, 54, 57, 62], bass: 38, line: [62, 63, 66, 69, 66, 63, 62, 57] },   // D
    { pad: [51, 55, 58, 63], bass: 39, line: [63, 67, 70, 67, 75, 70, 67, 66] },   // Eb
    { pad: [50, 54, 57, 62], bass: 38, line: [66, 69, 74, 69, 66, 63, 62, 63] },   // D
    { pad: [55, 58, 62, 67], bass: 43, line: [67, 70, 74, 70, 67, 63, 62, 63] },   // Gm
    { pad: [48, 51, 55, 60], bass: 36, line: [60, 63, 67, 63, 72, 67, 63, 62] },   // Cm
    { pad: [51, 55, 58, 63], bass: 39, line: [70, 67, 63, 62, 63, 67, 70, 75] },   // Eb
    { pad: [50, 54, 57, 62], bass: 38, line: [74, 75, 74, 72, 70, 69, 66, 62] }    // D
  ];

  function noiseBuf(ctx) {
    if (ctx.__noise) return ctx.__noise;
    const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0);
    let seed = 12345;
    for (let i = 0; i < d.length; i++) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; d[i] = seed / 0x3fffffff - 1; }
    ctx.__noise = b; return b;
  }
  function impulse(ctx, sec, decay) {
    const n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, n, ctx.sampleRate);
    let seed = 777;
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < n; i++) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; d[i] = (seed / 0x3fffffff - 1) * Math.pow(1 - i / n, decay); }
    }
    return b;
  }
  function makeBus(ctx) {
    const master = ctx.createGain(); master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.25;
    master.connect(comp).connect(ctx.destination);
    const rev = ctx.createConvolver(); rev.buffer = impulse(ctx, 3.2, 2.6);
    const revOut = ctx.createGain(); revOut.gain.value = 0.55; rev.connect(revOut).connect(master);
    const music = ctx.createGain(); music.gain.value = 0.55; music.connect(master);
    const musicSend = ctx.createGain(); musicSend.gain.value = 0.45; music.connect(musicSend).connect(rev);
    const sfx = ctx.createGain(); sfx.gain.value = 0.9; sfx.connect(master);
    const sfxSend = ctx.createGain(); sfxSend.gain.value = 0.22; sfx.connect(sfxSend).connect(rev);
    return { ctx, master, music, sfx, rev };
  }
  function env(g, t, a, peak, hold, rel) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.setValueAtTime(peak, t + a + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel);
  }

  /* ---------- music voices ---------- */
  function pad(B, notes, t, dur) {
    const { ctx } = B;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 820; f.Q.value = 0.7;
    f.frequency.setValueAtTime(600, t); f.frequency.linearRampToValueAtTime(1100, t + dur * 0.5); f.frequency.linearRampToValueAtTime(700, t + dur + 0.8);
    const g = ctx.createGain(); env(g, t, 0.9, 0.05, Math.max(0.01, dur - 0.9), 1.2);
    f.connect(g).connect(B.music);
    for (const n of notes) for (const det of [-7, 7]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = midi(n); o.detune.value = det;
      o.connect(f); o.start(t); o.stop(t + dur + 2.2);
    }
  }
  function bassNote(B, n, t, v) {
    const { ctx } = B;
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = midi(n);
    const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = midi(n - 12);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 4;
    f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(140, t + 0.22);
    const g = ctx.createGain(); env(g, t, 0.008, 0.16 * v, 0.05, 0.25);
    o.connect(f); o2.connect(f); f.connect(g).connect(B.music);
    o.start(t); o2.start(t); o.stop(t + 0.5); o2.stop(t + 0.5);
  }
  function dagga(B, t, v) {            // low dhol head
    const { ctx } = B;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.28);
    const g = ctx.createGain(); env(g, t, 0.004, 0.5 * v, 0.02, 0.42);
    o.connect(g).connect(B.music); o.start(t); o.stop(t + 0.6);
    const n = ctx.createBufferSource(); n.buffer = noiseBuf(ctx);
    const nf = ctx.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 700;
    const ng = ctx.createGain(); env(ng, t, 0.002, 0.18 * v, 0.005, 0.06);
    n.connect(nf).connect(ng).connect(B.music); n.start(t, (t * 3.1) % 1.5); n.stop(t + 0.12);
  }
  function tilli(B, t, v) {            // high stick side
    const { ctx } = B;
    const n = ctx.createBufferSource(); n.buffer = noiseBuf(ctx);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 1.4;
    const g = ctx.createGain(); env(g, t, 0.002, 0.2 * v, 0.004, 0.07);
    n.connect(f).connect(g).connect(B.music); n.start(t, (t * 7.3) % 1.5); n.stop(t + 0.12);
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(560, t); o.frequency.exponentialRampToValueAtTime(380, t + 0.06);
    const og = ctx.createGain(); env(og, t, 0.002, 0.07 * v, 0.003, 0.06);
    o.connect(og).connect(B.music); o.start(t); o.stop(t + 0.12);
  }
  function pluck(B, n, t, v) {         // rubab-like pluck
    const { ctx } = B;
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = midi(n);
    const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = midi(n) * 2.003;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 6;
    f.frequency.setValueAtTime(4200, t); f.frequency.exponentialRampToValueAtTime(520, t + 0.3);
    const g = ctx.createGain(); env(g, t, 0.003, 0.075 * v, 0.01, 0.75);
    const g2 = ctx.createGain(); g2.gain.value = 0.35;
    o.connect(f); o2.connect(g2).connect(f); f.connect(g).connect(B.music);
    o.start(t); o2.start(t); o.stop(t + 1); o2.stop(t + 1);
  }
  /* level: 0 = silence, 1 = calm (pad + pluck), 2 = drive (adds bass + drums) */
  function scheduleBar(B, bar, t, level) {
    if (level <= 0) return;
    const c = CHORDS[bar % CHORDS.length];
    pad(B, c.pad, t, BAR);
    const e = BEAT / 2;
    for (let i = 0; i < 8; i++) {
      if (level >= 1 && (i % 2 === 0 || level >= 2 || bar % 2)) pluck(B, c.line[i], t + i * e, i % 4 === 0 ? 1 : 0.7);
    }
    if (level >= 1 && bar % 4 === 3) {   // little ornament at phrase ends
      [74, 75, 74, 72].forEach((n, k) => pluck(B, n + (bar % 8 === 7 ? -12 : 0), t + 3 * BEAT + k * (BEAT / 4), 0.55));
    }
    if (level >= 2) {
      const s = BEAT / 4;
      [0, 3, 6, 8, 10, 11, 14].forEach((k, j) => bassNote(B, c.bass, t + k * s, j === 0 ? 1 : 0.7));
      [0, 7, 10].forEach(k => dagga(B, t + k * s, k === 0 ? 1 : 0.75));
      [3, 6, 9, 12, 14, 15].forEach(k => tilli(B, t + k * s, k === 12 ? 1 : 0.6));
    }
  }

  /* ---------- sound effects ---------- */
  const HORNS = [
    [[[69, 73], 0, .17], [[69, 73], .23, .17], [[74, 78], .46, .7]],                    // da-da-DAAA
    [[[62, 66], 0, .15], [[66, 69], .19, .15], [[69, 74], .38, .75]],                   // rising
    [[[71, 75], 0, .3], [[68, 71], .34, .3], [[71, 75], .68, .55]],                     // paa-poo-paa
    [[[69], 0, .12], [[71], .14, .12], [[73], .28, .12], [[74, 78], .42, .14], [[81, 74], .6, .6]]  // tune
  ];
  function horn(B, t, which) {
    const { ctx } = B;
    const pat = HORNS[((which | 0) % HORNS.length + HORNS.length) % HORNS.length];
    const shaper = ctx.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; curve[i] = Math.tanh(x * 2.6); }
    shaper.curve = curve;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 320;
    const pk = ctx.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 1250; pk.Q.value = 1.1; pk.gain.value = 7;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4800;
    const out = ctx.createGain(); out.gain.value = 0.2;
    shaper.connect(hp).connect(pk).connect(lp).connect(out).connect(B.sfx);
    let end = t;
    for (const [notes, at, dur] of pat) {
      const s = t + at;
      const g = ctx.createGain(); env(g, s, 0.018, 0.5, Math.max(0.01, dur - 0.05), 0.07);
      g.connect(shaper);
      for (const n of notes) for (const det of [-6, 6]) {
        const o = ctx.createOscillator(); o.type = 'sawtooth';
        o.frequency.setValueAtTime(midi(n) * 0.965, s); o.frequency.exponentialRampToValueAtTime(midi(n), s + 0.05);
        o.detune.value = det;
        if (dur > .4) {
          const lfo = ctx.createOscillator(); lfo.frequency.value = 5.6;
          const lg = ctx.createGain(); lg.gain.value = 9; lfo.connect(lg).connect(o.detune);
          lfo.start(s); lfo.stop(s + dur + .2);
        }
        o.connect(g); o.start(s); o.stop(s + dur + .15);
      }
      end = Math.max(end, s + dur);
    }
    return end - t;
  }
  function airBrake(B, t) {
    const { ctx } = B;
    const n = ctx.createBufferSource(); n.buffer = noiseBuf(ctx);
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2600;
    const f2 = ctx.createBiquadFilter(); f2.type = 'peaking'; f2.frequency.value = 6200; f2.gain.value = 8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.015);
    g.gain.setValueAtTime(0.16, t + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
    n.connect(f).connect(f2).connect(g).connect(B.sfx); n.start(t, 0.3); n.stop(t + 0.9);
  }
  function reveal(B, t) {
    const { ctx } = B;
    const n = ctx.createBufferSource(); n.buffer = noiseBuf(ctx);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2.2;
    f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(3600, t + 0.9);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.05);
    n.connect(f).connect(g).connect(B.sfx); n.start(t, 0.7); n.stop(t + 1.1);
    [74, 78, 81, 86].forEach((m, i) => {
      const s = t + 0.75 + i * 0.07;
      for (const [mul, amp] of [[1, 0.06], [2.76, 0.014]]) {
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = midi(m) * mul;
        const og = ctx.createGain(); env(og, s, 0.004, amp, 0.01, 2.2);
        o.connect(og).connect(B.sfx); o.start(s); o.stop(s + 2.4);
      }
    });
    const b = ctx.createOscillator(); b.type = 'sine';
    b.frequency.setValueAtTime(74, t + 0.8); b.frequency.exponentialRampToValueAtTime(36, t + 2.0);
    const bg = ctx.createGain(); env(bg, t + 0.8, 0.01, 0.42, 0.05, 1.2);
    b.connect(bg).connect(B.sfx); b.start(t + 0.8); b.stop(t + 2.2);
  }
  function ignition(B, t) {
    const { ctx } = B;
    const n = ctx.createBufferSource(); n.buffer = noiseBuf(ctx);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 850; f.Q.value = 1.2;
    const g = ctx.createGain(); g.gain.value = 0;
    const lfo = ctx.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 13;
    const lg = ctx.createGain(); lg.gain.value = 0.09; lfo.connect(lg).connect(g.gain);
    n.connect(f).connect(g).connect(B.sfx);
    n.start(t); n.stop(t + 1.0); lfo.start(t); lfo.stop(t + 1.0);
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(30, t + 0.9); o.frequency.exponentialRampToValueAtTime(70, t + 1.15); o.frequency.exponentialRampToValueAtTime(36, t + 1.9);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380;
    const og = ctx.createGain(); env(og, t + 0.9, 0.03, 0.3, 0.3, 0.7);
    o.connect(lp).connect(og).connect(B.sfx); o.start(t + 0.9); o.stop(t + 2.1);
  }
  function clunk(B, t) {
    const { ctx } = B;
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.12);
    const g = ctx.createGain(); env(g, t, 0.002, 0.16, 0.01, 0.16);
    o.connect(g).connect(B.sfx); o.start(t); o.stop(t + 0.25);
    const n = ctx.createBufferSource(); n.buffer = noiseBuf(ctx);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 3;
    const ng = ctx.createGain(); env(ng, t, 0.001, 0.08, 0.002, 0.04);
    n.connect(f).connect(ng).connect(B.sfx); n.start(t, 1.1); n.stop(t + 0.06);
  }
  function makeEngine(B) {
    const { ctx } = B;
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 34;
    const sub = ctx.createOscillator(); sub.type = 'square'; sub.frequency.value = 17;
    const n = ctx.createBufferSource(); n.buffer = noiseBuf(ctx); n.loop = true;
    const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 160; nf.Q.value = 0.8;
    const ng = ctx.createGain(); ng.gain.value = 0.35;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 330;
    const subG = ctx.createGain(); subG.gain.value = 0.5;
    const chug = ctx.createGain(); chug.gain.value = 0.7;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 9;
    const lfoG = ctx.createGain(); lfoG.gain.value = 0.3; lfo.connect(lfoG).connect(chug.gain);
    const out = ctx.createGain(); out.gain.value = 0;
    o.connect(lp); sub.connect(subG).connect(lp); n.connect(nf).connect(ng).connect(lp);
    lp.connect(chug).connect(out).connect(B.sfx);
    o.start(); sub.start(); n.start(); lfo.start();
    return {
      set(speed01, on, at) {
        const t = at == null ? ctx.currentTime : at, k = Math.max(0, Math.min(1, speed01));
        const f = 32 + k * 40;
        o.frequency.setTargetAtTime(f, t, 0.25); sub.frequency.setTargetAtTime(f / 2, t, 0.25);
        lfo.frequency.setTargetAtTime(f / 3.5, t, 0.25);
        lp.frequency.setTargetAtTime(280 + k * 420, t, 0.3);
        out.gain.setTargetAtTime(on ? 0.11 + k * 0.1 : 0, t, on ? 0.3 : 0.5);
      }
    };
  }

  /* ---------- live controller ---------- */
  class PFAudio {
    constructor() { this.ctx = null; this.level = 0; this.musicOn = true; this.sfxOn = true; this.lastClunk = 0; }
    init() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.B = makeBus(this.ctx);
      this.engine = makeEngine(this.B);
      this.bar = 0; this.nextBar = this.ctx.currentTime + 0.15;
      this.timer = setInterval(() => this._tick(), 60);
      this.setMusic(this.musicOn); this.setSfx(this.sfxOn);
    }
    _tick() {
      const c = this.ctx; if (!c) return;
      while (this.nextBar < c.currentTime + 0.5) {
        scheduleBar(this.B, this.bar, this.nextBar, this.musicOn ? this.level : 0);
        this.nextBar += BAR; this.bar++;
      }
    }
    setLevel(l) { this.level = l; }
    setMusic(on) { this.musicOn = on; if (this.B) this.B.music.gain.setTargetAtTime(on ? 0.55 : 0, this.ctx.currentTime, 0.2); }
    setSfx(on) { this.sfxOn = on; if (this.B) this.B.sfx.gain.setTargetAtTime(on ? 0.9 : 0, this.ctx.currentTime, 0.1); }
    duck(sec) {
      if (!this.B || !this.musicOn) return;
      const g = this.B.music.gain, t = this.ctx.currentTime;
      g.cancelScheduledValues(t); g.setTargetAtTime(0.2, t, 0.05); g.setTargetAtTime(0.55, t + sec, 0.4);
    }
    play(name, arg) {
      if (!this.ctx || !this.sfxOn) return;
      const t = this.ctx.currentTime + 0.02;
      if (name === 'horn') { const d = horn(this.B, t, arg); this.duck(d + 0.3); }
      else if (name === 'brake') airBrake(this.B, t);
      else if (name === 'reveal') reveal(this.B, t);
      else if (name === 'ignition') ignition(this.B, t);
      else if (name === 'clunk') { if (t - this.lastClunk > 0.12) { this.lastClunk = t; clunk(this.B, t); } }
    }
    setEngine(speed01, on) { if (this.engine) this.engine.set(speed01, on); }
  }

  /* Offline render for the video soundtrack.
     spec = {duration, sampleRate, events:[{t, name, arg}], engine:[[t, speed01, on]], level:[[t, level]]} */
  PFAudio.renderOffline = async function (spec) {
    const sr = spec.sampleRate || 48000;
    const ctx = new OfflineAudioContext(2, Math.ceil(spec.duration * sr), sr);
    const B = makeBus(ctx);
    const levelAt = t => { let l = 0; for (const [tt, v] of (spec.level || [])) if (tt <= t) l = v; return l; };
    if (spec.music !== false) for (let bar = 0, t = spec.musicStart || 0; t < spec.duration; bar++, t += BAR) scheduleBar(B, bar, t, levelAt(t + 0.01));
    if (spec.sfx !== false) {
      const E = makeEngine(B);
      for (const [t, k, on] of (spec.engine || [])) E.set(k, on, t);
      for (const e of (spec.events || [])) {
        if (e.name === 'horn') horn(B, e.t, e.arg);
        else if (e.name === 'brake') airBrake(B, e.t);
        else if (e.name === 'reveal') reveal(B, e.t);
        else if (e.name === 'ignition') ignition(B, e.t);
        else if (e.name === 'clunk') clunk(B, e.t);
      }
    }
    const buf = await ctx.startRendering();
    return PFAudio.toWav(buf);
  };
  PFAudio.toWav = function (buf) {
    const ch = buf.numberOfChannels, n = buf.length, sr = buf.sampleRate;
    const out = new DataView(new ArrayBuffer(44 + n * ch * 2));
    const ws = (o, s) => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
    ws(0, 'RIFF'); out.setUint32(4, 36 + n * ch * 2, true); ws(8, 'WAVE'); ws(12, 'fmt ');
    out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true);
    out.setUint32(24, sr, true); out.setUint32(28, sr * ch * 2, true); out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true);
    ws(36, 'data'); out.setUint32(40, n * ch * 2, true);
    const data = []; for (let c = 0; c < ch; c++) data.push(buf.getChannelData(c));
    let o = 44;
    for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { const v = Math.max(-1, Math.min(1, data[c][i])); out.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2; }
    return new Blob([out.buffer], { type: 'audio/wav' });
  };
  PFAudio.BAR = BAR;
  window.PFAudio = PFAudio;
})();
