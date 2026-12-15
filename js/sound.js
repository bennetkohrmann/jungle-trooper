// Retro-Töne aus dem Code (WebAudio) und Browser-Stimme für die Soldaten-Sprüche.
// Ohne Audio-Unterstützung oder vor der ersten Eingabe passiert einfach nichts.
// SOUND_ON = false: Ton und Stimme sind vorerst aus (klang noch nicht gut). Auf true setzen, dann läuft alles wieder.
const SOUND_ON = false;
const MUTE_KEY = "jungleTrooper.muted";

const Sound = {
  ctx: null,
  muted: false,
  store: null,

  init(store) {
    this.store = store;
    try { this.muted = !!store && store.getItem(MUTE_KEY) === "1"; } catch (e) { this.muted = false; }
  },

  // Browser erlauben Ton erst nach einer Eingabe des Spielers.
  unlock() {
    if (!SOUND_ON) return;
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    } catch (e) { this.ctx = null; }
  },

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted && window.speechSynthesis) speechSynthesis.cancel();
    try { if (this.store) this.store.setItem(MUTE_KEY, this.muted ? "1" : "0"); } catch (e) { /* gesperrt: gilt nur für diese Sitzung */ }
    return this.muted;
  },

  // Ein Ton: Frequenz von f0 nach f1 in dur Sekunden, nach delay Sekunden gestartet.
  tone(f0, f1, dur, type = "square", vol = 0.06, delay = 0) {
    const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination);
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
    if (!SOUND_ON || this.muted || !this.ctx) return;
    try { this.EFFECTS[name](this); } catch (e) { /* Ton darf das Spiel nie stören */ }
  },

  speak(text) {
    if (!SOUND_ON || this.muted || !window.speechSynthesis || typeof SpeechSynthesisUtterance === "undefined") return;
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "en-US"; u.rate = 1.05; u.pitch = 0.8;
      const v = speechSynthesis.getVoices().find((x) => x.lang && x.lang.startsWith("en"));
      if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) { /* ohne Stimme bleibt die Sprechblase */ }
  },
};

addEventListener("keydown", () => Sound.unlock());
addEventListener("mousedown", () => Sound.unlock());
