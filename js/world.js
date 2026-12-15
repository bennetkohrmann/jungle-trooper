// Parallax-Dschungel im Stil eines dunklen, nebligen Urwalds. Jede Ebene ist ein CFG.W breites, nahtlos
// wiederholbares Bild, das sich mit einem eigenen Anteil der Strecke bewegt. Alles wird einmal beim Laden gemalt.
function px(g, x, y, w, h, color) {
  g.fillStyle = color;
  g.fillRect(Math.round(x), Math.round(y), w, h);
}

// Pixelscharfer Kreis aus waagrechten Linien (kein Anti-Aliasing).
function disc(g, cx, cy, r, color) {
  g.fillStyle = color;
  for (let dy = -r; dy <= r; dy++) {
    const w = Math.floor(Math.sqrt(r * r - dy * dy));
    g.fillRect(cx - w, cy + dy, w * 2 + 1, 1);
  }
}

// Linie aus Pixelquadraten der Dicke th.
function line(g, x0, y0, x1, y1, color, th = 1) {
  g.fillStyle = color;
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), th, th);
}

function layer(paint) {
  const c = document.createElement("canvas");
  c.width = CFG.W;
  c.height = CFG.H;
  paint(c.getContext("2d"));
  return c;
}

// Zeichnet bei x und um eine Breite versetzt, damit Dinge am Rand nahtlos weiterlaufen.
function wrapped(x, fn) {
  [x - CFG.W, x, x + CFG.W].forEach(fn);
}

function mix(a, b, t) {
  return "rgb(" + a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",") + ")";
}

// Blätterhaufen: dunkle Basis, hellere Büschel oben links (Licht kommt von oben), ausgefranster Rand.
function clump(g, cx, cy, r, pal, rand) {
  disc(g, cx, cy, r, pal[0]);
  for (let i = 0; i < r * 1.2; i++) {
    const a = rand() * Math.PI * 2, d = rand() * r * 0.9;
    disc(g, Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), 2 + Math.floor(rand() * 4), pal[0]);
  }
  disc(g, cx - Math.round(r * 0.2), cy - Math.round(r * 0.25), Math.round(r * 0.78), pal[1]);
  for (let i = 0; i < r; i++) {
    const a = Math.PI + rand() * Math.PI * 0.9, d = rand() * r * 0.8;
    disc(g, Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), 1 + Math.floor(rand() * 3), pal[2 + (rand() < 0.4 ? 1 : 0)]);
  }
}

// Durchhängende Liane zwischen zwei Punkten, mit kleinen Blättern.
function vine(g, x0, y0, x1, y1, sag, color, leaf, rand) {
  for (let t = 0; t <= 1; t += 0.004) {
    const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t + sag * 4 * t * (1 - t);
    px(g, x, y, 1, 2, color);
    if (rand() < 0.05) px(g, x + (rand() < 0.5 ? -2 : 1), y + 1, 2, 1, leaf);
  }
}

// Baum mit Stamm, Ästen, Blätterhaufen und Lianen.
function treeLayer(seed, spec) {
  return layer((g) => {
    const rand = rng(seed), H = CFG.GROUND_Y;
    for (let i = 0; i < spec.count; i++) {
      const cx = Math.round((i + 0.2 + rand() * 0.6) * (CFG.W / spec.count));
      const w = spec.w[0] + Math.round(rand() * (spec.w[1] - spec.w[0]));
      wrapped(cx, (x) => {
        // Stamm mit Verbreiterung am Fuß und Rindenstreifen
        for (let y = 0; y < H; y++) {
          const flare = y > H - 26 ? Math.round(((y - (H - 26)) / 26) ** 2 * w * 0.9) : 0;
          const sway = Math.round(Math.sin(y / 70 + i) * 2);
          px(g, x - Math.floor(w / 2) - flare + sway, y, w + flare * 2, 1, spec.trunk[0]);
          px(g, x - Math.floor(w / 2) - flare + sway, y, Math.max(1, Math.round(w * 0.3)), 1, spec.trunk[1]);
        }
        for (let k = 0; k < w * 3; k++) {
          const sx = x - Math.floor(w / 2) + Math.floor(rand() * w), sy = Math.floor(rand() * H);
          px(g, sx, sy, 1, 6 + Math.floor(rand() * 18), rand() < 0.5 ? spec.trunk[2] : spec.trunk[1]);
        }
        for (let k = 0; k < 4; k++) px(g, x - Math.floor(w / 2) + Math.floor(rand() * w), 60 + Math.floor(rand() * (H - 90)), 3, 2, spec.moss);
        // Äste und Laub in der Krone
        const top = 20 + Math.round(rand() * 50);
        for (let b = 0; b < 3; b++) {
          const dir = b === 0 ? -1 : b === 1 ? 1 : rand() < 0.5 ? -1 : 1;
          const bx = x + dir * (28 + Math.round(rand() * 30)), by = top - 10 + Math.round(rand() * 40);
          line(g, x, top + 30 + b * 14, bx, by, spec.trunk[0], Math.max(2, Math.round(w * 0.3)));
          clump(g, bx, by - 6, spec.clump[0] + Math.round(rand() * spec.clump[1]), spec.leaf, rand);
        }
        clump(g, x, top - 8, spec.clump[0] + 8, spec.leaf, rand);
        if (spec.vines) for (let v = 0; v < 2; v++) {
          const vx = x + Math.round((rand() - 0.5) * 70);
          vine(g, vx, top + 10, vx + Math.round((rand() - 0.5) * 24), top + 70 + Math.round(rand() * 90), 10, spec.vine, spec.leaf[2], rand);
        }
      });
    }
    // Dunst: je weiter weg, desto stärker verblasst alles zur Nebelfarbe
    for (let y = 0; y < H; y += 3) {
      g.fillStyle = "rgba(" + spec.fog + "," + (spec.fogA * (0.4 + 0.6 * (y / H))).toFixed(3) + ")";
      g.fillRect(0, y, CFG.W, 3);
    }
  });
}

const SKY = layer((g) => {
  const top = [9, 28, 30], mid = [38, 82, 74], low = [118, 170, 150];
  for (let y = 0; y < CFG.H; y += 3) {
    const t = Math.min(1, y / CFG.GROUND_Y);
    g.fillStyle = t < 0.55 ? mix(top, mid, t / 0.55) : mix(mid, low, (t - 0.55) / 0.45);
    g.fillRect(0, y, CFG.W, 3);
  }
  // Lichtstrahlen, die schräg durchs Blätterdach fallen
  [[110, 46, 0.07], [260, 70, 0.06], [430, 40, 0.08], [560, 60, 0.055]].forEach(([x0, w, a]) => {
    for (let y = 0; y < CFG.GROUND_Y; y += 2) {
      g.fillStyle = "rgba(235,255,210," + (a * (1 - y / CFG.GROUND_Y)).toFixed(3) + ")";
      g.fillRect(Math.round(x0 + y * 0.38), y, w, 2);
    }
  });
});

const FAR = treeLayer(5, {
  count: 9, w: [8, 12], trunk: ["#264a45", "#32605a", "#1d3a38"], moss: "#2c5a48", fog: "120,170,152", fogA: 0.55,
  leaf: ["#1f4a42", "#2a6054", "#3b7a66", "#4f9078"], clump: [22, 12], vines: false, vine: "#2f5a48",
});
const MID = treeLayer(11, {
  count: 6, w: [16, 22], trunk: ["#33241a", "#4d3624", "#241810"], moss: "#3f6a34", fog: "70,120,106", fogA: 0.3,
  leaf: ["#173d2c", "#1f5a38", "#2f7a42", "#4f9a4a"], clump: [30, 14], vines: true, vine: "#54703a",
});

// Nebelband über dem Boden, bewegt sich langsam mit
const FOG = layer((g) => {
  for (let y = CFG.GROUND_Y - 90; y < CFG.GROUND_Y + 6; y += 2) {
    const t = (y - (CFG.GROUND_Y - 90)) / 96;
    g.fillStyle = "rgba(150,200,180," + (0.22 * Math.sin(Math.PI * Math.min(1, t * 1.05))).toFixed(3) + ")";
    g.fillRect(0, y, CFG.W, 2);
  }
});

// Mächtige Vordergrund-Stämme mit Wurzeln, Moos und Lianen
const NEAR = layer((g) => {
  const rand = rng(33), H = CFG.GROUND_Y;
  [60, 330, 560].forEach((cx, i) => {
    const w = 38 + i * 4;
    wrapped(cx, (x) => {
      for (let y = 0; y < H; y++) {
        const flare = y > H - 50 ? Math.round(((y - (H - 50)) / 50) ** 2 * 34) : 0;
        const sway = Math.round(Math.sin(y / 60 + i * 2) * 4);
        px(g, x - w / 2 - flare + sway, y, w + flare * 2, 1, "#2a1b12");
        px(g, x - w / 2 - flare + sway, y, 10, 1, "#47301f");
        px(g, x + w / 2 + flare + sway - 7, y, 7, 1, "#1a100a");
      }
      for (let k = 0; k < 60; k++) px(g, x - w / 2 + Math.floor(rand() * w), Math.floor(rand() * H), 1, 8 + Math.floor(rand() * 26), rand() < 0.5 ? "#1a100a" : "#5a3d27");
      for (let k = 0; k < 22; k++) px(g, x - w / 2 + Math.floor(rand() * w), 40 + Math.floor(rand() * (H - 60)), 2 + Math.floor(rand() * 5), 2, rand() < 0.5 ? "#3f6a34" : "#5a8a3e");
      // Wurzeln, die über den Boden kriechen
      line(g, x - w / 2 - 26, H - 2, x - w / 2 - 64, H + 6, "#2a1b12", 6);
      line(g, x + w / 2 + 26, H - 2, x + w / 2 + 66, H + 4, "#2a1b12", 6);
      vine(g, x - 18, 0, x + 26, 150 + Math.round(rand() * 40), 0, "#586c36", "#7a9a48", rand);
    });
  });
});

// Farne und Büsche, Vordergrund-Grün
function fern(g, x, y, len, rand, pal) {
  const n = 8;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI * (0.08 + (0.84 * i) / (n - 1));
    const L = len * (0.7 + rand() * 0.45);
    let px0 = x, py0 = y;
    for (let t = 1; t <= L; t++) {
      const ang = a - (t / L) * 0.55 * Math.sign(Math.cos(a) || 1);
      px0 += Math.cos(ang);
      py0 += Math.sin(ang) + (t / L) * 0.45;
      px(g, px0, py0, 2, 2, pal[0]);
      if (t % 3 === 0 && t > L * 0.25) {
        const s = Math.max(2, Math.round(5 * (1 - t / L) + 2));
        line(g, px0, py0, px0 + Math.cos(ang - 1.1) * s, py0 + Math.sin(ang - 1.1) * s + 2, pal[1], 1);
        line(g, px0, py0, px0 + Math.cos(ang + 1.1) * s, py0 + Math.sin(ang + 1.1) * s + 2, pal[2], 1);
      }
    }
  }
}

const BUSHES = layer((g) => {
  const rand = rng(21), y = CFG.GROUND_Y;
  for (let x0 = 0; x0 < CFG.W; x0 += 54) {
    const x = x0 + Math.round(rand() * 24);
    wrapped(x, (xx) => {
      if (rand() < 0.55) fern(g, xx, y + 2, 34 + Math.round(rand() * 22), rand, ["#1b4a2a", "#2f7a3e", "#59a84e"]);
      else {
        const r = 13 + Math.round(rand() * 8);
        clump(g, xx, y - r + 6, r, ["#153a24", "#1f5a34", "#2f7a42", "#5aa84e"], rand);
        if (rand() < 0.4) px(g, xx + 4, y - r - 2, 3, 3, rand() < 0.5 ? "#e0556a" : "#f0c24a");
      }
    });
  }
});

const GROUND = layer((g) => {
  const rand = rng(99), y0 = CFG.GROUND_Y;
  for (let y = y0; y < CFG.H; y += 2) {
    const t = (y - y0) / (CFG.H - y0);
    g.fillStyle = mix([58, 92, 44], [22, 16, 12], Math.min(1, t * 1.3));
    g.fillRect(0, y, CFG.W, 2);
  }
  // Pfad aus festgetretener Erde
  for (let x = 0; x < CFG.W; x++) {
    const h = 6 + Math.round(Math.sin(x / 23) * 2 + Math.sin(x / 9) * 1);
    px(g, x, y0 + 3, 1, h, x % 7 < 4 ? "#6b4a2c" : "#5e4028");
  }
  for (let i = 0; i < 260; i++) {
    const c = ["#3a2616", "#7d5a36", "#2a2a22", "#8a6a3a", "#c27a3a", "#9a4a2a"][Math.floor(rand() * 6)];
    px(g, Math.floor(rand() * CFG.W), y0 + 6 + Math.floor(rand() * (CFG.H - y0 - 8)), 1 + Math.floor(rand() * 3), 1 + Math.floor(rand() * 2), c);
  }
  // Moosrand und Grashalme oben
  px(g, 0, y0, CFG.W, 4, "#3f7a36");
  px(g, 0, y0, CFG.W, 1, "#7ac052");
  for (let x = 0; x < CFG.W; x++) {
    if (rand() < 0.35) px(g, x, y0 - 1 - Math.floor(rand() * 2), 1, 2, "#8ad05a");
    if (rand() < 0.07) px(g, x, y0 - 4 - Math.floor(rand() * 4), 1, 5, rand() < 0.5 ? "#4fa347" : "#2f7a3a");
    if (rand() < 0.01) { px(g, x, y0 - 2, 3, 2, "#6a6a62"); px(g, x, y0 - 2, 3, 1, "#8a8a80"); }
  }
});

// Blätterdach und Lianen oben, wird vor den Figuren gezeichnet und sorgt für Tiefe
const CANOPY = layer((g) => {
  const rand = rng(77);
  for (let x = -10; x < CFG.W + 30; x += 26) {
    const xx = x + Math.round(rand() * 10), yy = -6 + Math.round(rand() * 22);
    wrapped(xx, (x2) => clump(g, x2, yy, 26 + Math.round(rand() * 14), ["#0b2418", "#123826", "#1f5a34", "#3f8a46"], rand));
  }
  for (let i = 0; i < 9; i++) {
    const x = Math.round(rand() * CFG.W);
    wrapped(x, (x2) => vine(g, x2, 12, x2 + Math.round((rand() - 0.5) * 30), 60 + Math.round(rand() * 70), 0, "#4d6a34", "#76a046", rand));
  }
});

const VIGNETTE = layer((g) => {
  const grad = g.createRadialGradient(CFG.W / 2, CFG.H * 0.52, CFG.H * 0.35, CFG.W / 2, CFG.H * 0.52, CFG.W * 0.62);
  grad.addColorStop(0, "rgba(0,12,10,0)");
  grad.addColorStop(1, "rgba(0,12,10,0.55)");
  g.fillStyle = grad;
  g.fillRect(0, 0, CFG.W, CFG.H);
});

const BACK_LAYERS = [[SKY, 0], [FAR, 0.08], [MID, 0.22], [FOG, 0.3], [NEAR, 0.45], [BUSHES, 0.7], [GROUND, 1]];

function blit(ctx, img, scroll, factor) {
  const off = Math.floor(((scroll * factor) % CFG.W + CFG.W) % CFG.W);
  ctx.drawImage(img, -off, 0);
  if (off) ctx.drawImage(img, CFG.W - off, 0);
}

// scroll = zurückgelegte Strecke in Pixeln (alte Einheiten, wird mit K auf Bildpixel umgerechnet).
function drawWorld(ctx, scroll) {
  for (const [img, factor] of BACK_LAYERS) blit(ctx, img, scroll * K, factor);
}

// Vorderste Ebene: Blätterdach und Abdunkelung an den Rändern.
function drawFront(ctx, scroll) {
  blit(ctx, CANOPY, scroll * K, 0.9);
  ctx.drawImage(VIGNETTE, 0, 0);
}
