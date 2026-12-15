// Level 2: nur Daten. Aufbau und Gegner stehen durch seed fest (immer gleich), siehe buildEvents in logic.js.
LEVELS.push({
  name: "Tiefer Wald",
  seed: 22,
  speed: 115, // festes Lauftempo
  length: 9000, // Strecke bis zum End-Boss
  gap: [2.4, 3.4], // Sekunden zwischen Bodengegnern
  mix: { soldier: 0.1, spider: 0.15, bat: 0.3 },
  mini: { at: 0.5, kind: "tank", round: 3 },
  boss: { kind: "croc", round: 5 },
});
