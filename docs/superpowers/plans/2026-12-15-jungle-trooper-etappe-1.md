# Jungle Trooper Etappe 1 (Läufer) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ein spielbarer Endlos-Läufer: Soldat in einem Parallax-Dschungel springt, duckt, schießt per Maus auf Fledermäuse und Schlangen, hat 3 Herzen, Game Over und gespeicherte Highscore.

**Architecture:** Normale `<script>`-Dateien (keine ES-Module, damit Doppelklick auf `index.html` geht), ein Canvas mit interner Auflösung 480x270. Reine Logik liegt getrennt in `logic.js` und `save.js` und wird von `tests.html` geprüft. `game.js` hält Zustand und Schleife und stellt `window.game` zum Prüfen bereit.

**Tech Stack:** JavaScript, Canvas 2D, `localStorage`. Keine Bibliotheken, keine Download-Assets.

**Spec:** `../specs/2026-12-15-jungle-trooper-design.md` (Etappe 1)

## Global Constraints

- Interne Auflösung 480 x 270, ganzzahlig hochskaliert, `image-rendering: pixelated`, Vollbild mit Taste F.
- Keine Module, keine Bibliotheken, keine heruntergeladenen Grafiken oder Sounds. Alle Grafik im Code gemalt, bunter 16-Bit-Look.
- Tasten: Leertaste springt, S oder Pfeil runter duckt, linke Maustaste schießt, P pausiert. (Klettern und Ton kommen später.)
- 3 Herzen. Schießen unbegrenzt, 0.25 s Pause zwischen Schüssen.
- Alle Texte im Spiel deutsch, außer dem Namen "Jungle Trooper".
- Arbeitsordner: `Handyspiele/jungle-trooper/`. Vorschau: `http://localhost:8123/jungle-trooper/` (Server `spiele` aus `02_Apps/.claude/launch.json`).

## Review Focus

- Maus noch nie bewegt oder außerhalb des Canvas: Schuss geht nach rechts.
- Fenster nicht im 16:9-Format oder sehr klein: Bild bleibt scharf und zentriert, Skalierung mindestens 1.
- Tab war im Hintergrund oder ruckelt: ein einzelner Zeitschritt wird auf 0.05 s begrenzt, nichts fliegt durch Gegner.
- `localStorage` fehlt, ist gesperrt oder enthält Müll: Spiel läuft, Highscore ist 0.
- Neustart nach Game Over: Herzen, Punkte, Gegner und Schüsse sind zurückgesetzt, Highscore bleibt.

## Dateien

| Datei | Aufgabe |
|---|---|
| `index.html` | Canvas, Skalierung, lädt alle Skripte in dieser Reihenfolge |
| `js/config.js` | Konstanten (`CFG`) |
| `js/logic.js` | Reine Funktionen: Kollision, Schwierigkeit, Punkte, Zielrichtung |
| `js/save.js` | Highscore lesen und schreiben |
| `js/sprites.js` | Pixel-Daten und `drawSprite` |
| `js/world.js` | Parallax-Hintergrund und Boden |
| `js/input.js` | Tastatur und Maus |
| `js/entities.js` | Spieler, Schüsse, Fledermaus, Schlange |
| `js/game.js` | Zustand, Schleife, Oberfläche, `window.game` |
| `tests.html` | Behauptungen für `logic.js` und `save.js` |

### Task 1: Gerüst, Konstanten und reine Logik

**Files:** Create `index.html`, `js/config.js`, `js/logic.js`, `js/save.js`, `tests.html`.

**Interfaces:**
- Produces: `CFG = { W:480, H:270, GROUND_Y:220, GRAVITY:1400, JUMP_V:-440, FIRE_COOLDOWN:0.25, BULLET_SPEED:420, HEARTS:3, INVULN:1.2, MAX_DT:0.05 }`
- Produces: `rectsOverlap(a, b) -> boolean` mit `{x,y,w,h}`; Rechtecke, die sich nur berühren, überlappen nicht.
- Produces: `difficulty(distance) -> { speed, spawnInterval, batChance }`. `distance` in Pixeln. `speed = min(320, 140 + distance * 0.01)` px/s, `spawnInterval = max(0.8, 2.2 - distance * 0.0001)` s, `batChance = min(0.6, 0.3 + distance * 0.00001)`.
- Produces: `calcScore(distance, kills) -> integer` = `floor(distance / 10) + kills * 25`.
- Produces: `aimVector(from, to) -> {x, y}` Einheitsvektor; sind beide Punkte gleich oder fehlt `to`, ist das Ergebnis `{x:1, y:0}`.
- Produces: `loadHighscore(store) -> number` und `saveHighscore(store, score) -> number` (speichert nur, wenn höher, gibt die Bestmarke zurück). `store` hat `getItem`/`setItem` oder ist `null`; Fehler und ungültige Werte ergeben 0. Schlüssel: `"jungleTrooper.highscore"`.

- [ ] **Step 1:** `tests.html` mit einer Hilfsfunktion `eq(name, actual, expected)`, die grün/rot ausgibt, und Fällen: `rectsOverlap` (überlappend, nur berührend = false, getrennt); `difficulty(0)` = speed 140, spawnInterval 2.2, batChance 0.3; `difficulty(1e6)` = speed 320, spawnInterval 0.8, batChance 0.6; `calcScore(105, 2)` = 60; `aimVector({x:0,y:0},{x:0,y:5})` = `{x:0,y:1}`; `aimVector(p,p)` und `aimVector(p,undefined)` = `{x:1,y:0}`; `loadHighscore(null)` = 0, mit Store `"abc"` = 0, mit `"120"` = 120; `saveHighscore` mit niedrigerem Wert lässt 120 stehen, mit 200 speichert und gibt 200 zurück; ein Store, dessen `setItem` wirft, bricht nicht ab.
- [ ] **Step 2:** `tests.html` im Browser öffnen (`http://localhost:8123/jungle-trooper/tests.html`). Erwartet: Fehler, weil Funktionen fehlen.
- [ ] **Step 3:** `config.js`, `logic.js`, `save.js` mit den obigen Signaturen schreiben; `index.html` mit Canvas (`id="screen"`, Breite 480, Höhe 270), schwarzem Hintergrund, zentriertem Canvas und Skripten in der Tabellenreihenfolge anlegen, `tests.html` lädt `config.js`, `logic.js`, `save.js`.
- [ ] **Step 4:** `tests.html` neu laden. Erwartet: alle Zeilen grün, Seitentext endet mit "Alle Tests bestanden".

### Task 2: Pixelgrafik und Dschungel-Hintergrund

**Files:** Create `js/sprites.js`, `js/world.js`; modify `index.html` (Skalierungsskript).

**Interfaces:**
- Produces: `drawSprite(ctx, sprite, x, y, flip)` zeichnet ein Sprite (Array von Zeichenketten plus Palette) pixelgenau, `flip` spiegelt waagrecht.
- Produces: `SPRITES = { soldier: { run: [4 Bilder], jump, duck }, bat: [2], snake: [2], bullet, heart }`; jedes Sprite hat `w`, `h`. Soldat 16x24 (Duck 16x16), grüner Helm, Tarnjacke, Gewehr. Fledermaus 16x10, Schlange 16x8, Herz 9x8.
- Produces: `drawWorld(ctx, scroll)` zeichnet Himmel mit Farbverlauf (Streifen), ferne Berge, mittlere Bäume, nahe Büsche und den Boden bei `CFG.GROUND_Y`. Ebenen verschieben sich mit den Faktoren 0.1, 0.3, 0.6, 1.0 von `scroll` (Pixel) und wiederholen sich nahtlos.

- [ ] **Step 1:** Sprites als Palette plus Zeichenketten schreiben, `drawSprite` und `drawWorld` implementieren. Skalierung in `index.html`: ganzzahliger Faktor `max(1, floor(min(innerWidth/480, innerHeight/270)))` per CSS-Größe, bei `resize` neu gesetzt; Taste F schaltet Vollbild.
- [ ] **Step 2:** Prüfen im eingebauten Browser: Seite laden, `read_console_messages` zeigt keine Fehler. Ein Probeaufruf in der Konsole zeichnet Welt und Soldat. Ein Screenshot, danach Look beurteilen und Farben nachschärfen, bis er nach buntem 16-Bit aussieht (Himmelverlauf, vier erkennbare Tiefenebenen).
- [ ] **Step 3:** Prüfen: Fenstergröße 700x400 und 1920x1080 ergeben ganzzahlige Skalierung und zentriertes Bild; bei 300x200 Skalierung 1.

### Task 3: Eingabe, Spieler und Spielschleife

**Files:** Create `js/input.js`, `js/entities.js` (Player), `js/game.js`; modify `index.html` (Skripte).

**Interfaces:**
- Produces: `Input = { jump, duck, fire, aim:{x,y} }` mit `aim` in Spielkoordinaten (480x270, aus Mausposition und Skalierung berechnet; vor der ersten Mausbewegung `null`).
- Produces: `Player` mit `x=60`, `y`, `vy`, `onGround`, `ducking`, `w=16`, `h=24` (geduckt 16), `hearts`, `invuln`, `update(dt, input)`, `hitbox() -> {x,y,w,h}`.
- Produces: `game = { state:'menu'|'playing'|'gameover'|'paused', score, highscore, hearts, distance, kills, player, enemies:[], bullets:[], step(dt), start() }` als `window.game`.
- Consumes: `CFG`, `difficulty`, `calcScore`, `drawWorld`, `drawSprite`, `SPRITES`.

- [ ] **Step 1:** `Input` registriert Tasten (Leertaste, S, Pfeil runter, P) und Maus (Position, linke Taste) auf dem Canvas.
- [ ] **Step 2:** `Player.update` setzt Sprung (nur am Boden, `vy = CFG.JUMP_V`), Schwerkraft, Landung bei `GROUND_Y` und Ducken (nur am Boden, Höhe 16). `game.step(dt)` klemmt `dt` auf `CFG.MAX_DT`, erhöht `distance` um `speed * dt` (`speed` aus `difficulty`), scrollt die Welt.
- [ ] **Step 3:** Schleife mit `requestAnimationFrame` und echter Zeit, zeichnet Welt, Spieler (Animation: Laufbild wechselt alle 0.1 s, Sprung- und Duck-Bild), Menü-Text "Jungle Trooper, Leertaste zum Starten". Taste P wechselt `playing` und `paused`.
- [ ] **Step 4:** Prüfen per `javascript_tool`: `game.start(); game.step(0.016)` mehrfach. Erwartet: `game.distance` wächst, Sprung (`game.player.vy = CFG.JUMP_V` über Eingabe) steigt und landet bei `y` = `GROUND_Y - h`; `game.step(5)` verschiebt höchstens um `0.05 * speed`. Screenshot einmal.

### Task 4: Schießen mit Maus

**Files:** Modify `js/entities.js`, `js/game.js`.

**Interfaces:**
- Produces: `Bullet { x, y, vx, vy, w:4, h:2, dead }`, `update(dt)`; stirbt außerhalb des Bildes.
- Produces: `game.fire()` erzeugt einen Schuss an der Gewehrspitze des Soldaten in Richtung `aimVector(gunPos, Input.aim)`; ohne `Input.aim` nach rechts. Höchstens ein Schuss pro `CFG.FIRE_COOLDOWN`.
- Consumes: `aimVector`, `Input`.

- [ ] **Step 1:** In `game.step`: gedrückte linke Maustaste ruft `fire` auf, Cooldown wird mit `dt` heruntergezählt. Schüsse zeichnen (kleiner gelber Balken, in Flugrichtung gedreht oder als Punkt).
- [ ] **Step 2:** Prüfen per `javascript_tool`: `game.start(); game.fire()` zweimal ohne `step` dazwischen ergibt `game.bullets.length === 1`; nach `game.step(0.3)` und erneutem `fire()` sind es 2. Ohne `Input.aim` hat der Schuss `vx > 0` und `vy === 0`; mit `Input.aim` genau über dem Soldaten hat er `vx ≈ 0` und `vy < 0`. Schüsse außerhalb des Bildes sind nach genug `step` entfernt.

### Task 5: Fledermaus, Schlange, Treffer und Punkte

**Files:** Modify `js/entities.js`, `js/game.js`.

**Interfaces:**
- Produces: `Bat { type:'bat', x, y, w:16, h:10 }` fliegt von rechts mit Wellenbewegung (Höhe 100 bis 170) und `speed + 40` px/s nach links; `Snake { type:'snake', x, y, w:16, h:8 }` am Boden mit `speed` px/s nach links.
- Produces: `game.spawn(type, x)` und automatischer Spawner: alle `difficulty(distance).spawnInterval` Sekunden ein Gegner rechts außerhalb des Bildes, Fledermaus mit Wahrscheinlichkeit `batChance`, sonst Schlange.
- Consumes: `rectsOverlap`, `calcScore`, `Player.hitbox`.

- [ ] **Step 1:** Gegner bewegen, zeichnen (Flügelschlag und Kriechbild), außerhalb links entfernen.
- [ ] **Step 2:** Kollision Schuss gegen Gegner: beide `dead`, `kills += 1`. Kollision Spieler gegen Gegner (nur wenn `invuln <= 0`): Gegner `dead`, `hearts -= 1`, `invuln = CFG.INVULN` (Spieler blinkt). `hearts <= 0` setzt `state = 'gameover'`.
- [ ] **Step 3:** Prüfen per `javascript_tool`: `game.start(); game.spawn('snake', 70)` auf dem Soldaten ergibt nach `game.step(0.016)` `game.hearts === 2` und `invuln > 0`; ein zweiter Gegner direkt danach ändert die Herzen nicht; nach `game.step(1.3)` und weiterem Gegner `hearts === 1`. `game.spawn('bat', 300)` plus Schuss darauf ergibt `kills === 1` und der Gegner ist weg. `game.score` entspricht `calcScore(distance, kills)`.

### Task 6: Oberfläche, Game Over, Highscore

**Files:** Modify `js/game.js`; create `README.md`.

**Interfaces:**
- Consumes: `loadHighscore`, `saveHighscore`, `SPRITES.heart`.

- [ ] **Step 1:** Anzeige im Spiel: Herzen oben links, Punkte oben rechts, Highscore darunter. `gameover`: Text "Game Over", Punkte, "Neuer Highscore!" falls gebrochen, "Leertaste für Neustart". `game.start()` setzt Herzen (3), Punkte, Strecke, Kills, Gegner, Schüsse, Spieler und Spawn-Zeit zurück. Highscore wird beim Wechsel zu `gameover` über `saveHighscore(localStorage, score)` gespeichert (mit `try`, falls `localStorage` nicht verfügbar ist) und beim Start über `loadHighscore` geladen.
- [ ] **Step 2:** Prüfen per `javascript_tool`: Herzen auf 0 bringen ergibt `state === 'gameover'` und `localStorage["jungleTrooper.highscore"]` gleich dem Spielstand; `game.start()` danach setzt `hearts === 3`, `score === 0`, leere Listen, `highscore` bleibt. Mit zerstörtem Eintrag (`localStorage.setItem(..., "xyz")`) lädt das Spiel ohne Fehler und `highscore === 0`.
- [ ] **Step 3:** `README.md`: ein Absatz (Was ist das, Start per Doppelklick auf `index.html`, Steuerung, Tests unter `tests.html`). Ein Gesamt-Screenshot im Spiel, danach `read_console_messages` ohne Fehler. Ergebnis in der Vault-Notiz `01-Projects/Jungle Trooper.md` unter "Stand" festhalten.
