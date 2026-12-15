// Handy-Bedienung: Knöpfe links (Springen/Klettern, Ducken), rechts (Granate), unten Mitte (Pause, in der Pause auch Menü).
// Schießen ist Tippen oder Halten auf dem Spielfeld (siehe input.js). Die Knöpfe liegen in #touch über dem Spielfeld und
// erscheinen nur auf Geräten mit Touch als Hauptzeigegerät. Mit ?touch=1 in der Adresse lassen sie sich am PC ausprobieren.
const TouchUI = {
  on: matchMedia("(pointer: coarse)").matches || /[?&]touch=1/.test(location.search),
  buttons: {},
  shown: null,

  init() {
    const box = document.getElementById("touch");
    if (!this.on || !box) return;
    const make = (id, label, pos, hold, press) => {
      const b = document.createElement("button");
      b.textContent = label;
      Object.assign(b.style, pos);
      const set = (v) => { if (hold) { Input[hold] = v; Input.sync(); } };
      b.addEventListener("pointerdown", (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (err) { /* ohne echten Finger nicht möglich */ } set(true); if (press) press(); });
      for (const ev of ["pointerup", "pointercancel"]) b.addEventListener(ev, () => set(false));
      box.append(b);
      this.buttons[id] = b;
    };
    make("jump", "SPRUNG", { left: "1%", bottom: "25%" }, "touchJump");
    make("duck", "DUCKEN", { left: "1%", bottom: "4%" }, "touchDuck");
    make("grenade", "GRANATE", { right: "1%", bottom: "4%" }, null, () => game.throwGrenade());
    const small = { left: "44%", bottom: "4%", width: "12%" }; // der Soldat steht bei etwa 12-18 % der Breite, links davon bleiben die Knöpfe
    make("pause", "II", small, null, () => togglePause());
    make("menu", "MENÜ", { ...small, left: "58%" }, null, () => leaveToMenu());
  },

  // Welche Knöpfe sichtbar sind, hängt vom Spielzustand ab. Wird bei jedem Bild aufgerufen, ändert das DOM aber nur bei Wechsel.
  show(state) {
    if (!this.on || state === this.shown) return;
    this.shown = state;
    const playing = state === "playing", paused = state === "paused";
    const vis = { jump: playing, duck: playing, grenade: playing, pause: playing || paused, menu: paused };
    for (const [id, b] of Object.entries(this.buttons)) b.style.display = vis[id] ? "block" : "none";
    if (this.buttons.pause) this.buttons.pause.textContent = paused ? "WEITER" : "II";
    if (!playing) { Input.touchJump = Input.touchDuck = false; Input.sync(); } // Finger weg, falls der Zustand wechselt
  },
};
TouchUI.init();
