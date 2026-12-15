// Bosse. Ein Boss läuft von rechts ins Bild, bleibt dann an seinem Platz (die Welt scrollt weiter) und greift nach Muster an.
// Er steht in game.enemies mit isBoss = true, darum gelten Schüsse, Berührung und Granaten wie bei anderen Gegnern,
// nur dass er hit() mit Lebenspunkten statt sofort zu sterben benutzt.
const BOSS_DEF = {
  // w, h = Größe der Bilder in assets/boss_*.png (ohne Bilder wird der gemalte Platzhalter so groß gezeichnet)
  gorilla: { w: 75, h: 84, name: "GORILLA", cd: 2.4 },
  croc: { w: 83, h: 40, name: "KROKODIL", cd: 3.4 },
  golem: { w: 74, h: 84, name: "STEIN-GOLEM", cd: 2.6 },
  tank: { w: 93, h: 56, name: "PANZER", cd: 2.8 },
  heli: { w: 102, h: 60, name: "KAMPFHUBSCHRAUBER", cd: 2.2 },
  general: { w: 75, h: 64, name: "GENERAL", cd: 3.2 },
};
const CROC_WIND = 0.5, CROC_RUN = 1.8; // Anlauf-Zittern, Lauf hin und zurück (Sekunden)

class Boss {
  // level: Stärke (mehr Leben, schnellere Angriffe), siehe bossHp.
  constructor(kind, level) {
    const d = BOSS_DEF[kind];
    this.type = kind;
    this.isBoss = true;
    this.final = false; // End-Boss eines Levels: sein Tod beendet das Level
    this.name = d.name;
    this.w = d.w;
    this.h = d.h;
    this.maxHp = this.hp = bossHp(kind, level);
    this.x = CFG.W + 40;
    this.homeX = CFG.W - this.w - (kind === "heli" ? 150 : 60);
    this.y = kind === "heli" ? 60 : CFG.GROUND_Y - this.h;
    this.rate = Math.max(0.6, 1 - 0.05 * level); // stärkere Bosse greifen schneller an
    this.cd = 1.2; // Zeit bis zum nächsten Angriff, nach jedem Angriff zufällig neu (unregelmäßig)
    this.t = 0;
    this.arrived = false;
    this.flash = 0;
    this.fireT = 0; // Panzer: Mündungsfeuer nach dem Schuss
    this.dashT = 0; // Krokodil: verbleibende Zeit des Angriffs
    this.burst = 0; // übrige Schüsse einer Salve
    this.burstT = 0;
    this.dead = false;
  }

  // Schaden von Schuss (1) oder Granate (8).
  hit(dmg) {
    this.hp -= dmg;
    this.flash = 0.1;
    Sound.play("bossHit");
    if (this.hp <= 0) this.dead = true;
  }

  update(dt, speed, game) {
    this.t += dt;
    this.flash = Math.max(0, this.flash - dt);
    this.fireT = Math.max(0, this.fireT - dt);
    if (!this.arrived) {
      this.x -= (speed + 140) * K * dt;
      if (this.x <= this.homeX) { this.x = this.homeX; this.arrived = true; }
      return;
    }
    if (this.type === "heli") this.y = 50 + 20 * Math.sin(this.t * 1.4);
    if (this.dashT > 0) {
      this.dashT = Math.max(0, this.dashT - dt);
      const e = CROC_WIND + CROC_RUN - this.dashT;
      const reach = this.homeX - game.player.x - 10; // bis kurz vor den Spieler
      this.x = this.homeX - (e < CROC_WIND ? 0 : reach * Math.sin(Math.PI * Math.min(1, (e - CROC_WIND) / CROC_RUN)));
    }
    this.cd -= dt;
    if (this.cd <= 0) { this.attack(game); this.cd = BOSS_DEF[this.type].cd * this.rate * (0.55 + game.rnd() * 1.0); }
    if (this.burst > 0) {
      this.burstT -= dt;
      if (this.burstT <= 0) { this.shootAt(game); this.burst--; this.burstT = 0.1 + game.rnd() * 0.28; }
    }
  }

  attack(game) {
    const t = this.type, g = game.projectiles;
    if (t === "gorilla") this.throwBarrel(game, game.rnd() < 0.5);
    else if (t === "tank") { this.fireT = 0.15; g.push(new Projectile(this.x - 6, CFG.GROUND_Y - 30, -240 * K, 0, 0, "shell", 12)); }
    else if (t === "golem") g.push(lobbedShot({ x: this.x, y: this.y + this.h * 0.2 }, game.player, 1.0, 900, "rock", 12));
    else if (t === "croc") this.dashT = CROC_WIND + CROC_RUN;
    else { this.burst = t === "general" ? 2 + Math.floor(game.rnd() * 2) : 1 + Math.floor(game.rnd() * 3); this.burstT = 0; } // heli, general: Salve mit zufälliger Länge
  }

  // Fass aus den Händen. Flach: fällt vor dem Spieler auf, hüpft und rollt (springen). Hoch (high): fliegt im Bogen und kommt
  // genau auf Kopfhöhe des Spielers an (nur ducken hilft). Danach fällt es weiter, hüpft und rollt aus dem Bild.
  throwBarrel(game, high) {
    const x = this.x + 4, y = this.y + this.h * 0.3;
    if (this.rollOnly) { // Menü: Fass rollt einfach am Boden los
      const b = new Projectile(x, CFG.GROUND_Y - 16, -200 * K, 0, 0, "barrel", 16);
      b.bounced = true;
      game.projectiles.push(b);
      return;
    }
    if (!high) { game.projectiles.push(new Projectile(x, y, -(125 + game.rnd() * 70) * K, -110, 900, "barrel", 16)); return; }
    const p = game.player, T = 1.5, g = 100, dt = 1 / 60;
    const tx = p.x + p.w / 2 - 8, ty = p.feet - 64; // Oberkante 64 px über den Füßen: Box 16 hoch, Mitte auf Kopfhöhe
    game.projectiles.push(new Projectile(x, y, (tx - x) / T, (ty - y - 0.5 * g * T * T - 0.5 * g * dt * T) / T, g, "barrel", 16));
  }

  shootAt(game) {
    const from = { x: this.x + 4, y: this.y + this.h * (this.type === "heli" ? 0.7 : 0.35) };
    game.projectiles.push(aimedBullet(from, game.player, (this.type === "heli" ? 220 : 240) * K, (game.rnd() - 0.5) * 0.35));
  }

  // Der General hält die Pistole weit nach links: nur der Körper (rechte Hälfte) zählt.
  hitbox() {
    if (this.type === "general") return { x: this.x + this.w * 0.4, y: this.y + this.h * 0.05, w: this.w * 0.5, h: this.h * 0.93 };
    return { x: this.x + this.w * 0.08, y: this.y + this.h * 0.08, w: this.w * 0.84, h: this.h * 0.88 };
  }

  // Bild aus assets/ (zwei Bilder: Ruhe und Angriff). Gibt false zurück, wenn es keine gibt.
  drawImage(ctx, x, y, windup) {
    const frames = SPRITES.boss[this.type];
    if (!frames || !frames[0] || !frames[1]) return false;
    const t = this.type;
    const f = t === "gorilla" ? (windup ? 0 : 1)
      : t === "tank" ? (this.fireT > 0 ? 1 : 0)
      : t === "heli" ? Math.floor(this.t * 12) % 2
      : t === "general" ? (windup || this.burst > 0 ? 1 : 0)
      : (windup ? 1 : 0); // Krokodil: Maul auf, Golem: Fels hoch
    drawSprite(ctx, frames[f], x, y, false);
    return true;
  }

  draw(ctx) {
    const w = this.w, h = this.h;
    let x = this.x, y = this.y;
    if (this.type === "croc" && this.dashT > 0 && CROC_WIND + CROC_RUN - this.dashT < CROC_WIND) x += Math.round(Math.sin(this.t * 60) * 2); // Zittern vor dem Lauf
    // R: Rechteck in Bruchteilen von Breite und Höhe, damit kleine und große Varianten gleich aussehen.
    const R = (fx, fy, fw, fh, c) => px(ctx, Math.round(x + fx * w), Math.round(y + fy * h), Math.max(1, Math.round(fw * w)), Math.max(1, Math.round(fh * h)), c);
    ctx.globalAlpha = this.flash > 0 ? 0.55 : 1;
    const windup = this.cd < 0.45 || this.dashT > 0;
    if (this.drawImage(ctx, x, y, windup)) { ctx.globalAlpha = 1; return; }
    switch (this.type) {
      case "gorilla":
        R(0.18, 0.28, 0.66, 0.5, "#2d2d33"); R(0.34, 0.34, 0.32, 0.22, "#4a4a54");
        R(0.04, 0.04, 0.42, 0.3, "#3a3a42"); R(0.07, 0.12, 0.24, 0.16, "#8a6a50"); R(0.1, 0.14, 0.07, 0.06, "#ffffff"); R(0.2, 0.14, 0.07, 0.06, "#ffffff"); R(0.12, 0.16, 0.03, 0.04, "#14141e"); R(0.22, 0.16, 0.03, 0.04, "#14141e");
        R(0.1, 0.24, 0.2, 0.05, "#14141e");
        if (windup) R(0, 0.02, 0.16, 0.42, "#26262c"); else R(0, 0.3, 0.17, 0.52, "#26262c");
        R(0.82, 0.3, 0.17, 0.52, "#26262c"); R(0.2, 0.76, 0.24, 0.24, "#26262c"); R(0.54, 0.76, 0.24, 0.24, "#26262c");
        break;
      case "croc": {
        const open = windup ? 0.12 : 0;
        R(0.12, 0.32, 0.72, 0.42, "#3a7a38"); R(0.0, 0.4 - open, 0.36, 0.22, "#4a8a44"); R(0.0, 0.66 + open, 0.34, 0.14, "#3a7a38");
        R(0.02, 0.6 - open * 0.5, 0.3, 0.07, "#ffffff"); R(0.34, 0.2, 0.09, 0.18, "#ffd23f"); R(0.37, 0.24, 0.03, 0.1, "#14141e");
        R(0.84, 0.4, 0.16, 0.24, "#2f6a2f");
        for (let i = 0; i < 5; i++) R(0.2 + i * 0.12, 0.2, 0.06, 0.14, "#2f6a2f");
        R(0.22, 0.74, 0.1, 0.26, "#2f6a2f"); R(0.6, 0.74, 0.1, 0.26, "#2f6a2f");
        break;
      }
      case "golem":
        R(0.2, 0.26, 0.6, 0.48, "#7d8185"); R(0.28, 0.02, 0.44, 0.26, "#8f959a");
        R(0.34, 0.1, 0.1, 0.06, "#ff5a2a"); R(0.56, 0.1, 0.1, 0.06, "#ff5a2a");
        R(0.42, 0.4, 0.16, 0.14, windup ? "#ffd23f" : "#ff7a2a"); R(0.3, 0.3, 0.04, 0.2, "#5d6165"); R(0.66, 0.5, 0.04, 0.2, "#5d6165");
        R(0.0, 0.28, 0.22, windup ? 0.26 : 0.5, "#6a6e72"); R(0.78, 0.28, 0.22, 0.5, "#6a6e72");
        R(0.25, 0.72, 0.22, 0.28, "#6a6e72"); R(0.53, 0.72, 0.22, 0.28, "#6a6e72");
        break;
      case "tank": {
        const recoil = windup ? 0.04 : 0;
        R(0, 0.64, 1, 0.36, "#2c3138");
        for (let i = 0; i < 5; i++) R(0.06 + i * 0.19, 0.72, 0.14, 0.22, "#4a525c");
        R(0.05, 0.34, 0.9, 0.34, "#5a6b3a"); R(0.3, 0.08, 0.4, 0.28, "#66794a");
        R(-0.28 + recoil, 0.17, 0.5, 0.1, "#3d4a28"); R(0.6, 0.44, 0.1, 0.1, "#e8e8e8");
        break;
      }
      case "heli": {
        const k = Math.floor(this.t * 30) % 2;
        R(k ? 0 : 0.1, 0.06, k ? 1 : 0.8, 0.07, "#9aa0a5"); R(0.46, 0.12, 0.08, 0.2, "#4a525c");
        R(0.2, 0.3, 0.6, 0.46, "#3b4252"); R(0.04, 0.36, 0.3, 0.32, "#7ac7e8"); R(0.3, 0.52, 0.5, 0.08, "#b3382c");
        R(0.78, 0.38, 0.22, 0.14, "#3b4252"); R(0.92, 0.14, 0.06, 0.34, "#4a525c"); R(0.2, 0.86, 0.5, 0.06, "#2c3138"); R(0.3, 0.76, 0.05, 0.12, "#2c3138"); R(0.6, 0.76, 0.05, 0.12, "#2c3138");
        break;
      }
      case "general":
        R(0.2, 0.3, 0.6, 0.5, "#5a1f1a"); R(0.12, 0.3, 0.16, 0.08, "#ffd23f"); R(0.62, 0.3, 0.16, 0.08, "#ffd23f"); R(0.55, 0.5, 0.1, 0.08, "#ffd23f");
        R(0.3, 0.06, 0.4, 0.26, "#d9a577"); R(0.24, 0.0, 0.52, 0.12, "#1a1a1a"); R(0.44, 0.0, 0.12, 0.07, "#ffd23f"); R(0.34, 0.16, 0.08, 0.05, "#14141e");
        R(0.25, 0.78, 0.2, 0.22, "#3a1512"); R(0.55, 0.78, 0.2, 0.22, "#3a1512");
        R(-0.25, 0.42, 0.55, 0.1, "#222228"); R(-0.25, 0.4, 0.12, 0.06, "#555a60");
        break;
    }
    ctx.globalAlpha = 1;
  }
}
