# Jungle Trooper Etappe 2 (Zwei Wege) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (Bennet hat "Native" gewählt). Steps use checkbox (`- [ ]`) syntax.

**Goal:** Zweiter Laufweg in den Baumkronen mit Leitern und Lianen, dazu Spinne, Affe mit Kokosnüssen, gegnerische Soldaten und die Extras Herz, Schild, Granate. Alles im Endlos-Modus spielbar.

**Architecture:** Das Spiel bleibt reines JavaScript mit Canvas und normalen `<script>`-Dateien. Neue Welt-Objekte (Plattform, Leiter, Liane, Pickup, Projektil) leben als Listen in `window.game`, scrollen mit `speed * K` nach links und werden in `game.tick` aktualisiert. Ein "Abschnitt" (Plattform + Zugang + Inhalt) wird vom Spawner zufällig erzeugt. Neue Figuren bekommen zuerst gemalte Platzhalter (`Pix`/`gridSprite`), Gemini-PNGs ersetzen sie später über denselben Lader wie in Etappe 1.

**Tech Stack:** Canvas 2D, Browser-Konsole für Prüfungen (`tests/game-checks.js`), keine Abhängigkeiten.

**Spec:** `docs/superpowers/specs/2026-12-15-jungle-trooper-design.md` (Etappe 2 dort: "Leitern, Lianen, Wolken und Baumkronen, Affe, Spinne, gegnerische Soldaten, Herz, Schild, Granate").

## Global Constraints

- Bild 640x360, `CFG.GROUND_Y = 300`; Tempo-Werte in "alten Einheiten", auf dem Bild mit `K = 4/3` multipliziert (`x -= speed * K * dt`, `speed` = `difficulty(distance).speed`).
- Klassische `<script>`-Tags, keine Module; neue Dateien nur falls nötig, sonst in `entities.js`/`game.js`. Skript-Reihenfolge in `index.html` bleibt: config, logic, save, assets/manifest, sprites, world, input, entities, game.
- Gegner-Schnittstelle: `x, y, w, h, dead, update(dt, speed, game), hitbox(), draw(ctx)`. Treffer-Rechtecke prozentual zur Spritegröße (damit Gemini-PNGs ohne Codeänderung passen).
- Steuerung: Springen Leertaste/W/Pfeil hoch, Ducken S/Pfeil runter, Schießen linke Maustaste (2 s Pause), Granate G oder rechte Maustaste.
- `game.start()` muss jede neue Liste und jeden neuen Zustand zurücksetzen.
- Jede Prüfung hat einen Namen und liefert `true` oder den falschen Wert (`eq` in `tests/game-checks.js`); neue Prüfungen in `gameChecks.etappe2()`.
- Alle Texte im Spiel auf Deutsch; keine Download-Grafiken.
- **Prüfablauf:** Server `spiele` (launch.json, Port 8123) starten, im Browser `http://localhost:8123/jungle-trooper/index.html?v=<n>` laden (n hochzählen). Der Browser cached Skripte: vor dem Test jede geänderte Datei mit `fetch(url, {cache:"reload"})` neu holen, dann `tests/game-checks.js` per Script-Tag nachladen und `gameChecks.etappe1()` + `gameChecks.etappe2()` + `gameChecks.highscore()` ausführen. Erwartet: alle Werte `true`. Test-Hilfen: `game.spawnCd = 1e9; game.segCd = 1e9; game.pickupCd = 1e9` schalten den Zufall ab; `game.hearts = 999` verhindert Game Over; `game.step(dt)` begrenzt dt auf 0.05, darum in Schleifen aufrufen. `Input.jump/duck` danach wieder auf `false` setzen.
- Server am Ende mit `preview_stop` beenden.

## Review Focus

- Nach dem Klettern bei **höchstem Tempo** (`game.distance` groß) liegt noch Plattform unter dem Spieler (Task 3).
- Läuft die Plattform unter dem Spieler weg, fällt er auf den Boden und landet dort (Task 1).
- Sprungtaste neben einer Leiter klettert nur am Boden, in der Luft springt sie nicht um (Task 2).
- Neustart (Game Over, dann Leertaste) mitten in Klettern, mit Schild, Projektilen und Pickups in der Luft startet sauber (Task 6).
- Kokosnuss/Soldatenschuss bei Ruckler (`dt` 0.05) fliegt nicht durch den Spieler oder wird unfair aus dem Nichts erzeugt (Task 4/5: nur Projektile mit Ziel im Bild, Teilschritte laufen schon in `step`).

---

### Task 1: Plattformen (Baumkronen/Wolken) und Boden-Logik

**Files:**
- Modify: `js/config.js` (`CANOPY_Y: 170`), `js/entities.js` (`Platform`, `Player.update`), `js/game.js` (`platforms`, `tick`, `draw`, `start`), `tests/game-checks.js`

**Interfaces:**
- Produces: `class Platform { constructor(x, w, kind = "branch" /* | "cloud" */); x, y (= CFG.CANOPY_Y), w, h, kind, dead; update(dt, speed); draw(ctx) }`; `game.platforms: Platform[]`; `Player.update(dt, input, platforms = [])`; `Player.floorBelow(platforms): number` (Oberkante der höchsten Plattform unter/auf den Füßen im Bereich `x+10 .. x+30`, sonst `CFG.GROUND_Y`).

- [ ] **Step 1: Failing tests** in `gameChecks.etappe2()` (neue Methode, gleicher Aufbau wie `etappe1`, `run`/`eq`):
  - `"Plattform: Spieler landet oben"`: `game.start(); game.enemies=[]; game.spawnCd=1e9; game.platforms=[new Platform(40,600)]; game.player.feet=120; game.player.onGround=false; game.player.vy=0;` 40 × `game.step(0.016)` → `[player.onGround, player.feet] = [true, CFG.CANOPY_Y]`.
  - `"Plattform: wegscrollen laesst Spieler fallen"`: Plattform `new Platform(20,120)`, Spieler darauf (`feet = CANOPY_Y, onGround = true`); erst `game.step(0.016)` → `onGround` true; dann `game.platforms[0].x = -200` und `game.step(0.016)` → `onGround` false; nach weiteren 60 Schritten `[onGround, feet] = [true, CFG.GROUND_Y]`.
  - `"Plattform: von unten springt man hindurch"`: Plattform `new Platform(40,600)` mit `y = 250` gesetzt, Spieler `feet=280, vy=-300, onGround=false` → nach `game.step(0.016)` `feet < 280` und `onGround === false`.
- [ ] **Step 2: Run** (Prüfablauf) → Expected: FAIL (`Platform is not defined`).
- [ ] **Step 3: Implement.** `Platform`: `h = 26`, `update(dt, speed)` → `x -= speed*K*dt`, `dead` wenn `x + w < -20`; `draw`: Ast (`kind "branch"`: brauner Streifen 6 px mit Laubklumpen darunter, Farben zur dunklen Dschungelwelt passend) oder Wolke (`"cloud"`: helle, weiche Pixelklumpen). Standard-Variante: Ast. `Player.update(dt, input, platforms)`: am Boden prüft jeden Schritt `floorBelow`; liegt der Boden tiefer als die Füße (+0.5), wird `onGround=false` (fällt, `vy=0`). In der Luft: bei `vy >= 0` gilt `floor = floorBelow(...)` (nur Plattformen, deren Oberkante auf oder unter den alten Füßen liegt), landet wenn `neueFüße >= floor`; bei `vy < 0` keine Plattform-Kollision. `game.tick` ruft `platforms.forEach(update)`, filtert `dead`, übergibt `platforms` an `player.update`; `draw` zeichnet Plattformen nach `drawWorld`, vor den Gegnern; `start()` leert `platforms`.
- [ ] **Step 4: Run** → Expected: alle drei neuen Prüfungen `true`, `etappe1` unverändert `true`.
- [ ] **Step 5: Commit** entfällt (kein git-Repo); Ledger-Zeile genügt.

### Task 2: Leiter und Liane (Klettern)

**Files:**
- Modify: `js/config.js` (`CLIMB_SPEED: 300`), `js/entities.js` (`Ladder`, `Vine`, `Player.startClimb`, Klettern in `Player.update`), `js/game.js` (`ladders`, `vines`, Auslösung in `tick`, `draw`, `start`), `tests/game-checks.js`

**Interfaces:**
- Consumes: `Platform`, `CFG.CANOPY_Y`.
- Produces: `class Ladder { constructor(x); x, y = CANOPY_Y, w = 14, h = GROUND_Y - CANOPY_Y, dead; update(dt, speed); zone(); draw(ctx) }`; `class Vine { constructor(x); x, w = 10, bottom = GROUND_Y - 85; dead; update; zone(); draw }` (Zone: Rechteck, `Vine` von `y = 0` bis `bottom`); `game.ladders`, `game.vines`; `Player.climbing: object|null`, `Player.startClimb(anchor)`: setzt `climbing = anchor`, `onGround = false`, `vy = 0`; während Klettern: `feet -= CLIMB_SPEED*dt`, Anker folgt dem Spieler (`anchor.x` mittig zum Spieler, kein Scrollen), bei `feet <= CANOPY_Y`: `feet = CANOPY_Y`, `onGround = true`, `climbing = null`, `anchor.dead = true`; Sprung/Ducken-Eingaben werden beim Klettern ignoriert.

- [ ] **Step 1: Failing tests:**
  - `"Leiter: Sprungtaste am Boden klettert"`: `game.start()` (Zufall aus, `enemies=[]`), `game.platforms=[new Platform(60,700)]`, `game.ladders=[new Ladder(game.player.x+10)]`, `Input.jump=true`, `game.step(0.016)` → `game.player.climbing` truthy und `vy === 0`; danach `Input.jump=false`, 30 × Schritt → `[onGround, feet] = [true, CFG.CANOPY_Y]`.
  - `"Ohne Leiter springt die Taste normal"`: ohne Leiter, `Input.jump=true`, Schritt → `player.vy < 0` und `climbing === null`.
  - `"Liane: Sprung in die Liane greift zu"`: `game.vines=[new Vine(game.player.x+10)]`, Plattform wie oben, Spieler `feet=240, onGround=false, vy=-100` → nach einem Schritt `climbing` truthy; nach 30 weiteren Schritten oben auf `CANOPY_Y`.
  - `"Leiter: in der Luft keine Umwandlung"`: Leiter am Spieler, Spieler in der Luft (`onGround=false, feet=250`), `Input.jump=true` → nach einem Schritt `climbing === null`.
- [ ] **Step 2: Run** → Expected: FAIL.
- [ ] **Step 3: Implement.** In `tick`: Leiter greift, wenn `player.onGround && !player.climbing && Input.jump && !jumpLock` und `rectsOverlap(player.hitbox(), ladder.zone())` → `player.startClimb(ladder)` und `jumpLock = true` (kein Sprung im selben Schritt; Reihenfolge: Klettern prüfen **vor** `player.update`); Liane greift, wenn `!player.onGround && !player.climbing && player.feet > CFG.CANOPY_Y + 20` und `hitbox` überlappt `vine.zone()`. Leitern/Lianen scrollen mit `update(dt, speed)`, nur nicht während sie als `climbing` am Spieler hängen. Während des Kletterns kein Schießen-Cooldown-Eingriff; Spieler bleibt treffbar. Zeichnen: Leiter (zwei Holme, Sprossen), Liane (grüne Kurve mit Blättern, hinter der Plattform), Spieler klettert mit Sprung-Bild. `start()` setzt `ladders`, `vines` zurück.
- [ ] **Step 4: Run** → Expected: alle `true`.

### Task 3: Abschnitte (Plattform + Zugang) im Endlos-Spawner

**Files:**
- Modify: `js/game.js` (`spawnSegment`, `segCd`, `tick`, `start`), `tests/game-checks.js`

**Interfaces:**
- Consumes: `Platform`, `Ladder`, `Vine`, `Bat(x, baseY, amp)`.
- Produces: `game.segCd`; `game.spawnSegment(x, opts = {})` → Rückgabe `{ platform, access }` mit `opts.access = "ladder" | "vine"` (Standard zufällig), `opts.kind = "branch" | "cloud"` (Standard 80 % Ast, 20 % Wolke). Geometrie: `platform.w = 520 + Math.random()*200`; Leiter bei `platform.x + 6`; Liane bei `platform.x + 40`. Der Spawner erzeugt einen Abschnitt bei `segCd <= 0`, `distance > 400` und wenn keine Plattform mehr rechts von `CFG.W - 120` reicht; danach `segCd = 9 + Math.random()*5`. Ein Abschnitt kann zusätzlich eine Fledermaus in der Baumkronen-Bahn tragen (`new Bat(platform.x + platform.w*0.7, CFG.CANOPY_Y - 76, 4)`, 30 %).

- [ ] **Step 1: Failing tests:**
  - `"Abschnitt: Plattform plus genau ein Zugang"`: `game.start(); const s = game.spawnSegment(700, {access:"ladder"})` → `s.platform.x === 700`, `s.platform.w` zwischen 520 und 720, `game.platforms.length === 1`, `game.ladders.length === 1 && game.vines.length === 0`; mit `{access:"vine"}` umgekehrt.
  - `"Abschnitt: Aufstieg bei Hoechsttempo bleibt oben"` (Review Focus 1): `game.start(); game.enemies=[]; game.spawnCd=1e9; game.segCd=1e9; game.distance = 40000;` (Tempo 320); `game.spawnSegment(CFG.W, {access:"ladder"})` ohne Bat; `Input.jump=true`, Schleife bis `player.climbing` (max 200 Schritte à 0.016), dann `Input.jump=false`, 40 Schritte → `[onGround, feet] = [true, CFG.CANOPY_Y]` und danach noch 30 Schritte `onGround` true. Das Gleiche mit `{access:"vine"}` (Spieler vorher springen: `Input.jump=true` einen Schritt, dann `false`, bis `climbing`). Fällt: Plattformlänge erhöhen.
  - `"Spawner erzeugt Abschnitte im Dauerlauf"`: `game.start(); game.hearts=999; game.distance=500;` 3000 Schritte à 0.016 ohne Eingabe; es gab mindestens einen Abschnitt (`game.platformsSeen >= 1`, Zähler in `spawnSegment` hochzählen, in `start()` auf 0).
- [ ] **Step 2: Run** → Expected: FAIL.
- [ ] **Step 3: Implement** wie in Interfaces; Zufall nur über `Math.random`. `start()` setzt `segCd = 4`, `platformsSeen = 0`.
- [ ] **Step 4: Run** → Expected: alle `true`. Dann im Browser-Screenshot (1280x720 nicht nötig, normale Vorschau) einen Abschnitt mit Leiter und einen mit Liane ansehen: `game.state="paused"` nach `spawnSegment(300)` und `game.draw()`; Aussehen prüfen (Plattform erkennbar, Leiter ragt von Boden bis Plattform).

### Task 4: Spinne, Affe, Kokosnuss (Projektile) und `hurt()`

**Files:**
- Modify: `js/sprites.js` (Platzhalter `spider[2]`, `monkey[2]`, `coconut`), `js/entities.js` (`Spider`, `Monkey`, `Projectile`), `js/logic.js` (`pickEnemyType`), `js/game.js` (`projectiles`, `hurt()`, Spawn-Erweiterung, Kollisionen), `tests/game-checks.js`

**Interfaces:**
- Consumes: `Platform`, `Bat`, `aimVector`, `CFG.GRAVITY`.
- Produces:
  - `class Spider { constructor(x, floorY) }`: hängt am Faden von `y = 0`; `bottom = floorY - 46 - 50 * (0.5 + 0.5 * Math.sin(t * 2.2))`; `y = bottom - h`; `x -= speed*K*dt` (gleiches Tempo wie die Welt); Treffer-Rechteck `{x+0.15w, y+0.1h, 0.7w, 0.8h}`; `draw` zeichnet Faden (Linie von `y=0`) und Sprite.
  - `class Monkey { constructor(platform, offsetX) }`: sitzt auf `platform` (`x = platform.x + offsetX`, `y = CANOPY_Y - h`), `dead` wenn Plattform `dead`; `cd = 2.2`; wirft in `update(dt, speed, game)`: wenn `cd <= 0` und `x < CFG.W - 30` und `x > game.player.x + 60`: `game.projectiles.push(new Projectile(...))` mit `kind:"coconut"`, Flugzeit 0.9 s zum Spieler-Mittelpunkt (`vx = (tx-x)/T`, `vy = (ty-y - 0.5*g*T*T)/T`, `g = 900`), dann `cd = 2.2`.
  - `class Projectile { constructor(x, y, vx, vy, g, kind) }`: `w = h = 10` (`"coconut"`) bzw. 6 (`"bullet"`), `update(dt)` mit Gravitation `g`, `dead` bei `y > CFG.GROUND_Y`, `x < -20`, `x > W + 20`; `hitbox()` = eigenes Rechteck; `draw(ctx)`.
  - `game.projectiles`, `game.hurt()` (ersetzt den Inline-Schaden: `hearts--`, `invuln = INVULN`, Game Over bei 0 — gilt für Gegnerkontakt **und** Projektile; Kontakt-Gegner werden weiter `dead`), Spielerschüsse zerstören `Projectile` (ohne `kills`).
  - `pickEnemyType(distance, rnd = Math.random)` in `logic.js` → `"snake" | "bat" | "spider" | "soldier"`: erst `distance >= 1500` und `rnd() < 0.2` → `"soldier"`; dann `distance >= 600` und `rnd() < 0.2` → `"spider"`; sonst wie bisher `rnd() < difficulty(distance).batChance ? "bat" : "snake"`. Der Boden-Spawner nutzt es; `spawn(type, x, y)` kennt `"spider"` (`new Spider(x, CFG.GROUND_Y)`); `"soldier"` kommt in Task 5 (bis dahin als `"snake"` behandeln).
  - Abschnitte tragen mit 50 % einen `Monkey(platform, platform.w * 0.65)` und mit 30 % eine Spinne in der Baumkronen-Bahn (`new Spider(platform.x + platform.w*0.35, CFG.CANOPY_Y)`).

- [ ] **Step 1: Failing tests:**
  - `"Spinne unten trifft Stehende"` und `"Spinne unten verfehlt Duckende"`: `game.start(); enemies=[]`; `const sp = new Spider(game.player.x + 4, CFG.GROUND_Y); sp.t = 3*Math.PI/2/2.2;` (tiefster Punkt) `game.enemies.push(sp)`; stehend: Schritt → `hearts === CFG.HEARTS - 1`; geduckt (`Input.duck=true`, danach `false`): `hearts === CFG.HEARTS`.
  - `"Spinne in der Baumkrone: Duck-Hoehe"`: Spieler auf Plattform (`feet = CANOPY_Y, onGround = true`), `Spider(..., CFG.CANOPY_Y)` am tiefsten: stehend getroffen, geduckt nicht.
  - `"Affe wirft Kokosnuss"`: Plattform `new Platform(300,500)`, `const m = new Monkey(plat, 100); m.cd = 0; game.enemies=[m]; game.platforms=[plat]` → Schritt → `game.projectiles.length === 1`, `kind === "coconut"`, `vx < 0`.
  - `"Kokosnuss trifft Spieler"`: `Projectile` mit Spielermitte, `vx=vy=g=0` → Schritt → `hearts === CFG.HEARTS - 1`; Projektil `dead`.
  - `"Schuss zerstoert Kokosnuss ohne Abschuss"`: Projektil und `Bullet` am selben Ort → nach Schritt Projektil `dead`, `kills === 0`.
  - `"Spawn-Auswahl"`: `pickEnemyType(0, () => 0.5)` ist `"snake"` oder `"bat"` (nie spider/soldier); `pickEnemyType(600, () => 0.1) === "spider"`; `pickEnemyType(1500, () => 0.1) === "soldier"`; `pickEnemyType(1500, () => 0.5)` weder spider noch soldier.
- [ ] **Step 2: Run** → Expected: FAIL.
- [ ] **Step 3: Implement** wie in Interfaces. Platzhalter-Sprites: Spinne ~28x24 (dunkler runder Körper, 8 Beine, rote Augen, 2 Beinstellungen), Affe ~34x38 (braun, hellere Gesichtsmaske, Arm hebt Kokosnuss, 2 Bilder), Kokosnuss braun mit hellen Punkten. `start()` setzt `projectiles` zurück.
- [ ] **Step 4: Run** → Expected: alle `true`; bestehende Prüfungen (`Herzen 0 -> gameover` usw.) bleiben `true`.

### Task 5: Gegnerischer Soldat (Boden) mit Schuss

**Files:**
- Modify: `js/sprites.js` (Platzhalter `enemy[4]` Lauf + `enemyShot`), `js/entities.js` (`EnemySoldier`), `js/game.js` (`spawn`, Trefferpunkte `hp`), `tests/game-checks.js`

**Interfaces:**
- Consumes: `Projectile(x, y, vx, vy, g, "bullet")`, `aimVector`, `game.hurt()`.
- Produces: `class EnemySoldier { constructor(x) }`: `hp = 2`, steht am Boden (`y = GROUND_Y - h`), `x -= (speed + 10)*K*dt`; `shootCd = 1.0`; schießt in `update(dt, speed, game)`, wenn `x < CFG.W - 40` und `x > game.player.x + 80` und `shootCd <= 0`: Projektil von der Mündung (links vorn) Richtung Spielermitte mit Tempo `300 * K`, `g = 0`, dann `shootCd = 2.4`. Spielerschuss: `e.hp = (e.hp ?? 1) - 1; if (e.hp <= 0) { e.dead = true; kills++ }`, Kugel verbraucht (ersetzt das bisherige `b.dead = e.dead = true`). `spawn("soldier", x)` liefert `EnemySoldier`.

- [ ] **Step 1: Failing tests:**
  - `"Soldat schiesst im Bild"`: `const s = new EnemySoldier(450); s.shootCd = 0; game.enemies=[s]` → Schritt → `game.projectiles.some(p => p.kind === "bullet" && p.vx < 0)`.
  - `"Soldat schiesst nicht ausserhalb des Bildes"`: `new EnemySoldier(CFG.W + 100)` mit `shootCd = 0` → nach Schritt keine Projektile.
  - `"Soldat braucht zwei Treffer"`: Soldat bei x=400, zwei `Bullet` nacheinander an seiner Hitbox-Mitte: nach dem ersten `dead === false, kills === 0`, nach dem zweiten `dead === true, kills === 1`.
  - `"Soldatenschuss trifft Spieler"` ist durch `"Kokosnuss trifft Spieler"` (Task 4) abgedeckt; hier zusätzlich: Soldat in Reichweite, `shootCd=0`, Spieler steht → nach 40 Schritten (0.016) `hearts < CFG.HEARTS`.
- [ ] **Step 2: Run** → Expected: FAIL.
- [ ] **Step 3: Implement** wie beschrieben. Platzhalter: Gegner-Soldat in rotbrauner Uniform mit Helm, Gewehr nach links gerichtet (gespiegelt zum Spieler), Größe wie Spieler (~36x56), 4 Laufbilder (einfaches Beinwippen).
- [ ] **Step 4: Run** → Expected: alle `true`.

### Task 6: Extras Herz, Schild, Granate und Neustart-Sauberkeit

**Files:**
- Modify: `js/sprites.js` (Platzhalter `pickup.heart/shield/grenade`), `js/entities.js` (`Pickup`, `Grenade`), `js/game.js` (`pickups`, `grenades`, `pickupCd`, `effects`, `throwGrenade`, `explodeAt`, `hurt` + Schild, HUD, `start`), `js/input.js` (G, rechte Maustaste), `tests/game-checks.js`

**Interfaces:**
- Consumes: `game.hurt()`, `Platform`, `aimVector`.
- Produces: `class Pickup { constructor(kind /* "heart"|"shield"|"grenade" */, x, y) }` (18x18, scrollt mit der Welt, wippt leicht, `hitbox()`); `game.pickups`; `game.grenades` (0..3, Start 0); `Player.shield` (bool, Start `false`); `game.throwGrenade()`: nur bei `grenades > 0` und Spielzustand `playing`; erzeugt `Grenade` (Projektil mit Schwerkraft `900`, Start an der Mündung, Tempo `320*K` in Zielrichtung `aimVector(gun, Input.aim)`), `grenades--`; `Grenade` explodiert beim Bodenkontakt oder Gegnerkontakt → `game.explodeAt(x, y)`: Radius 90: alle Gegner im Radius `dead` (je `kills++`), feindliche `Projectile` im Radius `dead`, `game.effects.push({x,y,t:0})` (kurzer Feuerball 0.3 s, gezeichnet als wachsender Kreis); `hurt()`: bei `player.shield` nur `shield=false`, `invuln = 0.6`, kein Herzverlust. Aufnahme: Herz `hearts = Math.min(CFG.HEARTS, hearts+1)`, Schild `shield = true`, Granate `grenades = Math.min(3, grenades+1)`; Pickup `dead` nach Aufnahme. Spawn: `pickupCd` (Start 10, danach 12–18 s) erzeugt am Boden bei `x = W+20, y = GROUND_Y - 40` ein zufälliges Extra (Herz nur wenn `hearts < CFG.HEARTS`, sonst Schild/Granate); Abschnitte legen mit 50 % ein Extra auf die Plattform (`y = CANOPY_Y - 30`). HUD: unter der Ladeleiste "GRANATEN n  [G]" (Größe 12), Schild als hellblauer Kreis um den Spieler; `start()` setzt `pickups, grenades=0, effects, shield=false, projectiles, ladders, vines, platforms, climbing=null` zurück.

- [ ] **Step 1: Failing tests:**
  - `"Herz-Extra heilt, aber nicht ueber das Maximum"`: `hearts=1` + Herz am Spieler → Schritt → `hearts === 2`, Pickup `dead`; mit `hearts = CFG.HEARTS` bleibt es `CFG.HEARTS`.
  - `"Schild faengt einen Treffer ab"`: Schild-Extra am Spieler, Schritt → `player.shield`; Schlange auf Spieler (`game.spawn("snake", 70)`), Schritt → `[hearts, player.shield] = [CFG.HEARTS, false]`; nach `invuln` (30 Schritte à 0.05 ohne neue Gegner) zweite Schlange → `hearts === CFG.HEARTS - 1`.
  - `"Granate: Vorrat und Wurf"`: `throwGrenade()` bei `grenades=0` → keine Projektile; Granaten-Extra am Spieler aufnehmen → `grenades === 1`; `throwGrenade()` → `grenades === 0` und eine `Grenade` in `game.projectiles`.
  - `"Explosion tötet Gegner im Radius"`: Schlange bei x=300 und Spinne außerhalb (x=600); `game.explodeAt(310, 280)` → Schlange `dead`, Spinne lebt, `kills === 1`; feindliches Projektil im Radius `dead`.
  - `"Neustart setzt Extras zurueck"` (Review Focus 4): Zustand mit Plattform, Leiter, Liane, `player.climbing`, Schild, 2 Granaten, Projektil, Pickup, Effekt füllen, `game.state="playing"; game.start()` → alle Listen leer, `grenades === 0`, `shield === false`, `player.climbing === null`.
- [ ] **Step 2: Run** → Expected: FAIL.
- [ ] **Step 3: Implement.** Input: `keydown` `g` → `game.throwGrenade()`; `canvas` `contextmenu` → `preventDefault`, `mousedown` mit `button === 2` → `game.throwGrenade()`. Platzhalter-Sprites: Herz (vorhandenes `SPRITES.heart` wiederverwenden, Größe 18 über `scale`), Schild (blaue Raute mit Glanz), Granate (olivgrüne Eiform). Menütext um Granate ergänzen: "G oder rechte Maustaste: Granate".
- [ ] **Step 4: Run** → Expected: alle `true`.

### Task 7: Prompts für neue Figuren, Lader, Doku, Abnahme

**Files:**
- Modify: `docs/gemini-prompts.md` (Abschnitte Affe, Spinne, gegnerischer Soldat), `js/sprites.js` (Lader-Regex), `tools/prep_sprites.py` (nur falls Namen/Optionen fehlen), `README.md` (Steuerung: Leiter/Liane/Granate), `docs/screenshot-spiel.png`, Ledger, Vault `01-Projects/Jungle Trooper.md`

**Interfaces:**
- Consumes: alle Platzhalter-Sprites aus Task 4–6.
- Produces: Dateinamen, die der Lader erkennt: `monkey_0/1.png`, `spider_0/1.png`, `enemy_run_0..3.png` (ersetzen `SPRITES.monkey`, `SPRITES.spider`, `SPRITES.enemy`); Prompt-Texte in der Form der bestehenden Einträge (magentafarbener Hintergrund `#FF00FF`, Pixelart, Seitenansicht, dunkle neblige Dschungel-Farbpalette, Affe 2 Bilder mit Kokosnuss in der Hand, Spinne 2 Bilder Beinstellung, Soldat 4 Laufbilder nach links blickend in anderer Uniformfarbe als der Held).

- [ ] **Step 1: Test:** `"Lader kennt neue Figuren"`: Regex-Test auf die Dateinamen `monkey_0.png`, `spider_1.png`, `enemy_run_3.png` und Ablehnung von `enemy_run_4.png`, ausgeführt über eine kleine, aus `sprites.js` exportierte Funktion oder durch Auslesen der Regex (`ASSET_RE`); Expected vorher: FAIL.
- [ ] **Step 2: Implement** Regex-Erweiterung; `SPRITES.monkey/spider/enemy` werden beim Laden ersetzt wie `bat/snake`.
- [ ] **Step 3: Docs:** Prompts, README-Steuerung, kurze Abschnittsliste "Neue Figuren per Gemini" mit `prep_sprites.py`-Befehlen nach dem Muster aus Etappe 1.
- [ ] **Step 4: Gesamtlauf** `etappe1() + etappe2() + highscore()` → alle `true`; Dauerlauf-Smoke: 20 000 Schritte à 0.016 mit `hearts=999` ohne Fehler in der Konsole (`read_console_messages`), dabei `game.platformsSeen`, `kills`, `pickups`-Zähler plausibel (> 0 Abschnitte, Soldaten und Spinnen erscheinen ab ihren Distanzen).
- [ ] **Step 5: Abnahme:** Screenshot 1280x720 per Playwright, der einen Abschnitt mit Spinne/Affe und die Ladeleiste zeigt, als `docs/screenshot-spiel.png`; per `SendUserFile` an Bennet; Ledger und Vault-Notiz ergänzen; Server stoppen; Browser schließen.
