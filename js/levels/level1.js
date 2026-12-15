// Level 1: nur Daten. Aufbau und Gegner stehen durch seed fest (immer gleich), siehe buildEvents in logic.js.
LEVELS.push({
  name: "Dschungel-Einstieg",
  seed: 11,
  speed: 100, // festes Lauftempo
  length: 7500, // Strecke bis zum End-Boss
  gap: [2.6, 3.8], // Sekunden zwischen Bodengegnern
  mix: { soldier: 0, spider: 0.1, bat: 0.35 },
  mini: { at: 0.5, kind: "heli", round: 2 },
  boss: { kind: "gorilla", round: 4 },
});
