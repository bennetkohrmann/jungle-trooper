// Reine Funktionen ohne Zugriff auf Canvas oder Browser, damit tests.html sie prüfen kann.

// Rechtecke, die sich nur berühren, überlappen nicht.
function rectsOverlap(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

// distance in Pixeln seit Start.
function difficulty(distance) {
  return {
    speed: Math.min(220, 100 + distance * 0.006),
    spawnInterval: Math.max(1.6, 3.2 - distance * 0.00008),
    batChance: Math.min(0.5, 0.25 + distance * 0.00001),
  };
}

// Welcher Gegner am Boden als Nächstes kommt. Spinnen ab Strecke 900, Soldaten ab 2500, sonst Schlange oder Fledermaus.
// rnd liefert Zufall in [0,1) (zum Prüfen austauschbar).
function pickEnemyType(distance, rnd = Math.random) {
  if (distance >= 2500 && rnd() < 0.2) return "soldier";
  if (distance >= 900 && rnd() < 0.2) return "spider";
  return rnd() < difficulty(distance).batChance ? "bat" : "snake";
}

function calcScore(distance, kills) {
  return Math.floor(distance / 10) + kills * 25;
}

// Soldaten-Skins: tint wird auf die Figur multipliziert (null = Originalfarben). need = Endlos-Highscore zum Freischalten.
const SKINS = [
  { name: "DSCHUNGEL", need: 0, tint: null },
  { name: "WÜSTE", need: 300, tint: "#e8c88a" },
  { name: "NACHT", need: 1000, tint: "#6f7fb0" },
  { name: "RAMBO", need: 2500, tint: "#e0604c" },
];
const skinUnlocked = (i, highscore) => !!SKINS[i] && highscore >= SKINS[i].need;

// Zufallszahlen mit festem Startwert: gleicher seed, gleiche Folge (für die festen Level).
function rng(seed) {
  let s = seed;
  return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
}

// Leben eines Bosses: Grundwert der Art mal Faktor 0,5 + 0,15 pro Stufe, höchstens 1,6.
const BOSS_BASE_HP = { heli: 10, gorilla: 11, tank: 12, croc: 9, general: 13, golem: 15 };
function bossHp(kind, level) { return Math.round(BOSS_BASE_HP[kind] * Math.min(1.6, 0.5 + 0.15 * level)); }

// Die festen Level. Jede Datei in js/levels/ schiebt ihre Beschreibung hier hinein (nur Daten, kein Spielcode).
const LEVELS = [];

// Aus einer Level-Beschreibung die immer gleiche Liste von Ereignissen bauen, nach Strecke (at) sortiert.
// spec: seed, speed (Lauftempo), length (Strecke bis zum End-Boss), gap [min, max] Sekunden zwischen Bodengegnern,
// mix { soldier, spider, bat } Anteile (Rest sind Schlangen), mini { at (Bruchteil von length), kind, round }, boss { kind, round }.
function buildEvents(spec) {
  const rnd = rng(spec.seed), ev = [];
  const between = (a, b) => a + (b - a) * rnd();
  const miniAt = Math.round(spec.mini.at * spec.length);
  const free = (pos) => Math.abs(pos - miniAt) > 350 && pos < spec.length - 350; // an den Bossen bleibt es leer
  const m = spec.mix;
  for (let pos = 700; pos < spec.length; pos += between(spec.gap[0], spec.gap[1]) * spec.speed) {
    if (!free(pos)) continue;
    const r = rnd();
    const type = r < m.soldier ? "soldier" : r < m.soldier + m.spider ? "spider" : r < m.soldier + m.spider + m.bat ? "bat" : "snake";
    ev.push(type === "bat" ? { at: Math.round(pos), type, high: rnd() < 0.5 } : { at: Math.round(pos), type });
  }
  for (let pos = 1000; pos < spec.length; pos += between(1500, 1900)) if (free(pos)) ev.push({ at: Math.round(pos), type: "segment", access: rnd() < 0.5 ? "ladder" : "vine" });
  for (let pos = 1200; pos < spec.length; pos += between(1000, 1500)) if (free(pos)) ev.push({ at: Math.round(pos), type: "pickup" });
  ev.push({ at: miniAt, type: "boss", kind: spec.mini.kind, round: spec.mini.round, final: false });
  ev.push({ at: spec.length, type: "boss", kind: spec.boss.kind, round: spec.boss.round, final: true });
  return ev.sort((a, b) => a.at - b.at);
}

// Sekunden als m:ss.t, z. B. 83.46 -> "1:23.5".
function formatTime(sec) {
  const t = Math.round(sec * 10), rest = t % 600;
  return Math.floor(t / 600) + ":" + String(Math.floor(rest / 10)).padStart(2, "0") + "." + (rest % 10);
}

// Ein Spruch höchstens alle gap Sekunden (now und last in Sekunden; last = null: noch keiner gesagt).
function speechAllowed(now, last, gap = 8) { return last === null || now - last >= gap; }

// Einheitsvektor von from nach to; ohne Ziel oder bei gleichem Punkt geradeaus nach rechts.
function aimVector(from, to) {
  if (!to) return { x: 1, y: 0 };
  const dx = to.x - from.x, dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  return len === 0 ? { x: 1, y: 0 } : { x: dx / len, y: dy / len };
}
