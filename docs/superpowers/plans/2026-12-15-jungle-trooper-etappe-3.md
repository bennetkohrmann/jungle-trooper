# Jungle Trooper Etappe 3 (Bosse, Sprüche, Sound) – Kurzplan

Spec: `../specs/2026-12-15-jungle-trooper-design.md` (Zeilen 41, 47, 64, 68). Ausführung inline, Prüfungen in `tests/game-checks.js` (`etappe3()`) und `tests.html`.

## Entscheidungen (meine, begründet)
- Der Level-Modus kommt erst in Etappe 4. Darum kommen Bosse jetzt im Endlos-Modus: erster Boss bei Strecke 2500, danach 5000 nach jedem besiegten Boss. Reihenfolge Hubschrauber, Gorilla, Panzer, Krokodil, General, Stein-Golem, dann wieder von vorn. `bossKind(n)`.
- "Kleinere Varianten" im Endlos-Modus: Runde 0–5 sind 80 % groß mit weniger Leben, ab Runde 6 voll groß. `bossHp(kind, n)` steigt mit n, gedeckelt bei Faktor 1,6.
- Während ein Boss lebt, entstehen keine normalen Gegner/Abschnitte (Zähler pausieren), Extras kommen weiter.
- Bosse sind normale Einträge in `game.enemies` mit `isBoss`, Schüsse nutzen die vorhandene Trefferlogik. Granate richtet 8 Schaden an, Berührung verletzt nur den Spieler. Besiegt: +500 Punkte (`bossBonus`).
- Sprüche: `speechAllowed(now, last)` höchstens alle 8 s, Sprechblase über dem Spieler + Browser-Stimme (en-US), wenn vorhanden. Auslöser: Start, Boss erscheint, Boss besiegt, 5 Abschüsse in 10 s, Herz, Treffer.
- Ton: WebAudio-Töne aus dem Code (`Sound.play(name)`), startet erst nach der ersten Eingabe, M schaltet stumm (gemerkt in localStorage). Ohne Audio passiert nichts (kein Fehler).
- Boss-Bilder: zunächst im Code gemalt; Dateien `boss_<art>.png` in `assets/` ersetzen sie später.

## Aufgaben
1. Logik (`logic.js`): `bossKind`, `bossHp`, `speechAllowed` + Tests in `tests.html`.
2. Ton und Sprüche (`js/sound.js`): `Sound`, `say`, Sprechblase.
3. Bosse (`js/bosses.js`): `Boss` mit sechs Angriffsmustern, Zeichnung, Lebensleiste.
4. Einbau (`game.js`): Auslöser, Pause der Spawner, Boss-Besiegt, Granate/Berührung, Ton-Haken, Zeichnen.
5. Prüfungen `etappe3()`, Sichtprüfung je Boss, Doku, Vault.

## Ledger
- Aufgaben 1–5 erledigt, Suite 91/91 (`etappe1`+`etappe2`+`etappe3`+`highscore`), `tests.html` ergänzt (bossKind, bossHp, speechAllowed).
- 90.000-Schritt-Dauerlauf mit Zufallseingaben und Boss alle 300 Strecke: kein Fehler, alle sechs Bosse gesehen, 7 besiegt.
- Ruling: Test "Boss kommt ins Bild" prüft nach 70 Schritten (vor dem ersten Angriff), weil das Krokodil sonst schon läuft. Kein Produktcode betroffen.
- Ruling: Punktestand wird in `bossDefeated()` sofort neu berechnet (sonst erst im nächsten Schritt sichtbar).
- Nicht geprüft: Ton und Stimme klingen (Headless-Test prüft nur "kein Fehler"), Kampfgefühl/Balancing (Lebenspunkte, Angriffszeiten) von Hand.
- Bilder: Bosse sind im Code gemalt; Gemini-Dateien `boss_<art>.png` sind noch nicht angebunden (bewusst weggelassen, bis Bilder da sind).

## Nachtrag (Bennet): Änderungen nach dem ersten Test
- Bosse raus aus dem Endlos-Modus, nur noch im Level-Modus (Teil von Etappe 4, schon gebaut): 3 feste Level mit `js/levels/level1-3.js` (nur Daten), `buildEvents` in `logic.js` macht daraus mit festem Startwert immer dieselben Ereignisse. Mini-Boss bei 50 %, End-Boss am Ende; die Strecke steht, solange ein Boss lebt. Uhr bis zum End-Boss, Bestzeit je Level in localStorage, Scheitern = von vorn (mit Game-Over-Bild und 0,8 s Sperre), Menü: Leertaste = Endlos, 1/2/3 = Level, Esc = Menü.
- Wegen Endlos ohne Bosse entfernt: `bossKind`, Runden, Boss-Bonus, "kleine Varianten"; Boss-Stärke kommt jetzt aus den Leveldaten (`round` = Stufe).
- Ton und Stimme aus (`SOUND_ON = false`), Sprechblasen bleiben (stumm). Code bleibt für später.
- Krokodil: Laufweg aus der Position berechnet (vorher erreichte das kleine den Spieler nie).
- Fledermaus-Welle gelöscht, Ziel-/Wurf-Code zusammengeführt (`aimedBullet`, `lobbedShot`).
- Suite 112/112 (`etappe1`–`etappe4`, `highscore`); Dauerlauf mit Zufallseingaben schafft alle drei Level ohne Fehler.
