// Spielweite Konstanten. Bild 640x360 (16:9). K rechnet die Tempo-Werte der ersten Fassung (480x270) um:
// Schwierigkeit, Punkte und Strecke bleiben in "alten" Einheiten, nur was auf dem Bild passiert, wird mit K skaliert.
const K = 4 / 3;
const CFG = {
  W: 640, H: 360, GROUND_Y: 300, CANOPY_Y: 170, CLIMB_SPEED: 300, K,
  // Sprung: ~1,15 s in der Luft, ~100 px hoch (vorher 0,63 s), also deutlich weiter, aber nicht bis zur Baumkrone.
  GRAVITY: 600, JUMP_V: -345,
  FIRE_COOLDOWN: 1, BULLET_SPEED: 420 * K,
  HEARTS: 3, INVULN: 1.2, MAX_DT: 0.05,
};
