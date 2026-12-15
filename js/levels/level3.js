// Level 3: nur Daten. Aufbau und Gegner stehen durch seed fest (immer gleich), siehe buildEvents in logic.js.
LEVELS.push({
  name: "Festung im Urwald",
  seed: 33,
  speed: 130, // festes Lauftempo
  length: 10500, // Strecke bis zum End-Boss
  gap: [2.2, 3.0], // Sekunden zwischen Bodengegnern
  mix: { soldier: 0.2, spider: 0.15, bat: 0.3 },
  mini: { at: 0.5, kind: "general", round: 5 },
  boss: { kind: "golem", round: 7 },
});
