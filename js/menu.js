// Startseiten: Hauptseite (Endlos oder Level, Soldat), Endlos-Seite, Levelwahl, Soldatenwahl. Bedienung mit Tastatur und Maus.
// Alle Felder sind Rechtecke aus rects(); dieselben Rechtecke zeichnen die Seite und fangen Klicks ab.
const Menu = {
  screen: "home", // home | endless | levels | skins | settings
  sel: 0, // Fokus per Tastatur: home 0 = Endlos, 1 = Level; levels 0..2
  hover: null, // Feld unter der Maus
  canvas: null,
  boss: null, // Gorilla als Bild auf der Level-Karte

  rects() {
    if (this.screen === "home") return [{ id: "endless", x: 40, y: 118, w: 270, h: 196 }, { id: "levels", x: 330, y: 118, w: 270, h: 196 }, { id: "skins", x: 516, y: 5, w: 114, h: 24 }, { id: "settings", x: 10, y: 5, w: 140, h: 24 }];
    const back = { id: "back", x: 10, y: 10, w: 96, h: 22 };
    if (this.screen === "endless") return [back, { id: "start", x: 220, y: 192, w: 200, h: 34 }];
    if (this.screen === "settings") return [back, ...this.SWITCHES.map(([id], i) => ({ id, x: 160, y: 92 + i * 55, w: 320, h: 44 }))];
    if (this.screen === "skins") return [back, ...SKINS.map((s, i) => ({ id: "skin" + i, x: 20 + i * 155, y: 80, w: 145, h: 210 }))];
    return [back, ...LEVELS.map((lv, i) => ({ id: "l" + i, x: 20 + i * 205, y: 90, w: 190, h: 204 }))];
  },

  SWITCHES: [["music", "Musik"], ["track", "Lied"], ["fx", "Soundeffekte"], ["voice", "Stimmen"]],

  focusId() {
    if (this.screen === "settings") return this.SWITCHES[this.sel][0];
    if (this.screen === "home") return ["endless", "levels"][this.sel];
    return this.screen === "endless" ? "start" : (this.screen === "skins" ? "skin" : "l") + this.sel;
  },

  hot(id) { return this.hover === id || this.focusId() === id; },

  // Maus über einem Feld: Tastatur-Fokus wandert mit.
  focus(id) {
    if (this.screen === "home" && (id === "endless" || id === "levels")) this.sel = id === "endless" ? 0 : 1;
    else if (this.screen === "levels" && id[0] === "l") this.sel = Number(id.slice(1));
    else if (this.screen === "skins" && id.startsWith("skin")) this.sel = Number(id.slice(4));
  },

  go(screen) {
    this.screen = screen;
    this.hover = null;
    if (screen === "levels") this.sel = Math.min(game.levelIndex, LEVELS.length - 1);
    if (screen === "home") this.sel = game.mode === "level" ? 1 : 0;
    if (screen === "skins") this.sel = Skin.index;
    if (screen === "settings") this.sel = 0;
  },

  activate(id) {
    if (id === "endless" || id === "levels" || id === "skins" || id === "settings") this.go(id);
    else if (id in SOUND_KEYS) Sound.toggle(id);
    else if (id === "track") Sound.nextTrack();
    else if (id.startsWith("skin")) this.pickSkin(Number(id.slice(4)));
    else if (id === "back") this.go("home");
    else {
      if (this.canvas) this.canvas.style.cursor = "";
      if (id === "start") game.start(); else game.start("level", Number(id.slice(1)));
    }
  },

  // Soldat wählen, wenn mit dem Highscore freigeschaltet.
  pickSkin(i) {
    if (!skinUnlocked(i, game.highscore)) return;
    Skin.index = i;
    saveSkin(game.store, i);
  },

  key(k) {
    const left = k === "arrowleft" || k === "a", right = k === "arrowright" || k === "d";
    const up = k === "arrowup" || k === "w", down = k === "arrowdown" || k === "s", ok = k === " " || k === "enter";
    if (this.screen === "home") {
      if (left) this.sel = 0; else if (right) this.sel = 1; else if (ok) this.activate(this.focusId()); else if (k === "s") this.go("skins");
    } else if (this.screen === "settings") {
      const n = this.SWITCHES.length;
      if (up) this.sel = (this.sel + n - 1) % n;
      else if (down) this.sel = (this.sel + 1) % n;
      else if (ok) this.activate(this.focusId());
      else if (k === "escape") this.go("home");
    } else if (this.screen === "skins") {
      const n = SKINS.length;
      if (left || up) this.sel = (this.sel + n - 1) % n;
      else if (right || down) this.sel = (this.sel + 1) % n;
      else if (ok) this.activate(this.focusId());
      else if (/^[1-9]$/.test(k) && SKINS[Number(k) - 1]) this.pickSkin(Number(k) - 1);
      else if (k === "escape") this.go("home");
    } else if (this.screen === "endless") {
      if (ok || k === "e") this.activate("start"); else if (k === "escape") this.go("home");
    } else {
      const n = LEVELS.length;
      if (left || up) this.sel = (this.sel + n - 1) % n;
      else if (right || down) this.sel = (this.sel + 1) % n;
      else if (ok) this.activate(this.focusId());
      else if (/^[1-9]$/.test(k) && LEVELS[Number(k) - 1]) this.activate("l" + (Number(k) - 1));
      else if (k === "escape") this.go("home");
    }
  },

  // ---- Zeichnen ----

  panel(x, y, w, h, hot) {
    ctx.fillStyle = "rgba(8,24,14,0.86)"; ctx.fillRect(x, y, w, h);
    if (hot) { ctx.fillStyle = "rgba(255,210,63,0.09)"; ctx.fillRect(x + 2, y + 2, w - 4, h - 4); }
    ctx.fillStyle = hot ? "#ffd23f" : "#3d5a44";
    ctx.fillRect(x, y, w, 2); ctx.fillRect(x, y + h - 2, w, 2); ctx.fillRect(x, y, 2, h); ctx.fillRect(x + w - 2, y, 2, h);
    ctx.fillStyle = hot ? "#fff3b0" : "#6f9a78"; // helle Ecken
    for (const [cx, cy] of [[x, y], [x + w - 5, y], [x, y + h - 5], [x + w - 5, y + h - 5]]) ctx.fillRect(cx, cy, 5, 5);
  },

  button(r, label, hot) {
    ctx.fillStyle = hot ? "#3f8a3a" : "#2a5a2e"; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = hot ? "#ffd23f" : "#6f9a78";
    ctx.fillRect(r.x, r.y, r.w, 2); ctx.fillRect(r.x, r.y + r.h - 2, r.w, 2); ctx.fillRect(r.x, r.y, 2, r.h); ctx.fillRect(r.x + r.w - 2, r.y, 2, r.h);
    drawText(label, r.x + r.w / 2, r.y + r.h / 2 - 8, 15, "#ffffff", "center");
  },

  backButton() { this.button(this.rects()[0], "< ZURÜCK", this.hot("back")); },

  controls() {
    if (TouchUI.on) {
      drawText("Links: springen und Granate   Rechts: ducken   Tippen aufs Bild: schießen", 320, 322, 12, "#ffffff", "center");
      return;
    }
    drawText("Springen/Klettern: Leertaste, W, Pfeil hoch oder 8   Ducken: S, Pfeil runter, 2 oder 5", 320, 316, 12, "#ffffff", "center");
    drawText("Maus: zielen, schießen   G oder rechte Maustaste: Granate   P: Pause   Esc: Menü", 320, 334, 12, "#ffffff", "center");
  },

  // Gorilla im Menü: derselbe Boss-Code wie im Spiel (Ausholen, Wurf-Bild), aber die Fässer rollen nur am Boden aus der Karte.
  // Eigene kleine Spielwelt (demoGame), damit nichts im echten Spiel landet. clip: Karte, außerhalb wird nichts gezeichnet.
  bossDemo(cx, bottom, maxH, clip) {
    if (!this.demo) {
      const b = new Boss("gorilla", 0);
      b.arrived = true; b.rollOnly = true; b.x = 300; b.y = CFG.GROUND_Y - b.h; b.cd = 0.5;
      this.demo = { boss: b, game: { projectiles: [], rnd: Math.random, player: { x: 120, w: 36, feet: CFG.GROUND_Y } }, t: game.time };
    }
    const d = this.demo, b = d.boss, dt = Math.min(0.05, Math.max(0, game.time - d.t));
    d.t = game.time;
    b.update(dt, 0, d.game);
    d.game.projectiles.forEach((p) => p.update(dt));
    d.game.projectiles = d.game.projectiles.filter((p) => !p.dead);
    const s = Math.min(1, maxH / b.h, 130 / b.w);
    ctx.save();
    ctx.beginPath(); ctx.rect(clip.x + 2, clip.y + 2, clip.w - 4, clip.h - 4); ctx.clip();
    ctx.translate(Math.round(cx - (b.x + b.w / 2) * s), Math.round(bottom - CFG.GROUND_Y * s));
    ctx.scale(s, s);
    b.draw(ctx);
    d.game.projectiles.forEach((p) => p.draw(ctx));
    ctx.restore();
  },

  // Boss-Bild, mittig um cx, Unterkante bottom, höchstens maxH hoch (verkleinert, wenn nötig).
  bossIcon(kind, cx, bottom, maxH, clip) {
    if (kind === "gorilla") { this.bossDemo(cx, bottom, maxH, clip); return; }
    if (!this.boss || this.boss.type !== kind) this.boss = new Boss(kind, 0);
    const b = this.boss, s = Math.min(1, maxH / b.h, 130 / b.w), w = Math.round(b.w * s), h = Math.round(b.h * s);
    ctx.save();
    ctx.translate(Math.round(cx - w / 2), Math.round(bottom - h));
    ctx.scale(s, s);
    b.x = 0; b.y = 0; b.cd = 9; b.dashT = 0; b.flash = 0; b.fireT = 0; b.burst = 0;
    b.draw(ctx);
    ctx.restore();
  },

  // Die Menüseiten sind 640 breit entworfen und stehen auf breiteren Bildern mittig.
  offset() { return Math.round((CFG.W - 640) / 2); },

  draw() {
    ctx.save();
    ctx.translate(this.offset(), 0);
    textDX = this.offset();
    this.drawScreen();
    textDX = 0;
    ctx.restore();
  },

  drawScreen() {
    if (this.screen === "home") this.drawHome();
    else if (this.screen === "skins") this.drawSkins();
    else if (this.screen === "settings") this.drawSettings();
    else if (this.screen === "endless") this.drawEndless();
    else this.drawLevels();
  },

  drawHome() {
    ctx.fillStyle = "rgba(6,12,9,0.5)"; ctx.fillRect(-this.offset(), 0, CFG.W, CFG.H); // Hintergrund steht still
    drawText("JUNGLE TROOPER", 320, 30, 46, "#ffd23f", "center");
    drawText("Wähle deinen Modus", 320, 86, 14, "#cfe0a0", "center");
    const [a, b] = this.rects();
    const hotA = this.hot("endless"), hotB = this.hot("levels"), oyA = hotA ? -4 : 0, oyB = hotB ? -4 : 0;
    this.panel(a.x, a.y + oyA, a.w, a.h, hotA);
    this.panel(b.x, b.y + oyB, b.w, b.h, hotB);
    // Endlos: der laufende Soldat mit Tempo-Strichen
    let cx = a.x + a.w / 2, y = a.y + oyA;
    drawText("ENDLOS", cx, y + 14, 26, "#ffffff", "center");
    const run = soldierSet().run, s = run[Math.floor(game.time / 0.1) % run.length];
    drawSprite(ctx, s, cx - s.w / 2, y + 46, false);
    drawText("Immer schneller, immer mehr", cx, y + 124, 12, "#cfe0a0", "center");
    drawText("Gegner. Jage den Rekord!", cx, y + 139, 12, "#cfe0a0", "center");
    drawText(game.highscore > 0 ? "Rekord: " + game.highscore : "Noch kein Rekord", cx, y + 158, 12, "#ffd23f", "center");
    // Level: ein Boss-Gegner
    cx = b.x + b.w / 2; y = b.y + oyB;
    drawText("LEVEL", cx, y + 14, 26, "#ffffff", "center");
    this.bossIcon("gorilla", cx, y + 114, 66, { x: b.x, y, w: b.w, h: b.h });
    drawText("3 feste Level mit Bossen,", cx, y + 124, 12, "#cfe0a0", "center");
    drawText("Speedrun auf Bestzeit", cx, y + 139, 12, "#cfe0a0", "center");
    const done = LEVELS.filter((lv, i) => loadBest(game.store, i) !== null).length;
    drawText("Geschafft: " + done + " von " + LEVELS.length, cx, y + 158, 12, "#ffd23f", "center");
    this.button(this.rects()[2], TouchUI.on ? "SOLDAT" : "SOLDAT [S]", this.hot("skins"));
    this.button(this.rects()[3], "EINSTELLUNGEN", this.hot("settings"));
    drawText(TouchUI.on ? "Tippen: öffnen" : "Pfeiltasten: wählen      Enter, Leertaste oder Klick: öffnen", 320, 328, 12, "#ffffff", "center");
  },

  drawSettings() {
    drawText("EINSTELLUNGEN", 320, 40, 30, "#ffd23f", "center");
    this.SWITCHES.forEach(([id, label], i) => {
      const r = this.rects()[i + 1];
      this.panel(r.x, r.y, r.w, r.h, this.hot(id));
      drawText(label, r.x + 18, r.y + 14, 16, "#ffffff", "left");
      if (id === "track") drawText(TRACKS[Sound.track].name + "  >", r.x + r.w - 18, r.y + 14, 16, "#ffd23f", "right");
      else drawText(Sound[id] ? "AN" : "AUS", r.x + r.w - 18, r.y + 14, 16, Sound[id] ? "#8fe08f" : "#8a9a8e", "right");
    });
    this.backButton();
    drawText(TouchUI.on ? "Tippen: umschalten" : "Klick oder Pfeiltasten + Enter: umschalten      Esc: zurück", 320, 328, 11, "#ffffff", "center");
  },

  drawSkins() {
    drawText("SOLDAT WÄHLEN", 320, 28, 30, "#ffd23f", "center");
    drawText("Neue Soldaten schaltest du im Endlos-Modus mit dem Highscore frei. Dein Rekord: " + game.highscore, 320, 64, 11, "#cfe0a0", "center");
    SKINS.forEach((sk, i) => {
      const r = this.rects()[i + 1], hot = this.hot(r.id), open = skinUnlocked(i, game.highscore), y = r.y + (hot ? -4 : 0), cx = r.x + r.w / 2;
      this.panel(r.x, y, r.w, r.h, hot);
      drawText(String(i + 1), r.x + 12, y + 8, 28, hot ? "#ffd23f" : "#ffffff", "left");
      drawText(sk.name, cx, y + 46, 15, open ? "#ffffff" : "#8a9a8e", "center");
      const run = soldierSet(i).run, s = run[Math.floor(game.time / 0.1) % run.length];
      ctx.globalAlpha = open ? 1 : 0.28;
      drawSprite(ctx, s, cx - s.w, y + 66, false, 2);
      ctx.globalAlpha = 1;
      if (!open) px(ctx, cx - 7, y + 114, 14, 10, "#cfd6dc"), px(ctx, cx - 4, y + 106, 8, 8, "#8a9a8e"), px(ctx, cx - 2, y + 108, 4, 6, "#1a2a20"); // Schloss
      drawText(open ? (i === Skin.index ? "AKTIV" : "Klick: wählen") : "Rekord " + sk.need, cx, y + 178, 12, open ? (i === Skin.index ? "#8fe08f" : "#cfe0a0") : "#ffd23f", "center");
    });
    this.backButton();
    drawText(TouchUI.on ? "Tippen: wählen" : "Klick oder 1 bis 4: wählen      Pfeiltasten + Enter      Esc: zurück", 320, 328, 11, "#ffffff", "center");
  },

  drawEndless() {
    drawText("ENDLOS-MODUS", 320, 34, 34, "#ffd23f", "center");
    this.panel(170, 96, 300, 150, false);
    drawText("Immer schneller, immer mehr Gegner.", 320, 110, 13, "#ffffff", "center");
    drawText("Wie weit kommst du?", 320, 130, 13, "#cfe0a0", "center");
    if (game.highscore > 0) drawText("Rekord: " + game.highscore, 320, 156, 15, "#ffd23f", "center");
    this.button(this.rects()[1], "LEERTASTE: START", this.hot("start"));
    this.backButton();
    this.controls();
  },

  drawLevels() {
    drawText("LEVEL WÄHLEN", 320, 28, 30, "#ffd23f", "center");
    drawText("Speedrun: so schnell wie möglich bis zum End-Boss", 320, 64, 12, "#cfe0a0", "center");
    LEVELS.forEach((lv, i) => {
      const r = this.rects()[i + 1], hot = this.hot(r.id), y = r.y + (hot ? -4 : 0), cx = r.x + r.w / 2;
      this.panel(r.x, y, r.w, r.h, hot);
      drawText(String(i + 1), r.x + 14, y + 8, 38, hot ? "#ffd23f" : "#ffffff", "left");
      for (let k = 0; k < 3; k++) px(ctx, r.x + r.w - 40 + k * 10, y + 14, 7, 7, k <= i ? "#ffd23f" : "#3d5a44"); // Schwierigkeit
      drawText(lv.name, cx, y + 54, 14, "#ffffff", "center");
      this.bossIcon(lv.boss.kind, cx, y + 154, 76, r);
      drawText("Mini-Boss: " + BOSS_DEF[lv.mini.kind].name, cx, y + 160, 10, "#cfe0a0", "center");
      drawText("End-Boss: " + BOSS_DEF[lv.boss.kind].name, cx, y + 173, 10, "#cfe0a0", "center");
      const best = loadBest(game.store, i);
      drawText(best === null ? "Noch keine Zeit" : "Bestzeit " + formatTime(best), cx, y + 187, 11, best === null ? "#8a9a8e" : "#ffd23f", "center");
    });
    this.backButton();
    drawText(TouchUI.on ? "Tippen: Level starten" : "Klick oder 1, 2, 3: Level starten      Pfeiltasten + Enter: wählen      Esc: zurück", 320, 328, 11, "#ffffff", "center");
  },
};

(() => {
  const canvas = document.getElementById("screen");
  Menu.canvas = canvas;
  const at = (e) => { const r = canvas.getBoundingClientRect(); return { x: ((e.clientX - r.left) * CFG.W) / r.width - Menu.offset(), y: ((e.clientY - r.top) * CFG.H) / r.height }; };
  const hit = (e) => { const p = at(e); return Menu.rects().find((r) => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h); };
  canvas.addEventListener("mousemove", (e) => {
    if (game.state !== "menu") { canvas.style.cursor = ""; return; }
    const r = hit(e);
    Menu.hover = r ? r.id : null;
    if (r) Menu.focus(r.id);
    canvas.style.cursor = r ? "pointer" : "default";
  });
  canvas.addEventListener("mouseleave", () => { Menu.hover = null; });
  canvas.addEventListener("click", (e) => {
    if (game.state !== "menu") return;
    const r = hit(e);
    if (r) Menu.activate(r.id);
  });
})();
