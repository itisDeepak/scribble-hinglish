'use strict';

const english = require('./english');
const hinglish = require('./hinglish');

const LANGUAGES = [
  { id: 'english', name: 'English' },
  { id: 'hinglish', name: 'Hinglish' },
];

const WORDS = { english, hinglish };
const LANGUAGE_IDS = LANGUAGES.map((l) => l.id);

function getWordList(language) {
  return WORDS[language] || WORDS.english;
}

module.exports = { LANGUAGES, LANGUAGE_IDS, getWordList };
