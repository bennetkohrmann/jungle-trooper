// Spielfiguren. Alle Koordinaten sind Bildpixel (640x360), y wächst nach unten.
// Treffer-Rechtecke (hitbox) sind bewusst kleiner als die Bilder, das fühlt sich fairer an.
class Player {
  constructor() {
    this.w = 36;
    this.reset();
  }

  reset() {
    this.x = 80;
    this.feet = CFG.GROUND_Y; // Unterkante, bleibt beim Ducken gleich
    this.vy = 0;
    this.onGround = true;
    this.ducking = false;
    this.climbing = null;
    this.shield = false;
    this.invuln = 0;
    this.anim = 0;
  }

  get h() { return this.ducking ? 44 : 56; }
  get y() { return this.feet - this.h; }

  // Oberkante der höchsten Fläche, die auf oder unter den Füßen liegt: Plattform unter dem Spieler, sonst der Boden.
  floorBelow(platforms) {
    let floor = CFG.GROUND_Y;
    for (const p of platforms) {
      if (p.y >= this.feet - 1 && p.y < floor && this.x + 30 > p.x && this.x + 10 < p.x + p.w) floor = p.y;
    }
    return floor;
  }

  // Hängt sich an eine Leiter oder Liane (anchor) und steigt zur Baumkrone. Der Anker bleibt starr an seinem Platz
  // (game.tick hält dabei die Welt an) und ist danach verbraucht.
  startClimb(anchor) {
    this.climbing = anchor;
    anchor.used = true;
    this.onGround = false;
    this.ducking = false;
    this.vy = 0;
  }

  update(dt, input, platforms = []) {
    if (this.climbing) {
      this.feet -= CFG.CLIMB_SPEED * dt;
      if (this.feet <= CFG.CANOPY_Y) {
        this.feet = CFG.CANOPY_Y;
        this.onGround = true;
        this.climbing = null;
      }
      this.invuln = Math.max(0, this.invuln - dt);
      this.anim += dt;
      return;
    }
    this.ducking = input.duck && this.onGround;
    if (input.jump && this.onGround) {
      this.vy = CFG.JUMP_V;
      this.onGround = false;
    }
    // Unter den Füßen weggescrollt (Plattformende): fallen lassen.
    if (this.onGround && this.floorBelow(platforms) > this.feet + 0.5) this.onGround = false;
    if (!this.onGround) {
      this.vy += CFG.GRAVITY * dt;
      const floor = this.vy >= 0 ? this.floorBelow(platforms) : CFG.GROUND_Y; // nach oben fliegt man durch Plattformen
      this.feet += this.vy * dt;
      if (this.feet >= floor) {
        this.feet = floor;
        this.vy = 0;
        this.onGround = true;
      }
    }
    this.invuln = Math.max(0, this.invuln - dt);
    this.anim += dt;
  }

  hitbox() {
    return { x: this.x + 10, y: this.y + 4, w: 20, h: this.h - 6 };
  }

  // Mündung des Gewehrs, von hier startet jeder Schuss.
  gunPos() {
    const s = this.sprite();
    return { x: this.x + s.w, y: this.feet - s.h + s.h * 0.53 };
  }

  sprite() {
    const s = SPRITES.soldier;
    const climb = s.climb.filter(Boolean); // Klettern-Bilder sind optional und laden einzeln
    if (this.climbing && climb.length) return climb[Math.floor(this.anim / 0.15) % climb.length];
    return !this.onGround ? s.jump : this.ducking ? s.duck : s.run[Math.floor(this.anim / 0.1) % s.run.length];
  }

  draw(ctx) {
    if (this.invuln > 0 && Math.floor(this.invuln / 0.08) % 2 === 0) return; // blinkt nach einem Treffer
    const sprite = this.sprite();
    const dx = this.climbing ? Math.round((this.w - sprite.w) / 2) : 0; // schmales Kletterbild mittig vor der Leiter
    drawSprite(ctx, sprite, this.x + dx, this.feet - sprite.h, false);
    if (this.shield) { // Schutzblase
      ctx.strokeStyle = "rgba(130,200,255,0.8)";
      ctx.fillStyle = "rgba(130,200,255,0.15)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(Math.round(this.x + this.w / 2), Math.round(this.feet - this.h / 2), 30, this.h / 2 + 6, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
  }
}

// Zweiter Laufweg: Ast in den Baumkronen, scrollt mit der Welt. y ist die Standfläche (Füße des Spielers).
// Das Bild wird einmal beim Erzeugen gemalt; 6 px über y ragen Blätter heraus, darunter hängt Laub.
const LEAF = ["#12301d", "#1f5a2b", "#3b8a3a", "#66b04a"];
class Platform {
  constructor(x, w) {
    this.x = x;
    this.y = CFG.CANOPY_Y;
    this.w = w;
    this.h = 26;
    this.dead = false;
    this.img = Platform.paint(w);
  }

  static paint(w) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = 40;
    const g = c.getContext("2d");
    const rand = rng(w * 7 + 1);
    px(g, 0, 6, w, 7, "#3a2616"); // Ast
    px(g, 0, 6, w, 2, "#6b4a2b");
    px(g, 0, 12, w, 1, "#24160c");
    for (let x = 4; x < w - 4; x += 12) clump(g, x + Math.round(rand() * 6), 14 + Math.round(rand() * 6), 6 + Math.round(rand() * 5), LEAF, rand);
    for (let x = 0; x < w; x += 7) px(g, x, 3 + Math.round(rand() * 2), 4, 3 + Math.round(rand() * 2), LEAF[1 + Math.round(rand() * 2)]); // Gras-Büschel oben
    return c;
  }

  update(dt, speed) {
    this.x -= speed * K * dt;
    if (this.x + this.w < -20) this.dead = true;
  }

  draw(ctx) {
    ctx.drawImage(this.img, Math.round(this.x), this.y - 6);
  }
}

// Aufstiege zur Baumkrone. Leiter: am Boden Sprungtaste drücken. Liane: hineinspringen. Beide haben zone() als Greif-Rechteck.
class Ladder {
  constructor(x) {
    this.x = x;
    this.y = CFG.CANOPY_Y;
    this.w = 14;
    this.h = CFG.GROUND_Y - CFG.CANOPY_Y;
    this.dead = false;
  }

  update(dt, speed) {
    this.x -= speed * K * dt;
    if (this.x < -30) this.dead = true;
  }

  zone() { return { x: this.x, y: this.y, w: this.w, h: this.h }; }

  draw(ctx) {
    const x = Math.round(this.x);
    for (let y = this.y + 4; y < this.y + this.h; y += 11) px(ctx, x, y, this.w, 3, "#4a3220");
    px(ctx, x, this.y, 3, this.h, "#7a5632");
    px(ctx, x + this.w - 3, this.y, 3, this.h, "#7a5632");
    px(ctx, x, this.y, 1, this.h, "#a87c4a");
    px(ctx, x + this.w - 3, this.y, 1, this.h, "#a87c4a");
  }
}

class Vine {
  constructor(x) {
    this.x = x;
    this.w = 10;
    this.bottom = CFG.GROUND_Y - 85; // so tief, dass man mit einem Sprung hineinkommt
    this.t = 0;
    this.dead = false;
  }

  update(dt, speed) {
    this.t += dt;
    this.x -= speed * K * dt;
    if (this.x < -30) this.dead = true;
  }

  zone() { return { x: this.x, y: 0, w: this.w, h: this.bottom }; }

  draw(ctx) {
    for (let y = 0; y < this.bottom; y += 2) {
      const sway = Math.round(Math.sin(this.t * 1.5 + y * 0.04) * 2 * (y / this.bottom));
      const x = Math.round(this.x + this.w / 2 - 1 + sway);
      px(ctx, x, y, 3, 2, "#2f6b34");
      px(ctx, x, y, 1, 2, "#58a24a");
      if (y % 22 === 0) px(ctx, x + (y % 44 ? 3 : -4), y, 4, 3, "#3f8a3a");
    }
    px(ctx, Math.round(this.x + this.w / 2 - 3), this.bottom, 7, 5, "#3f8a3a"); // Blattbüschel am Ende
  }
}

// Gegner haben x, y, w, h, dead, update(dt, speed), hitbox() und draw(). Beide laufen nach links.
class Bat {
  // Fliegt geradeaus in der Höhe y.
  constructor(x, y) {
    this.type = "bat";
    this.x = x;
    this.y = y;
    this.w = SPRITES.bat[0].w;
    this.h = SPRITES.bat[0].h;
    this.t = 0;
    this.dead = false;
  }

  update(dt, speed) {
    this.t += dt;
    this.x -= (speed + 25) * K * dt;
    if (this.x < -50) this.dead = true;
  }

  hitbox() { return { x: this.x + this.w * 0.15, y: this.y + this.h * 0.25, w: this.w * 0.7, h: this.h * 0.5 }; }

  draw(ctx) {
    drawSprite(ctx, SPRITES.bat[Math.floor(this.t * 8) % SPRITES.bat.length], this.x, this.y, false);
  }
}

class Snake {
  constructor(x) {
    this.type = "snake";
    this.w = SPRITES.snake[0].w;
    this.h = SPRITES.snake[0].h;
    this.x = x;
    this.y = CFG.GROUND_Y - this.h;
    this.t = 0;
    this.dead = false;
  }

  // Die Welt rollt mit speed nach links, die Schlange kriecht zusätzlich 25 px/s auf den Spieler zu.
  update(dt, speed) {
    this.t += dt;
    this.x -= (speed + 25) * K * dt;
    if (this.x < -50) this.dead = true;
  }

  hitbox() { return { x: this.x + this.w * 0.1, y: this.y + this.h * 0.3, w: this.w * 0.8, h: this.h * 0.7 }; }

  draw(ctx) {
    drawSprite(ctx, SPRITES.snake[Math.floor(this.t * 5) % SPRITES.snake.length], this.x, this.y, false);
  }
}

// Spinne am Faden. Tiefster Punkt ist Kopfhöhe (floorY - 46): trifft Stehende, Ducken hilft. floorY = Boden oder Baumkrone.
class Spider {
  constructor(x, floorY) {
    this.type = "spider";
    this.w = SPRITES.spider[0].w;
    this.h = SPRITES.spider[0].h;
    this.x = x;
    this.floorY = floorY;
    this.t = 0;
    this.dead = false;
    this.place();
  }

  place() {
    this.bottom = this.floorY - 46 - 50 * (0.5 + 0.5 * Math.sin(this.t * 2.2));
    this.y = this.bottom - this.h;
  }

  update(dt, speed) {
    this.t += dt;
    this.x -= speed * K * dt; // gleiches Tempo wie die Welt, bleibt also über "ihrer" Stelle
    this.place();
    if (this.x < -50) this.dead = true;
  }

  hitbox() { return { x: this.x + this.w * 0.15, y: this.y + this.h * 0.1, w: this.w * 0.7, h: this.h * 0.8 }; }

  draw(ctx) {
    px(ctx, Math.round(this.x + this.w / 2), 0, 1, Math.max(0, Math.round(this.y + 4)), "#cfd6dc"); // Faden
    drawSprite(ctx, SPRITES.spider[Math.floor(this.t * 6) % SPRITES.spider.length], this.x, this.y, false);
  }
}

// Wurfgeschoss von Gegnern: Kokosnuss (fliegt im Bogen, g > 0) oder Gewehrkugel (gerade, g = 0). Treffer-Box = Bildgröße.
// Mittelpunkt des Spielers: Ziel aller Gegnerschüsse.
function playerCenter(p) { return { x: p.x + p.w / 2, y: p.feet - p.h / 2 }; }

// Gerader Schuss von from auf den Spieler mit Tempo v.
function aimedBullet(from, player, v) {
  const dir = aimVector(from, playerCenter(player));
  return new Projectile(from.x - 3, from.y - 3, dir.x * v, dir.y * v, 0, "bullet");
}

// Wurf im Bogen (Schwerkraft g): kommt nach T Sekunden beim Spieler an. size nur für Boss-Geschosse.
function lobbedShot(from, player, T, g, kind, size) {
  const t = playerCenter(player);
  return new Projectile(from.x, from.y, (t.x - from.x) / T, (t.y - from.y - 0.5 * g * T * T) / T, g, kind, size);
}

class Projectile {
  // size nur für Boss-Geschosse (barrel, rock, shell): Kantenlänge der Box.
  constructor(x, y, vx, vy, g, kind, size) {
    this.kind = kind;
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.g = g;
    this.w = size ?? (kind === "coconut" ? SPRITES.coconut.w : 6);
    this.h = size ?? (kind === "coconut" ? SPRITES.coconut.h : 6);
    this.t = 0;
    this.dead = false;
  }

  update(dt) {
    this.t += dt;
    this.vy += this.g * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.y > CFG.GROUND_Y || this.x < -20 || this.x > CFG.W + 20 || this.y < -40) this.dead = true;
  }

  hitbox() { return { x: this.x, y: this.y, w: this.w, h: this.h }; }

  draw(ctx) {
    if (this.kind === "coconut") { drawSprite(ctx, SPRITES.coconut, this.x, this.y, false); return; }
    const x = Math.round(this.x), y = Math.round(this.y), s = this.w;
    if (this.kind === "barrel") { // rollendes Fass: Reifen kreisen mit
      px(ctx, x, y, s, s, "#6b4423"); px(ctx, x, y + 2, s, 2, "#2a1a0c"); px(ctx, x, y + s - 4, s, 2, "#2a1a0c");
      const k = Math.floor(this.t * 12) % 2; px(ctx, x + 3 + k * 4, y + 1, 2, s - 2, "#a07040");
      return;
    }
    if (this.kind === "rock") { px(ctx, x + 1, y, s - 2, s, "#7d8185"); px(ctx, x, y + 2, s, s - 4, "#9aa0a5"); px(ctx, x + 3, y + 3, 3, 3, "#c4c9cc"); return; }
    if (this.kind === "shell") { px(ctx, x, y + 1, s, s - 2, "#2c3138"); px(ctx, x - 3, y + 3, 4, s - 6, "#e0702a"); px(ctx, x + s - 3, y + 2, 3, s - 4, "#cfd4d8"); return; }
    ctx.save(); // Gegner-Kugel: orange Leuchtspur, in Flugrichtung gedreht
    ctx.translate(Math.round(this.x + this.w / 2), Math.round(this.y + this.h / 2));
    ctx.rotate(Math.atan2(this.vy, this.vx));
    ctx.fillStyle = "#7a2a14"; ctx.fillRect(-9, -1, 6, 2);
    ctx.fillStyle = "#e0702a"; ctx.fillRect(-3, -1, 5, 2);
    ctx.fillStyle = "#ffd9a0"; ctx.fillRect(2, -1, 3, 2);
    ctx.restore();
  }
}

// Geworfene Granate des Spielers: fliegt im Bogen, game.tick lässt sie am Boden oder an einem Gegner explodieren.
class Grenade extends Projectile {
  constructor(x, y, vx, vy) {
    super(x, y, vx, vy, 900, "grenade");
    this.w = this.h = 8;
  }

  update(dt) {
    this.vy += this.g * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.x < -20 || this.x > CFG.W + 20 || this.y < -80) this.dead = true; // Boden macht game.tick
  }

  draw(ctx) {
    drawSprite(ctx, SPRITES.grenade, this.x - 5, this.y - 5, false); // 18x18 Bild um die 8x8-Box
  }
}

// Extra zum Einsammeln: kind "heart" | "shield" | "grenade". Scrollt mit der Welt und wippt.
class Pickup {
  constructor(kind, x, y) {
    this.kind = kind;
    this.x = x;
    this.baseY = this.y = y;
    this.w = this.h = 18;
    this.t = 0;
    this.dead = false;
  }

  update(dt, speed) {
    this.t += dt;
    this.x -= speed * K * dt;
    this.y = this.baseY + Math.sin(this.t * 4) * 3;
    if (this.x < -30) this.dead = true;
  }

  hitbox() { return { x: this.x, y: this.y, w: this.w, h: this.h }; }

  draw(ctx) {
    ctx.fillStyle = "rgba(255,255,255,0.16)"; // sanfter Schein, damit das Extra auffällt
    ctx.beginPath(); ctx.arc(Math.round(this.x + 9), Math.round(this.y + 9), 14, 0, Math.PI * 2); ctx.fill();
    if (this.kind === "heart") drawSprite(ctx, SPRITES.heart, this.x, this.y + 1, false, 2);
    else drawSprite(ctx, SPRITES[this.kind], this.x, this.y, false);
  }
}

// Affe auf einer Plattform: wirft Kokosnüsse im Bogen auf den Spieler.
class Monkey {
  constructor(platform, offsetX) {
    this.type = "monkey";
    this.platform = platform;
    this.offsetX = offsetX;
    this.w = SPRITES.monkey[0].w;
    this.h = SPRITES.monkey[0].h;
    this.x = platform.x + offsetX;
    this.y = CFG.CANOPY_Y - this.h + Math.round(this.h * 0.14); // sitzt mit seinem Ast ein Stück im Blattwerk
    this.cd = 0.7; // zählt nur herunter, solange er im Bild ist; bei Höchsttempo ist er nur ~1 s im Wurfbereich
    this.t = 0;
    this.dead = false;
  }

  update(dt, speed, game) {
    this.t += dt;
    if (this.platform.dead) { this.dead = true; return; }
    this.x = this.platform.x + this.offsetX;
    this.y = CFG.CANOPY_Y - this.h + Math.round(this.h * 0.14);
    if (this.x < CFG.W - 30 && this.x > game.player.x + 60) {
      this.cd -= dt;
      if (this.cd <= 0) { this.throwAt(game.player, game); this.cd = 2.4; }
    }
  }

  // Flugzeit 0.9 s zum Spieler-Mittelpunkt, g = 900: nur zu Fuß/Sprung ausweichbar oder abschießbar.
  throwAt(player, game) {
    game.projectiles.push(lobbedShot({ x: this.x, y: this.y + this.h * 0.3 }, player, 0.9, 900, "coconut"));
  }

  // Nur der Affe selbst (Mitte des Bildes), nicht Ast, Schwanz und erhobener Arm.
  hitbox() { return { x: this.x + this.w * 0.27, y: this.y + this.h * 0.15, w: this.w * 0.47, h: this.h * 0.65 }; }

  draw(ctx) {
    const raised = this.cd < 0.4 ? 1 : 0; // Arm geht kurz vor dem Wurf hoch
    drawSprite(ctx, SPRITES.monkey[raised], this.x, this.y, false);
  }
}

// Gegnerischer Soldat am Boden: läuft auf den Spieler zu, schießt auf ihn (alle 2.4 s), braucht zwei Treffer.
class EnemySoldier {
  constructor(x) {
    this.type = "soldier";
    this.w = SPRITES.enemy[0].w;
    this.h = SPRITES.enemy[0].h;
    this.x = x;
    this.y = CFG.GROUND_Y - this.h;
    this.hp = 2;
    this.shootCd = 1; // zählt nur herunter, solange er im Schussbereich ist
    this.t = 0;
    this.dead = false;
  }

  update(dt, speed, game) {
    this.t += dt;
    this.x -= (speed + 10) * K * dt;
    if (this.x < -60) this.dead = true;
    if (this.x < CFG.W - 40 && this.x > game.player.x + 80) {
      this.shootCd -= dt;
      if (this.shootCd <= 0) { this.shoot(game); this.shootCd = 3; }
    }
  }

  shoot(game) {
    game.projectiles.push(aimedBullet({ x: this.x, y: this.y + this.h * 0.35 }, game.player, 240 * K));
  }

  hitbox() { return { x: this.x + this.w * 0.2, y: this.y + this.h * 0.05, w: this.w * 0.6, h: this.h * 0.9 }; }

  draw(ctx) {
    drawSprite(ctx, SPRITES.enemy[Math.floor(this.t * 8) % SPRITES.enemy.length], this.x, this.y, false);
  }
}

// dir ist ein Einheitsvektor (siehe aimVector).
class Bullet {
  constructor(x, y, dir) {
    this.x = x;
    this.y = y;
    this.vx = dir.x * CFG.BULLET_SPEED;
    this.vy = dir.y * CFG.BULLET_SPEED;
    this.w = 6;
    this.h = 6;
    this.dead = false;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    // Aus dem Bild oder in den Boden geflogen.
    if (this.x < -10 || this.x > CFG.W + 10 || this.y < -10 || this.y > CFG.GROUND_Y) this.dead = true;
  }

  draw(ctx) {
    // Graues Geschoss mit Leuchtspur, in Flugrichtung gedreht (Treffer-Box bleibt 6x6).
    ctx.save();
    ctx.translate(Math.round(this.x + this.w / 2), Math.round(this.y + this.h / 2));
    ctx.rotate(Math.atan2(this.vy, this.vx));
    ctx.fillStyle = "#4a4f55"; ctx.fillRect(-10, -1, 6, 2); // Spur
    ctx.fillStyle = "#9aa0a6"; ctx.fillRect(-4, -1, 6, 2); // Hülse
    ctx.fillStyle = "#e6e9ec"; ctx.fillRect(2, -1, 3, 2); // Spitze
    ctx.restore();
  }
}
