# Die sechs Bosse (Gemini-Prompts)

Ablauf und Magenta-Hintergrund wie in `gemini-prompts.md`. Jeder Boss: **2 Bilder in einem waagerechten Streifen** (Animation), alle **mit Blick nach links**, gleiche Größe und Position in beiden Bildern. Dateinamen im Spiel: `boss_<name>_0/1`. Spielgröße = Höhe in Pixeln (Bosse sind groß, ruhig mehr Details als bei den kleinen Gegnern).

**Gemeinsamer Stil (an jeden Prompt anhängen):**

> Pixel art, 16-bit style, dark moody jungle color palette, clean readable silhouette, thick dark outline, side view, faces LEFT, full body visible, big imposing boss character, flat solid magenta background #FF00FF, no ground, no shadow, no text, no border. 2 frames in one horizontal strip, same size and position in both frames.

## 1. Gorilla (72 hoch) · `boss_gorilla`
> „Pixel art giant angry gorilla boss, very broad muscular chest, dark grey-black fur, silver-grey back, small glowing red eyes, huge fists, mouth open roaring. Frame 1: both arms raised above the head holding a wooden barrel. Frame 2: arms swung forward, throwing the barrel." + Stil

## 2. Krokodil (30 hoch, 92 breit) · `boss_croc`
> „Pixel art giant crocodile boss, long body, dark green scaly skin with lighter belly, yellow slit eyes, huge open jaw with sharp white teeth, short strong legs, low to the ground. Frame 1: mouth closed. Frame 2: mouth wide open, ready to bite." + Stil

## 3. Stein-Golem (80 hoch) · `boss_golem`
> „Pixel art stone golem boss, towering body made of grey moss-covered boulders, glowing orange cracks and one glowing orange core in the chest, small glowing orange eyes, huge fists. Frame 1: arms hanging down. Frame 2: one arm raised high holding a big rock to throw." + Stil

## 4. Panzer (46 hoch, 96 breit) · `boss_tank`
> „Pixel art military tank boss, olive green armor with dark rust spots, heavy tracks, big turret with a long cannon pointing left, a small star emblem. Frame 1: tracks position A, cannon in normal position. Frame 2: tracks position B, cannon recoiling with a muzzle flash at the tip." + Stil

## 5. Kampfhubschrauber (38 hoch, 84 breit) · `boss_heli`
> „Pixel art attack helicopter boss, dark grey-green body, glass cockpit with a pilot, rotor on top, tail rotor, rockets and a gun under the nose, nose pointing left. Frame 1: main rotor blades shown in position A. Frame 2: rotor blades in position B (blurred spin)." + Stil

## 6. General (58 hoch, wie der Held, aber mit Rang) · `boss_general`
> „Pixel art enemy general boss, same size and style as the reference soldier but in a dark red-brown uniform with gold epaulettes, many medals, a big peaked officer cap, black sunglasses, a pistol in one hand. Frame 1: standing, pistol aimed forward. Frame 2: arm raised, pointing the pistol, mouth open shouting orders." + Stil

## Verarbeitung (macht Claude)

```powershell
python tools/prep_sprites.py boss_gorilla --height 72 --split 2 roh/gorilla.png
```
Gleich für die anderen mit den Höhen oben (`--height 30` Krokodil, `80` Golem, `46` Panzer, `38` Heli, `58` General). Dann wird das Manifest (`assets/manifest.js`) und die Regex `ASSET_RE` um `boss_*` ergänzt und `Boss.draw` zeichnet das Bild statt der gemalten Figur.
