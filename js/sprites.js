// Figuren. Standard: im Code gemalt (Pix). Liegen in assets/ fertige PNGs (siehe assets/manifest.js und
// docs/gemini-prompts.md), ersetzen diese die gemalten Figuren automatisch.
const OUTLINE = "#14141e";

// Kleine Pixel-Zeichenfläche. toSprite() setzt einen 1-Pixel-Rand ums Bild, damit Figuren auf jedem Hintergrund lesbar sind.
class Pix {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.d = new Array(w * h).fill(null);
  }
  set(x, y, c) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c;
  }
  rect(x, y, w, h, c) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
  }
  ellipse(cx, cy, rx, ry, c, maxY = Infinity) {
    for (let y = -ry; y <= ry; y++) {
      if (cy + y > maxY) continue;
      const half = Math.round(rx * Math.sqrt(1 - (y * y) / (ry * ry + 0.5)));
      for (let x = -half; x <= half; x++) this.set(cx + x, cy + y, c);
    }
  }
  line(x0, y0, x1, y1, c, th = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.rect(Math.round(x0 + ((x1 - x0) * i) / n - (th - 1) / 2), Math.round(y0 + ((y1 - y0) * i) / n - (th - 1) / 2), th, th, c);
  }
  poly(pts, c) {
    const ys = pts.map((p) => p[1]);
    for (let y = Math.min(...ys); y <= Math.max(...ys); y++) {
      const xs = [];
      pts.forEach((p, i) => {
        const q = pts[(i + 1) % pts.length];
        if ((p[1] <= y && q[1] > y) || (q[1] <= y && p[1] > y)) xs.push(p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0]));
      });
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x <= Math.round(xs[i + 1]); x++) this.set(x, y, c);
    }
  }
  // cropTop schneidet oben Zeilen ab (für das Ducken).
  toSprite(cropTop = 0) {
    const h = this.h - cropTop;
    const canvas = document.createElement("canvas");
    canvas.width = this.w + 2;
    canvas.height = h + 2;
    const g = canvas.getContext("2d");
    const each = (fn) => {
      for (let y = 0; y < h; y++) for (let x = 0; x < this.w; x++) {
        const c = this.d[(y + cropTop) * this.w + x];
        if (c) fn(c, x + 1, y + 1);
      }
    };
    g.fillStyle = OUTLINE;
    each((c, x, y) => [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dy]) => g.fillRect(x + dx, y + dy, 1, 1)));
    each((c, x, y) => {
      g.fillStyle = c;
      g.fillRect(x, y, 1, 1);
    });
    return { w: this.w, h, canvas, pad: 1 };
  }
}

// Zeichnet ein Bild mit linker oberer Ecke (x, y) ohne Rand. flip spiegelt waagrecht, scale vergrößert ganzzahlig.
function drawSprite(ctx, sprite, x, y, flip, scale = 1) {
  const p = sprite.pad, cw = (sprite.w + 2 * p) * scale, ch = (sprite.h + 2 * p) * scale;
  x = Math.round(x) - p * scale;
  y = Math.round(y) - p * scale;
  if (!flip) {
    ctx.drawImage(sprite.canvas, x, y, cw, ch);
    return;
  }
  ctx.save();
  ctx.translate(x + cw, y);
  ctx.scale(-1, 1);
  ctx.drawImage(sprite.canvas, 0, 0, cw, ch);
  ctx.restore();
}

// Soldat, 30x46. dy verschiebt den Oberkörper nach unten (Ducken), Beine kommen aus pose.
function soldierPix(pose, dy = 0) {
  const p = new Pix(30, 46), rand = (() => { let s = 5; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const CAMO = ["#4f6b2f", "#354a20", "#6a8a3a"];
  const leg = (hip, knee, foot, c) => {
    p.line(hip[0], hip[1], knee[0], knee[1], c, 5);
    p.line(knee[0], knee[1], foot[0], foot[1], c, 4);
    p.rect(foot[0] - 3, foot[1] - 3, 8, 4, "#2a1b12");
    p.rect(foot[0] - 3, foot[1] - 3, 8, 1, "#44301f");
  };
  const upper = () => {
    p.line(8, 22 + dy, 13, 27 + dy, "#35441f", 4); // hinterer Arm
    p.rect(5, 20 + dy, 15, 16, CAMO[0]); // Oberkörper
    for (let i = 0; i < 26; i++) p.rect(5 + Math.floor(rand() * 13), 20 + dy + Math.floor(rand() * 14), 2 + Math.floor(rand() * 3), 2, CAMO[1 + (i % 2)]);
    p.rect(17, 20 + dy, 3, 16, "#3a5224"); // Schatten rechts
    p.rect(5, 33 + dy, 15, 3, "#3a281a");
    p.rect(11, 33 + dy, 3, 3, "#d2a13e");
    p.rect(14, 25 + dy, 4, 4, "#3f5424");
    p.line(6, 21 + dy, 18, 33 + dy, "#8a6a2e", 2); // Patronengurt
    for (let i = 0; i < 5; i++) p.set(7 + i * 3, 22 + dy + i * 2.4, "#e8c04a");
    p.rect(10, 18 + dy, 5, 4, "#a8704c"); // Hals
    p.ellipse(12, 8 + dy, 8, 7, "#3d5c2c", 11 + dy); // Helm
    p.ellipse(10, 6 + dy, 5, 3, "#6a8f44", 11 + dy);
    for (let i = 0; i < 9; i++) p.set(5 + Math.floor(rand() * 14), 3 + dy + Math.floor(rand() * 8), "#2c4620");
    p.rect(4, 12 + dy, 17, 2, "#2c4620");
    p.rect(7, 14 + dy, 11, 7, "#c98b63"); // Gesicht
    p.rect(14, 19 + dy, 4, 2, "#a8704c");
    p.rect(14, 15 + dy, 2, 2, "#ffffff");
    p.rect(15, 15 + dy, 1, 2, "#1b1b1b");
    p.rect(12, 18 + dy, 3, 1, "#7a4a34");
    p.rect(14, 26 + dy, 5, 4, "#5a3a22"); // Gewehr: Schaft, Körper, Lauf, Magazin
    p.rect(18, 25 + dy, 9, 3, "#4a4d58");
    p.rect(18, 25 + dy, 9, 1, "#7a7d8a");
    p.rect(27, 25 + dy, 3, 2, "#2a2a30");
    p.rect(20, 28 + dy, 3, 5, "#3a3d46");
    p.rect(23, 23 + dy, 2, 2, "#2a2a30");
    p.line(17, 22 + dy, 22, 28 + dy, "#5a7a36", 4); // vorderer Arm
    p.ellipse(22, 28 + dy, 2, 2, "#c98b63");
  };
  if (pose.folded) {
    upper();
    p.rect(9, 38, 14, 5, CAMO[0]);
    p.rect(21, 38, 4, 7, CAMO[0]);
    p.rect(19, 42, 9, 4, "#2a1b12");
    p.rect(5, 40, 6, 6, "#35441f");
  } else {
    leg(pose.back[0], pose.back[1], pose.back[2], "#35441f");
    upper();
    leg(pose.front[0], pose.front[1], pose.front[2], CAMO[0]);
  }
  return p;
}
const HIP_F = [13, 34], HIP_B = [9, 34];
const soldierRun = (f, b) => soldierPix({ front: [HIP_F, ...f], back: [HIP_B, ...b] }).toSprite();

// Fledermaus, 32x24. up = Flügel oben.
function batPix(up) {
  const p = new Pix(32, 24), wing = up
    ? [[12, 10], [1, 2], [4, 10], [7, 7], [9, 13], [12, 15]]
    : [[12, 11], [1, 20], [4, 14], [7, 18], [9, 14], [12, 16]];
  const mirror = (pts) => pts.map(([x, y]) => [31 - x, y]).reverse();
  [wing, mirror(wing)].forEach((w) => {
    p.poly(w, "#4b2f6b");
    w.slice(1, 5).forEach((t) => p.line(w[0][0], w[0][1], t[0], t[1], "#2e1b45", 1));
  });
  p.ellipse(16, 14, 5, 7, "#3a2a5a");
  p.ellipse(16, 8, 5, 5, "#4a3470");
  p.poly([[11, 5], [10, 0], [14, 3]], "#3a2a5a");
  p.poly([[21, 5], [22, 0], [18, 3]], "#3a2a5a");
  p.rect(13, 8, 2, 2, "#ff4a4a");
  p.rect(18, 8, 2, 2, "#ff4a4a");
  p.rect(14, 11, 1, 2, "#ffffff");
  p.rect(18, 11, 1, 2, "#ffffff");
  return p.toSprite();
}

// Schlange, 36x18, Kopf links.
function snakePix(phase) {
  const p = new Pix(36, 18), amp = 3;
  const y = (x) => 11 + Math.round(amp * Math.sin(x * 0.5 + phase));
  for (let x = 8; x < 35; x++) p.ellipse(x, y(x), 3, 3, "#3f9b3a");
  for (let x = 8; x < 35; x++) p.rect(x - 1, y(x) + 1, 3, 2, "#e0d070");
  for (let x = 10; x < 34; x += 5) p.rect(x - 1, y(x) - 2, 3, 2, "#276b2a");
  for (let x = 9; x < 34; x += 3) p.set(x, y(x) - 3, "#6fd05a");
  p.ellipse(6, 9, 5, 4, "#4faa44");
  p.rect(3, 6, 3, 3, "#ffffff");
  p.rect(3, 7, 2, 2, "#1b1b1b");
  p.rect(0, 11, 4, 1, "#ff4a4a");
  p.rect(0, 10, 1, 1, "#ff4a4a");
  p.rect(0, 12, 1, 1, "#ff4a4a");
  return p.toSprite();
}

// Spinne, 30x26. Faden hängt von oben (wird in Spider.draw gezeichnet). legsUp wechselt die Beinstellung.
function spiderPix(legsUp) {
  const p = new Pix(30, 26);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const sx = 15 + side * 3, sy = 12 + i, ex = 15 + side * (9 + i * 1.5), ey = (legsUp ? 4 : 9) + i * 4 + (i % 2) * (legsUp ? 1 : -1);
      p.line(sx, sy, 15 + side * 9, ey - 3, "#241c30", 1);
      p.line(15 + side * 9, ey - 3, ex, ey + 4, "#241c30", 1);
    }
  }
  p.ellipse(15, 15, 6, 6, "#2e2540");
  p.ellipse(15, 8, 4, 3, "#3d3156");
  p.rect(12, 14, 2, 2, "#7a2a4a"); p.rect(16, 14, 2, 2, "#7a2a4a"); // Zeichnung auf dem Hinterleib
  p.rect(13, 7, 2, 2, "#ff4a4a"); p.rect(17, 7, 2, 2, "#ff4a4a"); // Augen
  return p.toSprite();
}

// Affe, 36x40, blickt nach links. armUp: Arm mit Kokosnuss erhoben (kurz vor dem Wurf).
function monkeyPix(armUp) {
  const p = new Pix(36, 40), FUR = "#6b4423", FUR2 = "#8a5b30";
  p.line(26, 30, 34, 22, FUR, 3); // Schwanz
  p.ellipse(18, 28, 8, 9, FUR);
  p.ellipse(16, 30, 4, 6, "#b88a58"); // Bauch
  p.rect(11, 34, 6, 5, FUR2); p.rect(20, 34, 6, 5, FUR2);
  p.ellipse(18, 13, 7, 6, FUR);
  p.ellipse(10, 11, 3, 3, FUR); p.ellipse(26, 11, 3, 3, FUR);
  p.ellipse(16, 14, 5, 4, "#dcb88c"); // Gesichtsmaske
  p.rect(13, 11, 2, 2, "#14141e"); p.rect(18, 11, 2, 2, "#14141e");
  p.rect(14, 16, 5, 1, "#8a4a3a");
  if (armUp) {
    p.line(14, 22, 8, 10, FUR, 4);
    p.ellipse(7, 7, 4, 4, "#4a2f1a"); p.rect(5, 5, 2, 2, "#7a5a3a"); // Kokosnuss in der Hand
  } else {
    p.line(14, 22, 9, 31, FUR, 4);
  }
  p.line(23, 22, 26, 31, FUR, 4);
  return p.toSprite();
}

// Granaten-Extra, 18x18: olivgrünes Ei mit Sicherungsstift.
function grenadePix() {
  const p = new Pix(18, 18);
  p.rect(7, 1, 5, 3, "#8a8f94");
  p.line(12, 2, 16, 0, "#c8ccd0", 1);
  p.ellipse(9, 11, 6, 6, "#4a5a2a");
  p.ellipse(8, 10, 3, 3, "#6a8040");
  for (const y of [8, 11, 14]) p.rect(4, y, 11, 1, "#33401c");
  return p.toSprite();
}

function gridSprite(rows, palette) {
  const p = new Pix(rows[0].length, rows.length);
  rows.forEach((row, y) => [...row].forEach((ch, x) => ch !== "." && p.set(x, y, palette[ch])));
  return p.toSprite();
}

// Verkleinert ein gemaltes Bild (nur für die Platzhalter; fertige PNGs bekommen ihre Größe schon in prep_sprites.py).
function scaleSprite(s, f) {
  const p = s.pad, w = Math.round(s.w * f), h = Math.round(s.h * f);
  const canvas = document.createElement("canvas");
  canvas.width = w + 2 * p;
  canvas.height = h + 2 * p;
  const g = canvas.getContext("2d");
  g.imageSmoothingEnabled = false;
  g.drawImage(s.canvas, 0, 0, canvas.width, canvas.height);
  return { w, h, canvas, pad: p };
}

// Gegnerischer Soldat (Platzhalter): Lauf-Bilder des Helden, gespiegelt (blickt nach links) und rötlich eingefärbt.
function tintFlip(s, color) {
  const c = document.createElement("canvas");
  c.width = s.canvas.width;
  c.height = s.canvas.height;
  const g = c.getContext("2d");
  g.translate(c.width, 0);
  g.scale(-1, 1);
  g.drawImage(s.canvas, 0, 0);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = "source-atop";
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  return { w: s.w, h: s.h, canvas: c, pad: s.pad };
}

const SPRITES = {
  soldier: {
    run: [
      soldierRun([[19, 40], [23, 45]], [[8, 41], [4, 45]]),
      soldierRun([[16, 39], [13, 41]], [[10, 40], [10, 45]]),
      soldierRun([[9, 41], [5, 45]], [[18, 40], [22, 45]]),
      soldierRun([[10, 40], [10, 45]], [[16, 39], [14, 41]]),
    ],
    jump: soldierPix({ front: [HIP_F, [21, 38], [17, 43]], back: [HIP_B, [17, 40], [11, 44]] }).toSprite(),
    duck: soldierPix({ folded: true }, 12).toSprite(12),
    climb: [], // soldier_climb_0.. aus assets/, bis dahin zeigt das Klettern das Sprung-Bild
  },
  bat: [batPix(true), batPix(false)],
  snake: [snakePix(0), snakePix(2.2)],
  spider: [spiderPix(true), spiderPix(false)].map((s) => scaleSprite(s, 0.9)), // Tiere sind 10 % kleiner als ursprünglich
  monkey: [monkeyPix(false), monkeyPix(true)].map((s) => scaleSprite(s, 0.9)),
  coconut: gridSprite([
    "..DDDD..",
    ".DBBBBD.",
    "DBLLBBBD",
    "DBLBBBBD",
    "DBBBBBBD",
    "DBBBBBDD",
    ".DBBBBD.",
    "..DDDD..",
  ], { D: "#2a1a0e", B: "#5a3a1e", L: "#9a7a52" }),
  enemy: [],
  barrel: null, // Fass des Gorillas, aus assets/barrel.png
  boss: {}, // boss_<art>_0/1 aus assets/, sonst werden die Bosse in bosses.js gemalt
  grenade: grenadePix(),
  heart: gridSprite([
    ".DDD.DDD.",
    "DRPRDRRRD",
    "DRPRRRRRD",
    "DRRRRRRRD",
    ".DRRRRRD.",
    "..DRRRD..",
    "...DRD...",
    "....D....",
  ], { D: "#8f1424", R: "#e02a3a", P: "#ff8a95" }),
};

SPRITES.enemy = SPRITES.soldier.run.map((s) => tintFlip(s, "rgba(170,50,40,0.5)")); // vor dem Laden der PNGs, also aus den gemalten Bildern

// Skin des Soldaten: Bild mit der Skin-Farbe multipliziert (kein Pixel-Auslesen, geht deshalb auch bei file://).
const Skin = { index: 0 };
const skinCache = new Map(); // Farbe -> WeakMap(Bild -> eingefärbtes Bild)
function skinSprite(sprite, index = Skin.index) {
  const tint = SKINS[index] && SKINS[index].tint;
  if (!tint) return sprite;
  let byImage = skinCache.get(tint);
  if (!byImage) skinCache.set(tint, (byImage = new WeakMap()));
  let t = byImage.get(sprite);
  if (!t) {
    const c = document.createElement("canvas"), g = c.getContext("2d");
    c.width = sprite.w + 2 * sprite.pad;
    c.height = sprite.h + 2 * sprite.pad;
    g.drawImage(sprite.canvas, 0, 0);
    g.globalCompositeOperation = "multiply";
    g.fillStyle = tint;
    g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = "destination-in"; // Umriss des Originals wiederherstellen
    g.drawImage(sprite.canvas, 0, 0);
    byImage.set(sprite, (t = { ...sprite, canvas: c }));
  }
  return t;
}

// Fertige Bilder aus assets/ ersetzen die gemalten Figuren. Namen: soldier_run_0..3, soldier_jump, soldier_duck,
// bat_0/1, snake_0/1, spider_0/1, monkey_0/1, enemy_run_0..3 (.png). ASSET_FILES kommt aus assets/manifest.js.
const ASSET_RE = /^(soldier_run|soldier_jump|soldier_duck|soldier_climb|bat|snake|spider|monkey|enemy_run|barrel|boss_(?:gorilla|croc|golem|tank|heli|general))(?:_(\d))?\.png$/;
(typeof ASSET_FILES !== "undefined" ? ASSET_FILES : []).forEach((file) => {
  const m = ASSET_RE.exec(file);
  if (!m) return;
  const img = new Image();
  img.onload = () => {
    const s = { w: img.naturalWidth, h: img.naturalHeight, canvas: img, pad: 0 }, i = Number(m[2]);
    if (m[1] === "soldier_run") SPRITES.soldier.run[i] = s;
    else if (m[1] === "soldier_jump") SPRITES.soldier.jump = s;
    else if (m[1] === "soldier_duck") SPRITES.soldier.duck = s;
    else if (m[1] === "enemy_run") SPRITES.enemy[i] = s;
    else if (m[1] === "barrel") SPRITES.barrel = s;
    else if (m[1].startsWith("boss_")) (SPRITES.boss[m[1].slice(5)] ||= [])[i] = s;
    else if (m[1] === "soldier_climb") SPRITES.soldier.climb[i] = s;
    else SPRITES[m[1]][i] = s;
  };
  img.src = "assets/" + file;
});
