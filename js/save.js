// store ist localStorage oder null. Jeder Fehler (gesperrt, kaputter Wert) ergibt 0, nie einen Absturz.
const HIGHSCORE_KEY = "jungleTrooper.highscore";

function loadHighscore(store) {
  try {
    const v = parseInt(store.getItem(HIGHSCORE_KEY), 10);
    return v > 0 ? v : 0;
  } catch (e) {
    return 0;
  }
}

// Speichert nur, wenn höher, und gibt die Bestmarke zurück.
function saveHighscore(store, score) {
  const best = Math.max(loadHighscore(store), score);
  if (best > loadHighscore(store)) {
    try { store.setItem(HIGHSCORE_KEY, String(best)); } catch (e) { /* Highscore bleibt nur für diese Sitzung */ }
  }
  return best;
}

// Bestzeit je Level in Sekunden (kleiner ist besser); null = noch keine.
const BEST_KEY = "jungleTrooper.best.";

function loadBest(store, level) {
  try {
    const v = parseFloat(store.getItem(BEST_KEY + level));
    return v > 0 ? v : null;
  } catch (e) {
    return null;
  }
}

// Speichert nur, wenn schneller, und gibt die Bestzeit zurück.
function saveBest(store, level, secs) {
  const old = loadBest(store, level), best = old === null ? secs : Math.min(old, secs);
  if (best !== old) {
    try { store.setItem(BEST_KEY + level, String(best)); } catch (e) { /* Bestzeit gilt nur für diese Sitzung */ }
  }
  return best;
}
