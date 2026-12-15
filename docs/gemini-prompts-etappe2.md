# Neue Figuren aus Etappe 2 (Gemini-Prompts)

Im Spiel sind für diese Figuren gemalte Platzhalter. Sobald PNGs mit den richtigen Namen in `assets/` liegen, ersetzen sie die Platzhalter automatisch. Ablauf, gemeinsamer Stil und Magenta-Hintergrund wie in `gemini-prompts.md` (an jeden Prompt den dortigen „Gemeinsamen Stil" anhängen).

Dateinamen im Spiel: `monkey_0/1`, `spider_0/1`, `enemy_run_0..3`.

## Affe mit Kokosnuss (ca. 40 Pixel hoch)

> „Pixel art mischievous jungle monkey sitting on a branch, brown fur, light tan face, holding a coconut. 2 frames in one horizontal strip: frame 1 arm down, frame 2 arm raised high holding the coconut, ready to throw." + Stil (Blickrichtung: nach **links**)

```powershell
python tools/prep_sprites.py monkey --height 40 --split 2 roh/affe.png
```

## Spinne am Faden (ca. 26 Pixel hoch)

> „Pixel art giant jungle spider, dark purple body with a red mark on its back, glowing red eyes, eight long legs, seen from the front, dangling. 2 frames in one horizontal strip with the legs in two different positions. No thread, it is drawn in the game." + Stil

```powershell
python tools/prep_sprites.py spider --height 26 --split 2 --align center roh/spinne.png
```

## Gegnerischer Soldat (so groß wie der Held, ca. 56 Pixel hoch)

> „Pixel art enemy soldier, same size and style as the reference soldier but in a dark red-brown uniform with a black helmet and a red armband, assault rifle held forward, running. 4 frames in one horizontal strip, running cycle, same size and position in every frame." + Stil (Blickrichtung: nach **links**)

```powershell
python tools/prep_sprites.py enemy_run --height 56 --split 4 roh/gegner.png
```

## Später (Etappe 3)

Die sechs Bosse gehen nach demselben Muster. Herz, Schild und Granate sind im Code gemalt.
