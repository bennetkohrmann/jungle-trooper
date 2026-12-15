// Handy-Bedienung: links Springen/Klettern mit der Granate darüber, rechts Ducken, oben rechts Pause (in der Pause dazu Menü).
// Schießen ist Tippen oder Halten auf dem Spielfeld (siehe input.js). Die Knöpfe liegen in #touch über dem Bildschirm und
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
    // Sprung und Granate sitzen mittig zwischen Bildrand und Soldat (player.x wie in Player.reset), r = halbe Knopfbreite in vmin.
    const mid = (r) => `max(4px, calc((var(--cx) + var(--s) * ${80 + Math.round(CFG.W * 0.1)}) / 2 - ${r}vmin))`;
    make("jump", "SPRUNG", { left: mid(10.4), bottom: "5vh", width: "20.8vmin", fontSize: "3.1vmin" }, "touchJump", () => { Input.tap = true; });
    make("duck", "DUCKEN", { right: "8px", bottom: "5vh", width: "20.8vmin", fontSize: "3.1vmin" }, "touchDuck");
    make("grenade", "GRANATE", { left: mid(8.45), bottom: "calc(7.5vh + 20.8vmin)", width: "16.9vmin", fontSize: "2.6vmin" }, null, () => game.throwGrenade());
    make("pause", "PAUSE", { right: "calc(var(--cx) + var(--s) * 24)", top: "calc(var(--cy) + var(--s) * 6)" }, null, () => togglePause());
    make("menu", "MENÜ", { left: "calc(50% - var(--s) * 57)", top: "60%" }, null, () => leaveToMenu());
    for (const id of ["pause", "menu"]) this.buttons[id].classList.add("flat");
  },

  // Welche Knöpfe sichtbar sind, hängt vom Spielzustand ab. Wird bei jedem Bild aufgerufen, ändert das DOM aber nur bei Wechsel.
  show(state) {
    if (!this.on || state === this.shown) return;
    this.shown = state;
    const playing = state === "playing", paused = state === "paused";
    const vis = { jump: playing, duck: playing, grenade: playing, pause: playing || paused, menu: paused };
    for (const [id, b] of Object.entries(this.buttons)) b.style.display = vis[id] ? "block" : "none";
    if (this.buttons.pause) this.buttons.pause.textContent = paused ? "WEITER" : "PAUSE";
    if (!playing) { Input.touchJump = Input.touchDuck = false; Input.sync(); } // Finger weg, falls der Zustand wechselt
  },
};
TouchUI.init();
