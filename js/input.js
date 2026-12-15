// Tastatur und Maus. aim ist null, solange die Maus nicht über dem Spiel ist (dann geht der Schuss nach rechts).
const Input = { jump: false, duck: false, fire: false, aim: null, touchJump: false, touchDuck: false, tap: false, sync: null };

(() => {
  const canvas = document.getElementById("screen");
  const keys = new Set();
  const sync = () => {
    // Springen/Klettern: Leertaste, W, Pfeil hoch, 8. Ducken: S, Pfeil runter, 2, 5 (8/2/5 auch auf dem Zahlenblock).
    Input.jump = Input.touchJump || [" ", "w", "arrowup", "8"].some((k) => keys.has(k));
    Input.duck = Input.touchDuck || ["s", "arrowdown", "2", "5"].some((k) => keys.has(k));
  };
  Input.sync = sync;
  const toGame = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * CFG.W) / r.width, y: ((e.clientY - r.top) * CFG.H) / r.height };
  };

  addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if ([" ", "arrowdown", "arrowup"].includes(k)) e.preventDefault(); // Seite soll nicht scrollen
    keys.add(k);
    sync();
  });
  addEventListener("keyup", (e) => {
    keys.delete(e.key.toLowerCase());
    sync();
  });
  addEventListener("blur", () => {
    keys.clear();
    Input.fire = false;
    sync();
  });
  canvas.addEventListener("mousemove", (e) => { Input.aim = toGame(e); });
  canvas.addEventListener("mouseleave", () => { Input.aim = null; });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  canvas.addEventListener("mousedown", (e) => {
    if (e.button === 2) { game.throwGrenade(); return; }
    if (e.button !== 0 || game.state !== "playing") return; // in den Menüs ist ein Klick nur ein Klick
    Input.fire = true;
    Input.aim = toGame(e);
  });
  addEventListener("mouseup", (e) => { if (e.button === 0) Input.fire = false; });
  // Finger: Tippen und Halten schießt in diese Richtung (nur im Spiel; in Menüs zählt der normale Klick).
  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch" || game.state !== "playing") return;
    Input.fire = true;
    Input.aim = toGame(e);
  });
  canvas.addEventListener("pointermove", (e) => { if (e.pointerType === "touch" && Input.fire) Input.aim = toGame(e); });
  for (const ev of ["pointerup", "pointercancel"]) canvas.addEventListener(ev, (e) => { if (e.pointerType === "touch") Input.fire = false; });
  // Tippen auf Game Over, Level-Ende oder Pause (am Handy gibt es keine Leertaste).
  canvas.addEventListener("click", () => {
    if (!TouchUI.on) return;
    if (game.state === "gameover" || game.state === "levelclear") confirmOver();
    else if (game.state === "paused") togglePause();
  });
})();
