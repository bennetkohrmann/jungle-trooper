<p align="center">
  <a href="https://bennetkohrmann.github.io/jungle-trooper/"><img src="docs/img/banner.png" alt="Jungle Trooper: Pixel-Art Jump'n'Run, kostenlos im Browser spielen"></a>
</p>

<p align="center">
  <a href="https://bennetkohrmann.github.io/jungle-trooper/"><b>▶ Jetzt spielen</b></a> · PC und Handy · keine Installation, keine Anmeldung
</p>

Ein Soldat rennt durch den Dschungel: springen, ducken, klettern, schießen und am Ende den Boss besiegen. Gebaut in reinem JavaScript mit Canvas, ohne Framework und ohne Build-Schritt.

| Menü | Soldaten | Bosskampf |
|:---:|:---:|:---:|
| ![Startseite mit Endlos- und Level-Modus](docs/img/menu.png) | ![Auswahl aus vier Soldaten](docs/img/soldaten.png) | ![Kampf gegen den Panzer](docs/img/boss.png) |

## Features

- **Endlos-Modus** mit steigendem Tempo und Highscore
- **3 Level** als Speedrun mit Bestzeit und **6 Bossen**: Hubschrauber, Gorilla, Panzer, Krokodil, General, Stein-Golem
- **Zwei Wege:** am Boden oder über Leitern und Lianen durch die Baumkronen
- **4 Soldaten** zum Freischalten: Dschungel, Wüste, Schnee, Rambo
- **4 Chiptune-Lieder**, im Code komponiert
- **Am Handy wie eine App:** Touch-Steuerung, Vollbild, „Zum Home-Bildschirm“

## Steuerung

| | PC | Handy |
|---|---|---|
| Springen / Klettern | Leertaste, W, ↑ | Knopf links |
| Ducken | S, ↓ | Knopf rechts |
| Schießen | Maus zielen, linke Maustaste | aufs Bild tippen |
| Granate | G oder rechte Maustaste | Knopf links oben |
| Pause | P | Knopf oben rechts |

## Lokal starten

`index.html` doppelklicken. Kein Server nötig.

## Technik

- HTML5 Canvas + Vanilla JavaScript, Musik über die WebAudio API
- Level sind reine Daten in [`js/levels/`](js/levels/), ein neues Level braucht keinen neuen Spielcode
- Tests: [`tests.html`](tests.html) für die Spiellogik, [`tests/game-checks.js`](tests/game-checks.js) für das laufende Spiel
- Figuren mit Gemini erzeugt und mit [`tools/prep_sprites.py`](tools/prep_sprites.py) zu Sprites verarbeitet
- Entwickelt mit [Claude Code](https://claude.com/claude-code); Entwurf und Pläne stehen in [`docs/superpowers/`](docs/superpowers/)
