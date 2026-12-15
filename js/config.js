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

// Am Handy wird das Bild so breit wie der Bildschirm (Höhe bleibt 360), damit es ohne schwarze Ränder Vollbild ist.
if (typeof document !== "undefined" && document.getElementById("screen")) {
  CFG.TOUCH = matchMedia("(pointer: coarse)").matches || /[?&]touch=1/.test(location.search);
  if (CFG.TOUCH) {
    const [a, b] = innerWidth > innerHeight ? [innerWidth, innerHeight] : [Math.max(screen.width, screen.height), Math.min(screen.width, screen.height)];
    CFG.W = Math.min(880, Math.max(640, Math.round((CFG.H * a) / b)));
    document.getElementById("screen").width = CFG.W;
    window.CFG_TOUCH = true;
    dispatchEvent(new Event("resize")); // Skalierung aus index.html neu rechnen
  }
}
