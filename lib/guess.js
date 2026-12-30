'use strict';

function baseKey(text) {
  return String(text)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

// Hinglish (Roman-script Hindi) has no fixed spelling, so "paani", "pani" and
// "panni" must all match. Both the guess and the answer go through this key.
function hinglishKey(text) {
  return baseKey(text)
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/ph/g, 'f')
    .replace(/w/g, 'v')
    .replace(/q/g, 'k')
    .replace(/z/g, 'j')
    .replace(/ck/g, 'k')
    .replace(/ay$/, 'ai')
    .replace(/(.)\1+/g, '$1');
}

function keyFn(language) {
  return language === 'hinglish' ? hinglishKey : baseKey;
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

function isCorrect(guess, answers, language) {
  const key = keyFn(language);
  const g = key(guess);
  if (!g) return false;
  return answers.some((a) => key(a) === g);
}

function isClose(guess, answers, language) {
  const key = keyFn(language);
  const g = key(guess);
  if (!g) return false;
  return answers.some((a) => {
    const k = key(a);
    if (k.length < 3) return false;
    const d = levenshtein(g, k);
    return d === 1 || (k.length >= 8 && d === 2);
  });
}

module.exports = { baseKey, hinglishKey, levenshtein, isCorrect, isClose };
