import { test } from 'node:test';
import assert from 'node:assert/strict';
import { basketsFor } from '../js/games/quiz-sort.js';

const w = pos => ({ key: pos + Math.random(), en: 'x', ko: ['x'], pos });

test('basketsFor keeps only present pos in fixed order', () => {
  assert.deepEqual(basketsFor([w('adj'), w('noun'), w('adj')]), ['noun', 'adj']);
  assert.deepEqual(basketsFor([w('adv'), w('verb'), w('adj'), w('noun')]), ['noun', 'verb', 'adj', 'adv']);
});

test('basketsFor adds one more basket when only one pos', () => {
  assert.deepEqual(basketsFor([w('verb'), w('verb')]), ['noun', 'verb']);
  assert.deepEqual(basketsFor([w('noun')]), ['noun', 'verb']);
});

test('basketsFor ignores unknown pos', () => {
  assert.deepEqual(basketsFor([w('other'), w('adv')]), ['noun', 'adv']);
});
