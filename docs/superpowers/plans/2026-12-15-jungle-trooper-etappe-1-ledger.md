# SDD ledger — plan: docs/superpowers/plans/2026-12-15-jungle-trooper-etappe-1.md

Pre-flight: Task 2 (drawSprite/SPRITES/drawWorld) → Task 3 (Spieler, game.js zeichnet) ok; Task 1 (CFG, logic) → Tasks 3-6 ok; Task 3 (Input, game, Player) → Tasks 4-6 ok.

Ruling: Kein Git-Repo, kein Worktree, keine Commits — Ordner ist kein Repo und Bennet hat keine Commits verlangt — kostet nichts, Verlauf nur über dieses Ledger.
Ruling: Prüfung über tests.html (Logik) und javascript_tool im eingebauten Browser statt Test-Skripten — Plan sieht das so vor — Spielgefühl bleibt Handprüfung.
Ruling: Abschluss-Review als Selbstreview — Bennet will Tokens sparen, keine Subagenten bestellt — schwächer als frischer Reviewer.

Task 1: complete (tests.html 16/16 gruen, vorher 16/16 rot)
Task 2: Ruling: Fenster kleiner als 480x270 wird fraktional verkleinert statt auf Skalierung 1 beschnitten — sonst ist bei schmalem Fenster ein Teil des Spiels unsichtbar — Pixel dort leicht unscharf.
Task 2: complete (Konsole ohne Fehler, Skalierung 960x540 -> 2x, 398x699 -> fraktional; Screenshot beurteilt, Figuren mit 1px Rand wegen Lesbarkeit)
Task 3: Ruling: hearts liegen nur in game.hearts, nicht im Player — ein Ort statt zwei — Plan-Interface von Player.hearts entfaellt.
Task 3: complete (JS-Pruefung: Strecke 22.4 nach 10 Schritten, Sprung vy -418 und Landung y=196, Ducken h=16 y=204, step(5) bewegt max 7.06 px, Pause friert ein; keine Konsolenfehler)
Task 4: Ruling: Pruefung mit 6 Schritten a 0.05 s statt step(0.3) — dt wird auf 0.05 geklemmt (Review-Focus), ein grosser Schritt zaehlt also nur 0.05 — kein Risiko.
Task 4: complete (JS-Pruefung: 2x fire ohne step = 1 Schuss, nach 6x0.05 s wieder 2, ohne Ziel vx>0 vy=0, nach oben vx=0 vy<0, schraeg unten beide >0, alle Schuesse spaeter entfernt). Fehler gefunden und behoben: negativer dt im ersten Bild liess die Laufanimation abstuerzen (RED: anim -1, GREEN: 0); dt jetzt auf 0..0.05 geklemmt.
Task 5: Ruling: Schlange kriecht mit speed+25 statt speed — sonst steht sie relativ zur Welt still — Gegner kommen etwas schneller an.
Task 5: Ruling: Spiellogik laeuft in Teilschritten <=1/60 s (tick) — sonst fliegen Schuesse bei 20 fps durch Gegner — kostet nichts.
Task 5: Ruling: Fledermaus-Welle +-40 px um Grundhoehe 112..152, sodass der tiefste Punkt Stehende trifft, Geduckte nicht — Spielbarkeit, Feintuning in Etappe 5.
Task 5: complete (tests/game-checks.js etappe1: 8/8 true; RED war game.spawn is not a function)
Task 6: complete (tests/game-checks.js highscore: 7/7 true, vorher 3 von 7 rot; Screenshots HUD + Game Over ok; Fenster 300x200 -> Canvas 300x169 mittig; README geschrieben; keine Konsolenfehler im aktuellen Stand)
Final review: self-review (no subagent tool used; Author = Reviewer). Review Focus geprueft: Maus nie bewegt -> Schuss nach rechts (getestet), kleines/anderes Fenster (getestet 300x200, 398x699, 960x540), dt-Klemme 0..0.05 (getestet, Fehler gefunden und behoben), localStorage fehlt/kaputt -> 0 (getestet), Neustart setzt zurueck, Highscore bleibt (getestet).
Final: minor (deferred): Fledermaus-/Schlangen-Abstaende und Schwierigkeit nur nach Gefuehl eingestellt, kein echter Spieltest mit Tastatur/Maus durch Menschen -> Feintuning in Etappe 5.
Final: minor (deferred): Beim Game Over koennte ein Sofort-Neustart durch hektisches Leertasten-Druecken passieren (kurze Sperre von ~0.5 s waere sicherer).
Final: minor (deferred): Touch/Handy-Bedienung fehlt noch (Etappe 4); gameChecks laufen nur manuell per Konsole, nicht automatisch.

Optik-Ueberarbeitung (15.12.2026, nach Nutzerfeedback):
Optik: Ruling: Bild von 480x270 auf 640x360, Tempo-Werte mit K=4/3 umgerechnet, Schwierigkeit/Punkte bleiben in alten Einheiten — feinere Pixel wie im Referenzbild, Spielgefuehl gleich — Kosten: alle Pixelmasse neu.
Optik: Ruling: Skalierung in halben Schritten (1,5 / 2 / 2,5) statt nur ganzzahlig — sonst waere das Bild auf Full-HD-Fenstern nur 2x — Kosten: bei x,5 leicht ungleich breite Pixel.
Optik: Ruling: Figuren (Soldat, Fledermaus, Schlange) als Stand-in im Code groesser gemalt, fertige Gemini-PNGs in assets/ ersetzen sie automatisch (manifest.js, tools/prep_sprites.py) — Nutzer will Figuren selbst per Gemini erzeugen — Kosten: Hitboxen sind feste Werte, andere Bildgroessen passen nur ungefaehr.
Optik: Ruling: Fledermaeuse flogen vorher praktisch nie auf Kopfhoehe (0 von 300 trafen Stehende, gemessen) — jetzt ~50% auf Kopfhoehe (trifft Stehende, Ducken hilft), Rest hoch und harmlos — echte Spielmechanik-Aenderung, Test dazu — Kosten: Spiel wird etwas schwerer.
Optik: complete (tests/game-checks.js 17/17 true inkl. 2 neuer Fledermaus-Tests, keine neuen Konsolenfehler, Hintergrund per Screenshot geprueft)

Gemini-Figuren eingebaut (15.12.2026):
Gemini: Ruling: Soldat Lauf=Streifen (3), Sprung=(1), Ducken=(2), Fledermaus/Schlange je Streifen mit 2 Bildern — Zuordnung nach Ansicht der Bilder, nicht nach Dateinamen — Kosten: falls vertauscht, Datei neu zuordnen.
Gemini: Ruling: Maßstab ueber die Helmbreite angeglichen (Lauf 0.075, Sprung 0.035, Ducken 0.038), damit der Soldat in allen Posen gleich gross wirkt — Kosten: Soldat 56 px hoch, evtl. noch zu klein.
Gemini: Ruling: Hitboxen von Fledermaus/Schlange jetzt prozentual zur Bildgroesse, Kopfhoehen-Fledermaus auf GROUND_Y-76 — sonst falsche Treffer bei neuen Groessen.
Gemini: complete (17/17 Pruefungen true, Fledermaus trifft Stehende 97/200, Duckende 0/200, Screenshot docs/screenshot-spiel.png)
