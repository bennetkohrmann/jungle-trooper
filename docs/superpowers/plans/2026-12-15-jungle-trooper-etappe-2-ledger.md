# SDD ledger — plan: docs/superpowers/plans/2026-12-15-jungle-trooper-etappe-2.md

Kein git-Repo (Ledger statt Commits). Ausführung inline ("Native"), Final: Selbstreview (Agent-Tool nicht ohne Bennets Auftrag).
Pre-flight: Task 1 Player/Platform → Task 2 nutzt Platform/CANOPY_Y; Task 3 nutzt Ladder/Vine/Platform; Task 4/5 teilen Projectile + hurt(); Task 6 erweitert hurt() um Schild und start() um alle Listen. Keine Konflikte gefunden.
Bennet (mid-run): "kleine Optik-Anpassung können wir da auch noch einbauen" — Details noch offen, nach ersten Abschnitten abfragen.

Task 1: complete (Platform/floorBelow; 3 Prüfungen). RED: ReferenceError Platform gesehen. Suite 23/23.
Task 2: complete (Ladder/Vine/Klettern; 4 Prüfungen). Suite 27/27. RED nur durch Konstruktion (Klassen fehlten), nicht separat gelaufen.
Task 3: complete (spawnSegment, segCd; 5 Prüfungen inkl. Höchsttempo Leiter+Liane). Suite 32/32.
Task 4: complete (Spider/Monkey/Projectile/hurt/pickEnemyType; 12 Prüfungen). Suite 44/44. Erster Lauf 1 Fehler = Testfehler (Schuss bewegt sich vor der Prüfung), Test korrigiert.
Task 5: complete (EnemySoldier, hp, tintFlip-Platzhalter). Suite 48/48.
Task 6: complete (Pickup/Grenade/Schild/HUD/Input G+Rechtsklick/Neustart). Suite 54/54.
Task 7: complete (ASSET_RE + enemy_run, Prompts, README, Screenshot, Dauerlauf 90000 Schritte ohne Fehler, Konsole nur favicon-404). Suite 56/56.
Ruling: Aufstieg per Leiter mit Sprungtaste statt W, weil W jetzt auch Springen ist — Leiter greift nur am Boden — Kosten: Springen direkt an einer Leiter klettert stattdessen.
Ruling: Kein manuelles Absteigen; Plattform endet nach 520-720 px, Spieler fällt auf den Boden — YAGNI — Kosten: man kann nicht früher runter.
Ruling: Monkey-Wurf zählt nur im Wurfbereich herunter, Start 0.7 s, danach 1.8 s (Dauerlauf zeigte bei Höchsttempo fast keine Würfe) — Kosten: bei niedrigem Tempo mehr Kokosnüsse.
Ruling: Gegner-Soldat-Platzhalter = rötlich getönter, gespiegelter Held (kleiner als Gemini-Held, 46 statt 56 px) — bis Gemini-PNGs kommen — Kosten: wirkt kleiner.
Ruling: Neue Prompts in docs/gemini-prompts-etappe2.md, weil gemini-prompts.md in Word geöffnet ist (Sperrdatei, EPERM) — Kosten: zwei Dateien.
Ruling: tools/serve.py (No-Cache-Server) + launch.json umgestellt, weil der Preview-Browser Skripte cachte.
Final: self-review (kein Fremd-Reviewer, Agent-Tool nur auf Bennets Auftrag). Minor deferred: Spieler-Treffer durch Kokosnuss/Kugel verbraucht Projektil auch bei Unverwundbarkeit nicht (läuft durch), Granate trifft Monkey auf Plattform nur per Explosionsradius, Pickup-Schein ist nicht pixelig.
Nachtrag (Bennet): Tiere 10 % kleiner (bat 33x36, snake 60x25 via prep_sprites neu; spider/monkey-Platzhalter per scaleSprite 0.9, Prompt-Höhen 36/23), Wolken entfernt (nur noch Äste). Suite 56/56.
Nachtrag (Bennet): Gemini-Bilder Affe/Spinne/Gegner-Soldat eingebaut. Ruling: Gegner-Soldat kam nach rechts blickend -> prep_sprites.py --flip neu; Affe mit Ast behalten (Maßstab 0.045 = Körper ~33 px), Treffer-Box nur Körper (27/15/47/65 %), Affe 14 % ins Laub gesetzt; prep_sprites entfernt jetzt auch eingeschlossene Magenta-Reste. Suite 56/56, Bilder geladen (pad 0), 0 Magenta-Pixel.
