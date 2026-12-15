# Jungle Trooper: Design

Stand: 15.12.2026 · Status: freigegeben von Bennet (nach Korrektur der Modi)

## Ziel und Warum

Ein Dschungel-Jump'n'Run mit Pixelgrafik, das auf Bennets Laptop per Desktop-Verknüpfung läuft und später auf GitHub veröffentlicht wird. Es ist ein Lern- und Portfolio-Projekt: Bennet will Spiele-Programmierung verstehen und etwas Sichtbares zeigen, das deutlich mehr ist als ein Zwei-Prompt-Spiel. Kein kommerzielles Ziel.

Vorbild für das Spielgefühl ist das Chrome-Dino-Spiel (Auto-Lauf, Springen, Ducken, Highscore), nur mit viel mehr Optik, Gegnern, Bossen und Tiefe.

## Ziele

- **Level-Modus (Speedrun):** 3 feste Level (Dschungel bei Tag, Sumpf bei Nacht, Tempel) mit Anfang und Ende. Jedes Level ist immer gleich und hat einen festen Schwierigkeitsgrad. Gespielt wird auf Zeit, gewertet wird die Bestzeit pro Level.
- **Endlos-Modus:** Läuft ohne Ende, der Schwierigkeitsgrad steigt stetig. Gewertet wird die Highscore.
- **Erweiterbar:** Weitere Level lassen sich später als Daten hinzufügen, ohne Spielcode zu ändern.
- Sehr ansprechende Optik: bunter 16-Bit-Look, mehrere Parallax-Ebenen für Tiefe.
- Läuft per Doppelklick ohne Installation und später als Link über GitHub Pages.
- Sauber lesbarer Code, der auf GitHub gut aussieht und an dem Bennet die Spielschleife wirklich lernt.

## Nicht-Ziele

Echtes 3D, Mehrspieler, Online-Funktionen, Leveleditor, Gamepad, App-Store-Veröffentlichung, Münzen-Sammeln.

## Anti-Ziele (wäre ein Fehlschlag, auch wenn es technisch läuft)

- Sieht nach Standardvorlage oder Prototyp aus.
- Fremde Bibliotheken, heruntergeladene Grafiken oder Sounds (Lizenzfragen, "nicht selbst gebaut").
- Zu schwer, um Spaß zu machen, oder ruckelig auf dem Laptop.
- Urheberrechtlich geschützte Figuren, Melodien oder Zitate.

## Festlegungen von Bennet

| Thema | Entscheidung |
|---|---|
| Ablauf | Zwei getrennte Modi. **Level-Modus:** 3 feste, immer gleiche Level mit festem Schwierigkeitsgrad, gespielt als Speedrun auf Bestzeit. **Endlos-Modus:** läuft für immer, die Schwierigkeit steigt stetig, Highscore. Weitere Level kommen später dazu. |
| Bewegung | Auto-Lauf nach rechts (wie beim Dino) |
| Tiefe | Parallax-Ebenen, kein 3D |
| Kampf | Schießen per Maus in jede Richtung (am Handy: Tippen, Schuss in Tipp-Richtung, man kann auch am Gegner vorbeischießen). Munition unbegrenzt, aber mit Pause zwischen Schüssen. |
| Wege | Zwei Wege: Boden und Baumkronen/Wolken. Wechsel über Leitern und Lianen. |
| Gegner | Fledermaus, Schlange am Boden, Affe mit Kokosnüssen, Spinne am Faden, gegnerische Soldaten |
| Bosse | Gorilla, Krokodil, Stein-Golem, Panzer, Kampfhubschrauber, General; im Endlos-Modus kleinere Varianten |
| Treffer | 3 Herzen |
| Extras | Herz, Schild, Granate (keine Münzen) |
| Schwierigkeit | Keine Auswahl. Level haben je einen festen Schwierigkeitsgrad, im Endlos-Modus steigt er von allein. |
| Look | Bunter 16-Bit-Look, alles im Code gemalt, keine Download-Assets |
| Soldat | Standard: grüner Helm, Tarnanzug. 3 weitere Skins (u. a. Rambo-Typ), freischaltbar durch Punkte. |
| Ton | Retro-Effekte aus dem Code, englische US-Soldaten-Sprüche als Sprechblase mit Browser-Stimme, Stumm-Schalter |
| Name | Jungle Trooper |
| Start | Desktop-Verknüpfung, später GitHub Pages |
| Technik | Reines JavaScript mit Canvas, mehrere kleine Dateien |

## Ansätze (Technik)

1. **Reines JavaScript, mehrere Dateien (gewählt):** keine Abhängigkeiten, man lernt die Spielschleife, passt zu "selbst gebaut", gut für kleine Änderungen und wenig Tokens.
2. **Eine einzige HTML-Datei:** am schnellsten gestartet, aber bei diesem Umfang riesig und teuer zu ändern.
3. **Phaser:** spart Physik und Animation, aber fremde Bibliothek, weniger Lerneffekt, wirkt weniger eigenständig.

## Meine Entscheidungen (bitte gegenlesen)

- **Dateien per normalem `<script>`-Tag, nicht als Module.** ES-Module laufen im Browser nicht per Doppelklick auf eine Datei. Mit normalen Skripten startet die Verknüpfung ohne Server.
- **Interne Auflösung 480 x 270**, ganzzahlig hochskaliert, mit Vollbild-Taste (F) und scharfen Pixeln.
- **Tasten:** Leertaste springt, S oder Pfeil runter duckt, W oder Pfeil hoch klettert an Leitern. Springen in eine Liane greift sie, nochmal Leertaste springt ab. Maus zielt, linke Taste schießt, P pausiert, M schaltet Ton aus. Am Handy: Tippen auf das Spielfeld schießt in diese Richtung, drei Knöpfe links unten für Springen, Ducken, Klettern (Etappe 4).
- **Level-Modus:** Jedes Level ist fest aufgebaut (immer dieselben Gegner an denselben Stellen, kein Zufall), damit Zeiten vergleichbar sind. Die Uhr läuft vom Start bis zum Besiegen des Endbosses. Sind alle Herzen weg, beginnt das Level von vorn und die Uhr startet neu. Gespeichert wird je Level die Bestzeit. Levels sind reine Daten (Datei pro Level in `js/levels/`), ein neues Level braucht keinen neuen Spielcode.
- **Endlos-Modus:** Zufällig erzeugte Abschnitte, deren Tempo, Gegnerzahl und Bossstärke stetig steigen. Punkte = Strecke plus Abschüsse plus Boss-Bonus. Gespeichert wird die Highscore.
- **Speicher:** `localStorage` mit Bestzeiten je Level, Endlos-Highscore, freigeschalteten Skins und Stumm-Einstellung.
- **Skins:** Freischaltung über die Endlos-Highscore. Die Schwellen legt der Bauende beim Ausbalancieren fest.
- **Bosse verteilt:** Jedes Level hat einen Mini-Boss in der Mitte und einen Endboss. Level 1: Hubschrauber, dann Gorilla. Level 2: Panzer, dann Krokodil. Level 3: General mit Leibwächtern, dann Stein-Golem. Der Endlos-Modus wechselt durch kleinere Varianten aller sechs.
- **Sprüche:** Englisch, allgemein gehalten ("Hooah!", "Locked and loaded!", "Roger that!", "Move out!", "Taking fire!"). Auslöser: Boss erscheint, Abschuss-Serie, Herz eingesammelt, Treffer. Höchstens ein Spruch alle 8 Sekunden. Gibt es keine englische Browser-Stimme, bleibt es bei der Sprechblase.
- **Tests:** Reine Logik (Kollisionen, Punkte, Speicherung) bekommt eine kleine Seite `tests.html` mit Behauptungen. Grafik und Spielgefühl werden von Hand geprüft.
- **Prüfbarkeit:** Das Spiel zeigt seinen Zustand über ein Objekt `window.game` (Punkte, Herzen, Gegnerliste), damit Claude im eingebauten Browser ohne Screenshots prüfen kann. Screenshots nur am Ende jeder Etappe.
- **Ordner:** `Handyspiele/jungle-trooper/` mit `index.html`, `js/` (Eingabe, Welt, Figuren, Gegner, Bosse, Ton, Oberfläche, Speicher), `docs/`.

## Etappen (jede ist spielbar)

1. **Läufer:** Soldat mit Animation, Parallax-Dschungel, Springen und Ducken, Schießen mit Maus, Fledermaus und Schlange, 3 Herzen, Game Over, Highscore. Nur Endlos-Modus mit steigender Schwierigkeit.
2. **Zwei Wege:** Leitern, Lianen, Wolken und Baumkronen, Affe, Spinne, gegnerische Soldaten, Herz, Schild, Granate.
3. **Bosse und Ton:** Alle Bosse und Mini-Bosse, Soldaten-Sprüche, Retro-Sound.
4. **Level-Modus:** 3 feste Level als Speedrun mit Bestzeiten, Hauptmenü mit Moduswahl, Skins, Handy-Touch.
5. **Feinschliff:** Balancing, Effekte, README mit Bildern, Desktop-Verknüpfung, GitHub Pages.

## Offen für den Bauenden

Genaue Sprites und Farbpaletten, Balancing-Zahlen, Level-Längen, Skin-Schwellen, Gestaltung der Menüs.
