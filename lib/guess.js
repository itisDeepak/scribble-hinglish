'use strict';

// Guesses must match the word exactly. Only letter case and extra spaces are
// ignored, so "Chai" and " chai " match "chai" but "chay" does not.
function normalize(text) {
  return String(text).toLowerCase().trim().replace(/\s+/g, ' ');
}

function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = cur;
  }
  return prev[b.length];
}

function isCorrect(guess, word) {
  const g = normalize(guess);
  return g.length > 0 && g === normalize(word);
}

// A near miss is shown privately as "'xyz' is close!" but scores nothing.
function isClose(guess, word) {
  const g = normalize(guess);
  const w = normalize(word);
  if (!g || w.length < 3 || g === w) return false;
  const d = levenshtein(g, w);
  return d === 1 || (w.length >= 8 && d === 2);
}

module.exports = { normalize, levenshtein, isCorrect, isClose };
