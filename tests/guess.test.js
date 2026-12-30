'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { isCorrect, isClose } = require('../lib/guess');

test('english guesses ignore case, spaces and punctuation', () => {
  assert.ok(isCorrect('Ice Cream', ['ice cream'], 'english'));
  assert.ok(isCorrect('icecream', ['ice cream'], 'english'));
  assert.ok(isCorrect('YO YO', ['yo-yo'], 'english'));
  assert.ok(!isCorrect('ice', ['ice cream'], 'english'));
  assert.ok(!isCorrect('chay', ['chai'], 'english'));
});

test('hinglish guesses accept common spelling variants', () => {
  assert.ok(isCorrect('pani', ['paani'], 'hinglish'));
  assert.ok(isCorrect('panni', ['paani'], 'hinglish'));
  assert.ok(isCorrect('chay', ['chai'], 'hinglish'));
  assert.ok(isCorrect('dudh', ['doodh'], 'hinglish'));
  assert.ok(isCorrect('chini', ['cheeni'], 'hinglish'));
  assert.ok(isCorrect('kabutar', ['kabootar'], 'hinglish'));
  assert.ok(isCorrect('jugad', ['jugaad'], 'hinglish'));
  assert.ok(isCorrect('Gol Gappa', ['golgappa', 'pani puri'], 'hinglish'));
  assert.ok(isCorrect('paani poori', ['golgappa', 'pani puri'], 'hinglish'));
  assert.ok(!isCorrect('kela', ['kaju'], 'hinglish'));
});

test('close guesses are detected but exact ones are not "close"', () => {
  assert.ok(isClose('elephnt', ['elephant'], 'english'));
  assert.ok(isClose('samos', ['samosa'], 'hinglish'));
  assert.ok(!isClose('cat', ['dog'], 'english'));
});
