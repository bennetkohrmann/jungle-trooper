# Jungle Trooper

Ein Dschungel-Jump'n'Run in Pixelgrafik, komplett in reinem JavaScript mit Canvas gebaut: keine Bibliotheken, keine fremden Grafiken, alle Bilder sind im Code gemalt. Ein Soldat rennt automatisch nach rechts, springt, duckt sich und schießt auf Fledermäuse, Schlangen, Spinnen und gegnerische Soldaten. Es gibt zwei Wege: den Boden und die Baumkronen (per Leiter oder Liane erreichbar, dort wartet ein Affe mit Kokosnüssen). Extras: Herz, Granate. Zwei Modi: **Endlos** (wird immer schneller, Highscore) und **drei feste Level** als Speedrun mit Bestzeit. In jedem Level wartet in der Mitte ein Mini-Boss und am Ende der End-Boss (Hubschrauber und Gorilla, Panzer und Krokodil, General und Stein-Golem). Der Soldat ruft englische Sprüche in einer Sprechblase.

**Online spielen:** https://bennetkohrmann.github.io/jungle-trooper/

**Starten:** `index.html` im Browser öffnen (Doppelklick genügt, kein Server nötig).

**Desktop-Verknüpfung:** `Jungle Trooper.lnk` öffnet das Spiel in einem eigenen Edge-Fenster ohne Browserleiste (zeigt immer auf diesen Ordner, ist also immer aktuell). Eine neue legt man mit Edge-Ziel `--app="file:///.../index.html"` an, Icon `assets/icon.ico`.

**Steuerung:** Leertaste, W, Pfeil hoch oder 8 springen und klettern (an der Leiter im richtigen Moment drücken) · S, Pfeil runter, 2 oder 5 ducken · Maus zielen, linke Maustaste schießen (jede Sekunde) · G oder rechte Maustaste Granate · P Pause · Esc zurück ins Menü · F Vollbild

**Menü:** Startseite mit zwei Karten (Endlos, Level), per Klick oder Pfeiltasten + Enter/Leertaste. Die Endlos-Seite startet mit der Leertaste, die Levelwahl zeigt drei Karten (Klick oder Taste 1, 2, 3) mit Bossen und Bestzeit. Stirbst du in einem Level, beginnst du von vorn und die Uhr startet neu. Die Level sind reine Daten in `js/levels/` (Tempo, Länge, Gegnermix, Bosse), ein neues Level braucht keinen neuen Spielcode.

**Soldaten:** Auf der Startseite „SOLDAT“ (Taste S) wählt man den Soldaten. Vier Stück: Dschungel, Wüste (Rekord 300), Schnee (1000), Rambo (2500). Freigeschaltet wird mit dem Endlos-Highscore, die Wahl wird gespeichert. Jeder hat eigene Bilder (`assets/skin1_*` bis `skin3_*`).

**Handy:** Auf Geräten mit Touch erscheinen Knöpfe links (Springen, darüber Granate), rechts (Ducken) und oben rechts (Pause, in der Pause auch Menü). Tippen oder Halten aufs Bild schießt dorthin. Am PC zum Ausprobieren `index.html?touch=1` öffnen.

**Baumkronen:** An einer Leiter am Boden die Sprungtaste drücken, oder in eine hängende Liane springen. Oben läuft der Ast ein Stück, dann fällt man zurück auf den Boden.

**Eigene Figuren:** fertige PNGs aus Gemini ersetzen die gemalten Figuren, siehe `docs/gemini-prompts.md`, `docs/gemini-prompts-etappe2.md` und `tools/prep_sprites.py`.

**Tests:** `tests.html` prüft die reine Spiellogik. Das laufende Spiel lässt sich in der Browser-Konsole mit `tests/game-checks.js` prüfen.

Entwurf und Plan stehen in `docs/superpowers/`. Musik (vier eigene Chiptune-Lieder zur Auswahl), Soundeffekte und Stimmen lassen sich auf der Startseite unter „EINSTELLUNGEN“ schalten (Effekte und Stimmen sind ab Werk aus).
