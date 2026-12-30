'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { isCorrect, isClose } = require('../lib/guess');

test('guesses must match the exact spelling, ignoring only case and spaces', () => {
  assert.ok(isCorrect('chai', 'chai'));
  assert.ok(isCorrect('  CHAI ', 'chai'));
  assert.ok(isCorrect('Ice   Cream', 'ice cream'));
  assert.ok(!isCorrect('chay', 'chai'));
  assert.ok(!isCorrect('pani', 'paani'));
  assert.ok(!isCorrect('icecream', 'ice cream'));
  assert.ok(!isCorrect('yo yo', 'yo-yo'));
  assert.ok(!isCorrect('', 'chai'));
});

test('near misses are "close" but exact or distant guesses are not', () => {
  assert.ok(isClose('chay', 'chai'));
  assert.ok(isClose('pani', 'paani'));
  assert.ok(isClose('elephnt', 'elephant'));
  assert.ok(!isClose('chai', 'chai'));
  assert.ok(!isClose('cat', 'dog'));
});
