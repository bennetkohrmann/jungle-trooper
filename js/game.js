// Spielzustand und Schleife. window.game ist auch zum Prüfen von außen gedacht (Konsole, Tests).
const canvas = document.getElementById("screen");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;

// Schrift wird nicht ins kleine Pixelbild gemalt (das wäre unscharf), sondern gesammelt und danach
// in voller Bildschirmauflösung auf die zweite Ebene #text geschrieben.
const textCanvas = document.getElementById("text");
const tctx = textCanvas.getContext("2d");
let textQueue = [];
let textDX = 0; // Verschiebung nach rechts, solange das (640 breite) Menü gezeichnet wird

function drawText(str, x, y, size, color, align) {
  textQueue.push([str, x + textDX, y, size, color, align || "left"]);
}

function flushText() {
  const k = textCanvas.width / CFG.W;
  tctx.clearRect(0, 0, textCanvas.width, textCanvas.height);
  tctx.textBaseline = "top";
  for (const [str, x, y, size, color, align] of textQueue) {
    tctx.font = "bold " + size * k + 'px "Courier New", monospace';
    tctx.textAlign = align;
    tctx.fillStyle = "#14141e";
    tctx.fillText(str, x * k + k, y * k + k);
    tctx.fillStyle = color;
    tctx.fillText(str, x * k, y * k);
  }
  textQueue = [];
}

function safeStore() {
  try { return window.localStorage; } catch (e) { return null; } // gesperrt, z. B. bei strengen Datenschutz-Einstellungen
}

const game = {
  state: "menu", // menu | playing | paused | gameover | levelclear
  mode: "endless", // endless | level
  levelIndex: 0,
  level: null, // Beschreibung aus LEVELS, nur im Level-Modus
  events: [], // feste Ereignisse des Levels (siehe buildEvents)
  eventIdx: 0,
  levelPos: 0, // Strecke im Level; steht still, solange ein Boss lebt
  levelTime: 0, // Sekunden seit Start (Speedrun-Uhr)
  levelBest: null,
  rnd: Math.random, // im Level mit festem Startwert, damit alles gleich bleibt
  overAt: 0, // Zeit des Game Overs / Level-Endes (kurze Sperre gegen versehentlichen Neustart)
  score: 0,
  highscore: 0,
  hearts: CFG.HEARTS,
  distance: 0,
  kills: 0,
  time: 0,
  jumpLock: false,
  prevJump: false,
  jumpEdge: false,
  jumpBuf: 0, // Sekunden, die ein Tipp auf den Sprungknopf noch gilt (kurz vor dem Landen oder kürzer als ein Bild)
  newRecord: false,
  newSkin: null,
  fireCd: 0,
  spawnCd: 2,
  segCd: 4,
  platformsSeen: 0,
  pickupCd: 10,
  player: new Player(),
  enemies: [],
  bullets: [],
  platforms: [],
  ladders: [],
  vines: [],
  projectiles: [],
  pickups: [],
  effects: [], // Explosionen: { x, y, t }
  grenades: 0,
  boss: null, // der lebende Boss (steht auch in enemies)
  lastSpeech: null, // Zeit (game.time) des letzten Spruchs
  bubble: null, // Sprechblase { text, t }
  killTimes: [], // Zeiten der letzten Abschüsse für die Serie
  store: safeStore(),

  // mode "endless" (Standard) oder "level" mit levelIndex (0 = Level 1).
  start(mode = "endless", levelIndex = 0) {
    this.mode = mode;
    this.levelIndex = levelIndex;
    this.level = mode === "level" ? LEVELS[levelIndex] : null;
    this.events = this.level ? buildEvents(this.level) : [];
    this.eventIdx = 0;
    this.levelPos = 0;
    this.levelTime = 0;
    this.levelBest = this.level ? loadBest(this.store, levelIndex) : null;
    this.rnd = this.level ? rng(this.level.seed + 7) : Math.random;
    this.state = "playing";
    this.score = 0;
    this.distance = 0;
    this.kills = 0;
    this.hearts = CFG.HEARTS;
    this.enemies = [];
    this.bullets = [];
    this.platforms = [];
    this.ladders = [];
    this.vines = [];
    this.projectiles = [];
    this.pickups = [];
    this.effects = [];
    this.grenades = 0;
    this.boss = null;
    this.lastSpeech = null;
    this.bubble = null;
    this.killTimes = [];
    this.newRecord = false;
    this.newSkin = null;
    this.fireCd = 0;
    this.spawnCd = 2;
    this.segCd = 4;
    this.platformsSeen = 0;
    this.pickupCd = 10;
    this.player.reset();
    this.jumpBuf = 0;
    Input.tap = false;
    this.jumpLock = Input.jump; // eine beim Start gehaltene Taste löst keinen Sprung aus
    this.highscore = loadHighscore(this.store);
    this.say("Locked and loaded!");
  },

  // Zurück ins Menü (screen: home | endless | levels): Spielstand aufräumen, damit nichts Altes im Hintergrund hängt.
  toMenu(screen) {
    this.state = "menu";
    for (const k of ["enemies", "bullets", "platforms", "ladders", "vines", "projectiles", "pickups", "effects"]) this[k] = [];
    this.boss = null;
    this.bubble = null;
    this.player.reset();
    Menu.go(screen);
  },

  // Soldaten-Spruch: Sprechblase plus Stimme, höchstens einer alle 8 s. Gibt zurück, ob er gesagt wurde.
  say(text) {
    if (!speechAllowed(this.time, this.lastSpeech)) return false;
    this.lastSpeech = this.time;
    this.bubble = { text, t: 2.4 };
    Sound.speak(text);
    return true;
  },

  step(dt) {
    // Nie negativ (das erste Bild kann einen früheren Zeitstempel haben) und nie größer als MAX_DT.
    dt = Math.max(0, Math.min(dt, CFG.MAX_DT));
    if (this.state === "paused") return;
    this.time += dt;
    if (this.state === "menu") this.player.anim += dt;
    if (this.state !== "playing") return;

    if (!Input.jump) this.jumpLock = false;
    // In Teilschritten von höchstens 1/60 s, damit schnelle Schüsse bei Rucklern nicht durch Gegner fliegen.
    const n = Math.max(1, Math.ceil(dt * 60 - 1e-9));
    for (let i = 0; i < n && this.state === "playing"; i++) this.tick(dt / n);
  },

  tick(dt) {
    const tapped = Input.tap;
    if (tapped) { Input.tap = false; this.jumpBuf = 0.15; this.jumpLock = false; }
    this.jumpEdge = tapped || (Input.jump && !this.prevJump); // Taste gerade neu gedrückt
    this.prevJump = Input.jump;
    const jump = Input.jump || this.jumpBuf > 0;
    this.jumpBuf = Math.max(0, this.jumpBuf - dt);
    this.tryClimb(jump);
    const d = this.level ? { speed: this.level.speed } : difficulty(this.distance); // Level: festes Tempo
    if (this.level) this.levelTime += dt;
    if (this.bubble && (this.bubble.t -= dt) <= 0) this.bubble = null;
    const speed = this.player.climbing ? 0 : d.speed; // beim Klettern steht die Welt still, Leiter und Liane bleiben starr
    this.distance += speed * dt;
    if (this.level) this.runEvents(speed * dt);
    for (const list of [this.platforms, this.ladders, this.vines]) list.forEach((o) => o.update(dt, speed));
    this.platforms = this.platforms.filter((p) => !p.dead);
    this.ladders = this.ladders.filter((o) => !o.dead);
    this.vines = this.vines.filter((o) => !o.dead);
    const wasOnGround = this.player.onGround;
    this.player.update(dt, { jump: jump && !this.jumpLock, duck: Input.duck }, this.platforms);
    if (this.player.climbing || (wasOnGround && this.player.vy < 0)) this.jumpBuf = 0; // Tipp ist verbraucht
    if (wasOnGround && !this.player.onGround && this.player.vy < 0 && !this.player.climbing) Sound.play("jump");

    this.fireCd = Math.max(0, this.fireCd - dt);
    if (Input.fire) this.fire();
    this.bullets.forEach((b) => b.update(dt));

    if (!this.level) this.spawnRandom(d, dt);
    this.enemies.forEach((e) => e.update(dt, speed, this));
    this.projectiles.forEach((p) => p.update(dt));
    this.pickups.forEach((k) => k.update(dt, speed));
    this.effects.forEach((f) => { f.t += dt; });
    this.effects = this.effects.filter((f) => f.t < 0.3);
    for (const g of this.projectiles) { // Granate: am Boden oder an einem Gegner hochgehen
      if (g.kind !== "grenade" || g.dead) continue;
      if (g.y >= CFG.GROUND_Y - 10 || this.enemies.some((e) => !e.dead && rectsOverlap(g.hitbox(), e.hitbox()))) {
        g.dead = true;
        this.explodeAt(g.x + g.w / 2, g.y + g.h / 2);
      }
    }
    for (const k of this.pickups) {
      if (k.dead || !rectsOverlap(this.player.hitbox(), k.hitbox())) continue;
      k.dead = true;
      Sound.play("pickup");
      if (k.kind === "heart") { this.hearts = Math.min(CFG.HEARTS, this.hearts + 1); this.say("Roger that!"); }
      else this.grenades = Math.min(3, this.grenades + 1);
    }
    this.pickups = this.pickups.filter((k) => !k.dead);

    for (const b of this.bullets) {
      for (const e of this.enemies) {
        if (b.dead || e.dead || !rectsOverlap(b, e.hitbox())) continue;
        b.dead = true;
        if (e.isBoss) { e.hit(1); continue; }
        e.hp = (e.hp ?? 1) - 1; // Soldaten halten zwei Treffer aus
        if (e.hp <= 0) { e.dead = true; this.registerKill(); }
      }
      for (const p of this.projectiles) { // Schüsse fangen Kokosnüsse und Kugeln ab (kein Abschuss-Punkt)
        if (b.dead || p.dead || p.kind === "grenade" || !rectsOverlap(b, p.hitbox())) continue;
        b.dead = p.dead = true;
      }
    }
    this.score = calcScore(this.distance, this.kills);
    if (this.player.invuln <= 0) {
      const hit = this.enemies.find((e) => !e.dead && rectsOverlap(this.player.hitbox(), e.hitbox()));
      const shot = this.projectiles.find((p) => !p.dead && p.kind !== "grenade" && rectsOverlap(this.player.hitbox(), p.hitbox()));
      if (hit && !hit.isBoss) hit.dead = true; // Bosse sterben nicht an der Berührung
      if (shot) shot.dead = true;
      if (hit || shot) this.hurt();
    }
    this.bullets = this.bullets.filter((b) => !b.dead);
    if (this.boss && this.boss.dead) this.bossDefeated();
    this.enemies = this.enemies.filter((e) => !e.dead);
    this.projectiles = this.projectiles.filter((p) => !p.dead);
  },

  // Ein Treffer auf den Spieler: Herz weg. Danach kurz unverwundbar, bei 0 Herzen Game Over.
  hurt() {
    this.hearts--;
    this.player.invuln = CFG.INVULN;
    Sound.play("hurt");
    this.say("Taking fire!");
    if (this.hearts <= 0) this.gameOver();
  },

  // Ein Baumkronen-Abschnitt: Plattform mit Leiter (unten, am Anfang) oder Liane (hängt kurz dahinter).
  // Länge 1000+: auch bei Höchsttempo reicht die Plattform noch, wenn der Aufstieg fertig ist.
  spawnSegment(x, opts = {}) {
    const platform = new Platform(x, 1000 + this.rnd() * 250);
    const access = opts.access ?? (this.rnd() < 0.5 ? "ladder" : "vine");
    this.platforms.push(platform);
    if (access === "ladder") this.ladders.push(new Ladder(x + 6)); else this.vines.push(new Vine(x + 40));
    this.platformsSeen++;
    if (!opts.bare) {
      if (this.rnd() < 0.3) this.enemies.push(new Bat(x + platform.w * 0.7, CFG.CANOPY_Y - 76)); // Kopfhöhe oben
      if (this.rnd() < 0.5) this.enemies.push(new Monkey(platform, platform.w * 0.65));
      if (this.rnd() < 0.3) this.enemies.push(new Spider(x + platform.w * 0.35, CFG.CANOPY_Y));
      if (this.rnd() < 0.5) this.spawnPickup(x + platform.w * 0.5, CFG.CANOPY_Y - 30);
    }
    return { platform, access };
  },

  // Zufälliges Extra: Herz nur, wenn der Spieler nicht voll ist.
  spawnPickup(x, y) {
    const r = this.rnd();
    const kind = this.hearts < CFG.HEARTS && r < 0.5 ? "heart" : "grenade";
    const k = new Pickup(kind, x, y);
    this.pickups.push(k);
    return k;
  },

  // Wurf Richtung Maus (ohne Maus nach rechts), höchstens so viele wie im Vorrat.
  throwGrenade() {
    if (this.state !== "playing" || this.grenades <= 0) return;
    const gun = this.player.gunPos(), dir = aimVector(gun, Input.aim), v = 320 * K;
    this.projectiles.push(new Grenade(gun.x, gun.y, dir.x * v, dir.y * v));
    this.grenades--;
  },

  // Explosion: alle Gegner und feindlichen Geschosse im Umkreis von 90 px weg.
  explodeAt(x, y) {
    const R = 90, near = (b) => Math.hypot(b.x + b.w / 2 - x, b.y + b.h / 2 - y) <= R;
    for (const e of this.enemies) {
      if (e.dead || !near(e.hitbox())) continue;
      if (e.isBoss) e.hit(4); // Boss: Schaden statt sofort weg
      else { e.dead = true; this.registerKill(); }
    }
    Sound.play("boom");
    for (const p of this.projectiles) {
      if (p.kind !== "grenade" && near(p.hitbox())) p.dead = true;
    }
    this.effects.push({ x, y, t: 0 });
  },

  // Leiter: am Boden Sprungtaste in der Leiter. Liane: in der Luft hineinspringen. Sprungtaste zählt dann nicht als Sprung.
  tryClimb(jump = Input.jump) {
    const p = this.player;
    if (p.climbing) return;
    const box = p.hitbox();
    if (p.onGround && jump && !this.jumpLock) {
      const ladder = this.ladders.find((l) => !l.used && rectsOverlap(box, l.grab()));
      if (ladder) { p.startClimb(ladder); this.jumpLock = true; }
    } else if (!p.onGround && p.feet > CFG.CANOPY_Y + 20) {
      const vine = this.vines.find((v) => !v.used && rectsOverlap(box, v.grab()));
      if (vine) p.startClimb(vine);
      else if (this.jumpEdge) { // Sprungtaste in der Luft neu gedrückt: Leiter noch im Flug greifen
        const ladder = this.ladders.find((l) => !l.used && rectsOverlap(box, l.grab()));
        if (ladder) p.startClimb(ladder);
      }
    }
  },

  // y ist nur für Fledermäuse (Flughöhe). Ohne Angabe: etwa jede zweite fliegt auf Kopfhöhe (trifft Stehende,
  // Ducken hilft), die anderen hoch (harmlos, aber abschießbar).
  spawn(type, x, y) {
    let bat = null;
    if (type === "bat") bat = y !== undefined ? new Bat(x, y) : this.rnd() < 0.5 ? new Bat(x, CFG.GROUND_Y - 76) : new Bat(x, (112 + this.rnd() * 45) * K);
    const e = bat ?? (type === "spider" ? new Spider(x, CFG.GROUND_Y) : type === "soldier" ? new EnemySoldier(x) : new Snake(x));
    this.enemies.push(e);
    return e;
  },

  // Abschuss zählen; fünf in zehn Sekunden sind eine Serie (Spruch).
  registerKill() {
    this.kills++;
    Sound.play("hit");
    this.killTimes.push(this.time);
    this.killTimes = this.killTimes.filter((t) => this.time - t <= 10);
    if (this.killTimes.length >= 5 && this.say("Hooah!")) this.killTimes = [];
  },

  // Zufälliger Endlos-Modus: Gegner, Baumkronen-Abschnitte und Extras in wachsender Schwierigkeit.
  spawnRandom(d, dt) {
    this.spawnCd -= dt;
    if (this.spawnCd <= 0) {
      this.spawn(pickEnemyType(this.distance), CFG.W + 20);
      this.spawnCd = d.spawnInterval * (0.7 + this.rnd() * 0.6);
    }
    this.segCd -= dt;
    if (this.segCd <= 0 && this.distance > 400 && !this.platforms.some((p) => p.x + p.w > CFG.W - 120)) {
      this.spawnSegment(CFG.W + 20);
      this.segCd = 9 + this.rnd() * 5;
    }
    this.pickupCd -= dt;
    if (this.pickupCd <= 0) {
      this.spawnPickup(CFG.W + 20, CFG.GROUND_Y - 40);
      this.pickupCd = 8 + this.rnd() * 4; // oft genug, damit man sich heilen und schützen kann
    }
  },

  // Level: die Strecke läuft nur, solange kein Boss lebt; dann kommen die Ereignisse in fester Reihenfolge.
  runEvents(step) {
    if (!this.boss) this.levelPos += step;
    while (!this.boss && this.eventIdx < this.events.length && this.events[this.eventIdx].at <= this.levelPos) this.fireEvent(this.events[this.eventIdx++]);
  },

  fireEvent(e) {
    const x = CFG.W + 20;
    if (e.type === "segment") this.spawnSegment(x, { access: e.access });
    else if (e.type === "pickup") this.spawnPickup(x, CFG.GROUND_Y - 40);
    else if (e.type === "boss") this.spawnBoss(e.kind, e.round, e.final);
    else if (e.type === "bat") this.spawn("bat", x, e.high ? Math.round(145 * K) : CFG.GROUND_Y - 76);
    else this.spawn(e.type, x);
  },

  // Boss der Stärke level; final = End-Boss (sein Tod beendet das Level). Der General bringt zwei Leibwächter mit.
  spawnBoss(kind, level, final = false) {
    this.boss = new Boss(kind, level);
    this.boss.final = final;
    this.enemies.push(this.boss);
    if (kind === "general") this.enemies.push(new EnemySoldier(CFG.W + 30), new EnemySoldier(CFG.W + 90));
    Sound.play("alarm");
    this.say("Enemy boss ahead!");
  },

  bossDefeated() {
    const b = this.boss;
    this.registerKill();
    this.projectiles = this.projectiles.filter((p) => p.kind === "grenade");
    for (let i = 0; i < 3; i++) this.effects.push({ x: b.x + b.w * (0.2 + 0.3 * i), y: b.y + b.h * (0.3 + 0.2 * (i % 2)), t: -0.12 * i });
    Sound.play("win");
    this.say("Mission accomplished!");
    this.boss = null;
    if (b.final) this.levelClear();
  },

  // End-Boss besiegt: Zeit stoppt, Bestzeit speichern.
  levelClear() {
    this.state = "levelclear";
    this.overAt = this.time;
    const prev = this.levelBest;
    this.levelBest = saveBest(this.store, this.levelIndex, this.levelTime);
    this.newRecord = prev === null || this.levelTime < prev;
  },

  gameOver() {
    this.state = "gameover";
    this.overAt = this.time;
    if (this.level) return; // Level: nur nochmal versuchen, keine Punkte-Highscore
    this.newRecord = this.score > this.highscore;
    const before = SKINS.filter((s, i) => skinUnlocked(i, this.highscore)).length;
    this.highscore = saveHighscore(this.store, this.score);
    const after = SKINS.filter((s, i) => skinUnlocked(i, this.highscore)).length;
    this.newSkin = after > before ? SKINS[after - 1].name : null; // neu freigeschalteter Soldat
  },

  // Schuss von der Gewehrmündung zur Maus, höchstens einer pro CFG.FIRE_COOLDOWN.
  fire() {
    if (this.fireCd > 0) return;
    const gun = this.player.gunPos();
    this.bullets.push(new Bullet(gun.x - 2, gun.y - 2, aimVector(gun, Input.aim)));
    this.fireCd = CFG.FIRE_COOLDOWN;
    Sound.play("shoot");
  },

  draw() {
    TouchUI.show(this.state);
    textQueue = [];
    this.drawScene();
    flushText();
  },

  drawScene() {
    if (this.state === "menu" && Menu.screen === "home") { // Hauptseite: Hintergrund steht still
      drawWorld(ctx, 900);
      drawFront(ctx, 900);
      Menu.draw();
      return;
    }
    drawWorld(ctx, this.state === "menu" ? this.time * 40 : this.distance);
    this.vines.forEach((o) => o.draw(ctx));
    this.platforms.forEach((p) => p.draw(ctx));
    this.ladders.forEach((o) => o.draw(ctx));
    this.pickups.forEach((k) => k.draw(ctx));
    this.enemies.forEach((e) => e.draw(ctx));
    this.player.draw(ctx);
    this.projectiles.forEach((p) => p.draw(ctx));
    for (const f of this.effects) { // Explosion: wachsender Feuerball, blendet aus (t < 0: startet verzögert)
      if (f.t < 0) continue;
      const r = Math.round(90 * Math.min(1, f.t / 0.15)), a = 1 - f.t / 0.3;
      ctx.globalAlpha = a;
      disc(ctx, Math.round(f.x), Math.round(f.y), r, "#e0702a");
      disc(ctx, Math.round(f.x), Math.round(f.y), Math.round(r * 0.6), "#ffd23f");
      disc(ctx, Math.round(f.x), Math.round(f.y), Math.round(r * 0.3), "#fff6d0");
      ctx.globalAlpha = 1;
    }
    this.bullets.forEach((b) => b.draw(ctx));
    drawFront(ctx, this.state === "menu" ? this.time * 40 : this.distance);
    if (this.state === "menu") Menu.draw();
    else this.drawHud();
    if (this.state === "paused") drawText("PAUSE", CFG.W / 2, 147, 32, "#ffffff", "center");
    if (this.state === "gameover") this.drawGameOver();
    if (this.state === "levelclear") this.drawLevelClear();
  },

  // Aussehen wie in der ersten Fassung, nur mit K auf das größere Bild umgerechnet.
  drawHud() {
    // Am Handy: Abstand zu den runden Ecken, Punkte rutschen unter den Pause-Knopf.
    const pad = TouchUI.on ? 24 : 0, right = CFG.W - 10 - pad, top = TouchUI.on ? 28 : 0;
    for (let i = 0; i < CFG.HEARTS; i++) {
      ctx.globalAlpha = i < this.hearts ? 1 : 0.3; // verlorene Herzen blass
      drawSprite(ctx, SPRITES.heart, 10 + pad + i * 24, 10, false, 2);
    }
    ctx.globalAlpha = 1;
    // Ladeanzeige: füllt sich bis zum nächsten möglichen Schuss, bei bereit hell.
    const ready = this.fireCd <= 0;
    ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(10 + pad, 34, 66, 6);
    ctx.fillStyle = ready ? "#e6e9ec" : "#7d848b"; ctx.fillRect(11 + pad, 35, Math.round(64 * (1 - this.fireCd / CFG.FIRE_COOLDOWN)), 4);
    if (this.grenades > 0) drawText("GRANATEN " + this.grenades + (TouchUI.on ? "" : "  [G]"), 10 + pad, 46, 12, "#cfe0a0", "left");
    if (this.boss) { // Lebensleiste des Bosses
      const b = this.boss, bw = 200, bx = (CFG.W - bw) / 2;
      ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(bx - 1, 9, bw + 2, 10);
      ctx.fillStyle = "#c0392b"; ctx.fillRect(bx, 10, Math.round(bw * Math.max(0, b.hp) / b.maxHp), 8);
      drawText(b.name, CFG.W / 2, 21, 11, "#ffffff", "center");
    }
    if (Sound.muted) drawText("TON AUS [M]", 10, CFG.H - 18, 11, "#9aa0a5", "left");
    if (this.bubble && this.state === "playing") { // Sprechblase über dem Spieler
      ctx.font = 'bold 12px "Courier New", monospace';
      const tw = Math.ceil(ctx.measureText(this.bubble.text).width) + 12, bx = Math.max(4, Math.min(CFG.W - tw - 4, Math.round(this.player.x))), by = Math.round(this.player.feet - this.player.h - 30);
      ctx.fillStyle = "#ffffff"; ctx.fillRect(bx, by, tw, 20); ctx.fillRect(bx + 10, by + 20, 6, 5);
      ctx.fillStyle = "#14141e"; ctx.fillRect(bx, by, tw, 1); ctx.fillRect(bx, by + 19, tw, 1); ctx.fillRect(bx, by, 1, 20); ctx.fillRect(bx + tw - 1, by, 1, 20);
      drawText(this.bubble.text, bx + 6, by + 4, 12, "#14141e", "left");
    }
    if (this.level) {
      drawText("LEVEL " + (this.levelIndex + 1) + "  " + formatTime(this.levelTime), right, 8 + top, 16, "#ffffff", "right");
      if (this.levelBest !== null) drawText("BESTZEIT " + formatTime(this.levelBest), right, 27 + top, 12, "#ffd23f", "right");
    } else {
      drawText("PUNKTE " + this.score, right, 8 + top, 16, "#ffffff", "right");
      drawText("REKORD " + this.highscore, right, 27 + top, 12, "#ffd23f", "right");
    }
  },

  drawGameOver() {
    ctx.fillStyle = "rgba(10,10,20,0.55)";
    ctx.fillRect(0, 0, CFG.W, CFG.H);
    if (this.level) {
      drawText("LEVEL GESCHEITERT", CFG.W / 2, 82, 36, "#ff4a4a", "center");
      drawText("Du beginnst von vorn, die Uhr startet neu.", CFG.W / 2, 139, 14, "#ffffff", "center");
    } else {
      drawText("GAME OVER", CFG.W / 2, 82, 40, "#ff4a4a", "center");
      drawText("Punkte: " + this.score, CFG.W / 2, 139, 18, "#ffffff", "center");
      drawText(this.newRecord ? "Neuer Highscore!" : "Highscore: " + this.highscore, CFG.W / 2, 168, 16, "#ffd23f", "center");
      if (this.newSkin) drawText("Neuer Soldat freigeschaltet: " + this.newSkin, CFG.W / 2, 190, 14, "#8fe08f", "center");
    }
    if (Math.floor(this.time * 2) % 2 === 0) drawText(TouchUI.on ? "Tippen: nochmal" : "Leertaste: nochmal   Esc: Menü", CFG.W / 2, 220, 16, "#ffffff", "center");
  },

  drawLevelClear() {
    ctx.fillStyle = "rgba(10,10,20,0.55)";
    ctx.fillRect(0, 0, CFG.W, CFG.H);
    drawText("LEVEL GESCHAFFT!", CFG.W / 2, 82, 36, "#8fe08f", "center");
    drawText("Zeit: " + formatTime(this.levelTime), CFG.W / 2, 139, 20, "#ffffff", "center");
    drawText(this.newRecord ? "Neue Bestzeit!" : "Bestzeit: " + formatTime(this.levelBest), CFG.W / 2, 170, 16, "#ffd23f", "center");
    if (Math.floor(this.time * 2) % 2 === 0) drawText(TouchUI.on ? "Tippen: Menü" : "Leertaste: Menü", CFG.W / 2, 213, 16, "#ffffff", "center");
  },
};
window.game = game;
game.highscore = loadHighscore(game.store);
Skin.index = loadSkin(game.store, game.highscore);
Sound.init(game.store);

// Game Over / Level geschafft: nach kurzer Sperre (wildes Springen soll nicht sofort neu starten) neu starten oder ins Menü.
const isOver = () => (game.state === "gameover" || game.state === "levelclear") && game.time - game.overAt > 0.8;
function confirmOver() {
  if (!isOver()) return;
  if (game.state === "gameover") game.start(game.mode, game.levelIndex); else game.toMenu("levels");
}
// Aus Pause oder Game Over zurück in das Menü des laufenden Modus.
function leaveToMenu() {
  if (game.state === "paused" || isOver()) game.toMenu(game.mode === "level" ? "levels" : "endless");
}
function togglePause() {
  if (game.state === "playing") game.state = "paused";
  else if (game.state === "paused") game.state = "playing";
}

addEventListener("keydown", (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (game.state === "menu") Menu.key(k);
  else if (k === " ") confirmOver();
  if (k === "escape") leaveToMenu();
  if (k === "g") game.throwGrenade();
  if (k === "m") Sound.toggleMute();
  if (k === "p") togglePause();
});
addEventListener("blur", () => { if (game.state === "playing") game.state = "paused"; });

let last = performance.now();
function frame(now) {
  game.step((now - last) / 1000);
  last = now;
  game.draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
