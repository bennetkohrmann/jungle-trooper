// Musik und Retro-Töne aus dem Code (WebAudio), Browser-Stimme für die Soldaten-Sprüche. Alles einzeln schaltbar in den
// Einstellungen: Musik ist an, Effekte und Stimmen sind aus (klangen noch nicht gut).
// Ohne Audio-Unterstützung oder vor der ersten Eingabe passiert einfach nichts.
const MUTE_KEY = "jungleTrooper.muted";
const SOUND_KEYS = { music: true, fx: false, voice: false }; // Schalter und ihre Voreinstellung

// Eigene Chiptune-Lieder aus dem Code, also ohne Lizenz. melody: Achtelnoten als MIDI-Nummern (0 = Pause),
// bass: ein Grundton je Takt (8 Achtel), len: Sekunden pro Achtel.
const TRACKS = [
  { name: "Dschungel", len: 0.22, wave: "square", vol: 0.018, bass: [45, 43, 41, 40, 45, 43, 41, 40], melody: [
    69, 0, 72, 0, 76, 0, 74, 72,  74, 0, 71, 0, 67, 0, 71, 0,  72, 0, 69, 0, 65, 0, 69, 72,  71, 0, 68, 0, 64, 0, 68, 71,
    69, 0, 72, 0, 76, 0, 79, 76,  77, 0, 74, 0, 71, 0, 74, 77,  76, 0, 72, 0, 69, 0, 72, 76,  74, 71, 68, 71, 69, 0, 0, 0 ] },
  { name: "Action", len: 0.15, wave: "square", vol: 0.016, bass: [40, 40, 36, 38, 40, 40, 43, 35], melody: [
    64, 64, 67, 64, 71, 0, 69, 67,  64, 64, 67, 64, 74, 0, 71, 69,  72, 72, 67, 72, 76, 0, 74, 72,  74, 74, 69, 74, 78, 0, 76, 74,
    76, 0, 71, 0, 67, 69, 71, 74,  76, 0, 79, 0, 78, 76, 74, 71,  79, 0, 74, 0, 71, 74, 79, 83,  78, 75, 71, 75, 76, 0, 0, 0 ] },
  { name: "Mondnacht", len: 0.32, wave: "triangle", vol: 0.04, bass: [38, 46, 41, 36, 38, 43, 45, 38], melody: [
    69, 0, 0, 74, 0, 0, 77, 0,  74, 0, 0, 70, 0, 0, 65, 0,  69, 0, 0, 72, 0, 0, 77, 0,  76, 0, 0, 72, 0, 0, 67, 0,
    69, 0, 74, 0, 77, 0, 81, 0,  79, 0, 74, 0, 70, 0, 67, 0,  69, 0, 73, 0, 76, 0, 73, 0,  74, 0, 0, 0, 0, 0, 0, 0 ] },
  { name: "Siegesmarsch", len: 0.19, wave: "square", vol: 0.016, bass: [48, 43, 45, 41, 48, 41, 43, 48], melody: [
    72, 0, 72, 74, 76, 0, 79, 0,  74, 0, 74, 76, 79, 0, 83, 0,  81, 0, 76, 0, 72, 76, 81, 0,  81, 0, 77, 0, 72, 77, 81, 0,
    84, 0, 79, 0, 76, 0, 72, 0,  77, 79, 81, 0, 84, 0, 81, 0,  79, 0, 74, 0, 71, 74, 79, 83,  84, 0, 79, 0, 84, 0, 0, 0 ] },
];
const TRACK_KEY = "jungleTrooper.track";

const Sound = {
  ctx: null,
  muted: false,
  store: null,
  music: true,
  fx: false,
  voice: false,
  track: 0, // Nummer in TRACKS
  step: 0, // nächste Achtel der Melodie
  nextAt: 0, // ihre Startzeit in ctx.currentTime
  out: null, // Lautstärkeregler der Musik

  init(store) {
    this.store = store;
    try { this.track = TRACKS[store.getItem(TRACK_KEY)] ? Number(store.getItem(TRACK_KEY)) : 0; } catch (e) { this.track = 0; }
    try { this.muted = !!store && store.getItem(MUTE_KEY) === "1"; } catch (e) { this.muted = false; }
    for (const [k, def] of Object.entries(SOUND_KEYS)) {
      let v = null;
      try { v = store && store.getItem("jungleTrooper." + k); } catch (e) { /* gesperrt: Voreinstellung */ }
      this[k] = v === "1" || (v !== "0" && def);
    }
  },

  nextTrack() {
    this.track = (this.track + 1) % TRACKS.length;
    this.step = 0;
    if (!this.music) this.toggle("music");
    try { if (this.store) this.store.setItem(TRACK_KEY, String(this.track)); } catch (e) { /* gesperrt: gilt nur für diese Sitzung */ }
  },

  toggle(k) {
    this[k] = !this[k];
    if (this[k]) this.muted = false;
    else if (k === "voice" && window.speechSynthesis) speechSynthesis.cancel();
    try {
      if (this.store) { this.store.setItem("jungleTrooper." + k, this[k] ? "1" : "0"); if (this[k]) this.store.setItem(MUTE_KEY, "0"); }
    } catch (e) { /* gesperrt: gilt nur für diese Sitzung */ }
    this.unlock();
  },

  // Browser erlauben Ton erst nach einer Eingabe des Spielers.
  unlock() {
    if (!this.music && !this.fx && !this.voice) return;
    if (this.ctx) { if (this.ctx.state !== "running") this.ctx.resume(); return; } // iOS kennt neben "suspended" auch "interrupted"
    try {
      if (navigator.audioSession) navigator.audioSession.type = "playback"; // iPhone: sonst schweigt WebAudio, sobald der Lautlos-Schalter an ist
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.out = this.ctx.createGain();
      this.out.connect(this.ctx.destination);
      const s = this.ctx.createBufferSource(); // stiller Ton in der Eingabe selbst, ältere Safaris geben erst damit frei
      s.buffer = this.ctx.createBuffer(1, 1, 22050); s.connect(this.ctx.destination); s.start(0);
      this.ctx.resume();
      setInterval(() => this.pump(), 80);
    } catch (e) { this.ctx = null; }
  },

  // Plant die Melodie immer ein Stück im Voraus ein.
  pump() {
    const c = this.ctx, play = this.music && !this.muted && !document.hidden && c.state === "running";
    this.out.gain.value = play ? 3.5 : 0; // die Töne sind leise angelegt, Handylautsprecher brauchen mehr
    if (!play) return;
    if (this.nextAt < c.currentTime) this.nextAt = c.currentTime + 0.05;
    const t = TRACKS[this.track], hz = (m) => 440 * 2 ** ((m - 69) / 12);
    while (this.nextAt < c.currentTime + 0.3) {
      this.step %= t.melody.length;
      const note = t.melody[this.step], at = this.nextAt - c.currentTime, bass = hz(t.bass[this.step >> 3]);
      if (note) this.tone(hz(note), hz(note), t.len * 1.6, t.wave, t.vol, at, this.out);
      if (this.step % 4 === 0) this.tone(bass, bass, t.len * 3.5, "triangle", 0.05, at, this.out);
      this.step++;
      this.nextAt += t.len;
    }
  },

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted && window.speechSynthesis) speechSynthesis.cancel();
    try { if (this.store) this.store.setItem(MUTE_KEY, this.muted ? "1" : "0"); } catch (e) { /* gesperrt: gilt nur für diese Sitzung */ }
    return this.muted;
  },

  // Ein Ton: Frequenz von f0 nach f1 in dur Sekunden, nach delay Sekunden gestartet.
  tone(f0, f1, dur, type = "square", vol = 0.06, delay = 0, dest = this.ctx.destination) {
    const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + dur + 0.02);
  },

  noise(dur, vol = 0.1, delay = 0) {
    const c = this.ctx, t = c.currentTime + delay;
    const buf = c.createBuffer(1, Math.max(1, Math.floor(c.sampleRate * dur)), c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = c.createBufferSource(), g = c.createGain();
    s.buffer = buf; g.gain.value = vol;
    s.connect(g); g.connect(c.destination);
    s.start(t);
  },

  EFFECTS: {
    shoot: (s) => { s.tone(900, 180, 0.09, "square", 0.05); s.noise(0.05, 0.04); },
    jump: (s) => s.tone(260, 520, 0.12, "square", 0.04),
    hit: (s) => s.tone(300, 90, 0.1, "sawtooth", 0.05),
    hurt: (s) => { s.tone(220, 60, 0.25, "sawtooth", 0.08); s.noise(0.12, 0.06); },
    boom: (s) => { s.noise(0.45, 0.16); s.tone(120, 30, 0.4, "sawtooth", 0.08); },
    pickup: (s) => { s.tone(660, 660, 0.07, "square", 0.05); s.tone(990, 990, 0.1, "square", 0.05, 0.07); },
    alarm: (s) => { for (let i = 0; i < 3; i++) { s.tone(520, 520, 0.14, "square", 0.06, i * 0.3); s.tone(380, 380, 0.14, "square", 0.06, i * 0.3 + 0.15); } },
    win: (s) => [523, 659, 784, 1047].forEach((f, i) => s.tone(f, f, 0.16, "square", 0.06, i * 0.13)),
    bossHit: (s) => s.tone(180, 120, 0.06, "square", 0.05),
  },

  play(name) {
    if (!this.fx || this.muted || !this.ctx) return;
    try { this.EFFECTS[name](this); } catch (e) { /* Ton darf das Spiel nie stören */ }
  },

  speak(text) {
    if (!this.voice || this.muted || !window.speechSynthesis || typeof SpeechSynthesisUtterance === "undefined") return;
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "en-US"; u.rate = 1.05; u.pitch = 0.8;
      const v = speechSynthesis.getVoices().find((x) => x.lang && x.lang.startsWith("en"));
      if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) { /* ohne Stimme bleibt die Sprechblase */ }
  },
};

for (const ev of ["keydown", "mousedown", "pointerup", "touchend", "click"]) addEventListener(ev, () => Sound.unlock(), true); // Safari zählt erst touchend als Eingabe
