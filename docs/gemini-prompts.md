# Figuren mit Gemini erzeugen

Das Spiel malt Soldat, Fledermaus und Schlange derzeit selbst im Code. Sobald hier fertige Bilder liegen, ersetzen sie die gemalten Figuren automatisch. Der Hintergrund bleibt im Code (er muss nahtlos scrollen).

## So geht's

1. Prompt unten in Gemini einfügen, Bild erzeugen. **Wichtig:** Hintergrund flach in Magenta (`#FF00FF`), sonst kann ich die Figur nicht sauber freistellen.
2. Für die Animation ein erstes Bild erzeugen, das gefällt, dann dieses Bild wieder hochladen und schreiben: „Gleiche Figur, exakt gleicher Stil und Größe, nur diese Pose: …". Das hält die Frames einheitlich.
3. Die Bilder in einen Ordner `roh/` im Projekt legen (egal wie sie heißen) und mir sagen, welches welche Pose ist. Ich lasse `tools/prep_sprites.py` laufen: Hintergrund weg, auf Spielgröße verkleinern, Manifest aktualisieren. Streifenbilder (mehrere Posen nebeneinander) kann ich mit `--split` zerschneiden.

## Gemeinsamer Stil (an jeden Prompt anhängen)

> Pixel art, 16-bit style, dark moody jungle color palette (deep greens, browns, teal shadows), clean readable silhouette, thick dark outline, side view, character faces right, full body visible, flat solid magenta background #FF00FF, no ground, no shadow, no text, no border.

## Soldat (Spielgröße 46 Pixel hoch, Ducken 34)

Das Bild, das du hochgeladen hast, ist die Vorlage (Helm, Tarnanzug, Patronengurt, Sturmgewehr).

- **Lauf (4 Bilder, Streifen oder einzeln):** „Pixel art soldier like the reference image: green helmet, camouflage uniform, ammo bandolier, assault rifle held forward. Running cycle, 4 frames in one horizontal strip, frame 1 right leg forward, frame 2 legs passing, frame 3 left leg forward, frame 4 legs passing. Same size and position in every frame." + Stil
- **Sprung:** „Same soldier, jumping, knees tucked up, rifle forward." + Stil
- **Ducken:** „Same soldier, crouching low, rifle forward, head still up." + Stil

## Fledermaus (24 hoch, deutlich größer als jetzt)

> „Pixel art giant jungle bat, purple fur, glowing red eyes, small white fangs, wings spread wide. 2 frames in one horizontal strip: wings raised, wings lowered." + Stil (Blickrichtung: nach links)

## Schlange (18 hoch)

> „Pixel art green jungle snake, yellow belly, dark green diamond pattern, red forked tongue, head raised, slithering. 2 frames in one horizontal strip with the body wave shifted." + Stil (Blickrichtung: nach links)

## Später (Etappe 2 bis 3)

Affe mit Kokosnuss, Spinne am Faden, gegnerischer Soldat, die sechs Bosse und die Power-ups (Herz, Schild, Granate) gehen nach demselben Muster.
