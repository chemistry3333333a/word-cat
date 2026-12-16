import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dictationHint } from '../js/games/spell-dictation.js';
import { lineCells, matchesPlaced } from '../js/games/spell-search.js';

test('dictationHint levels', () => {
  assert.equal(dictationHint('apple', 0), '');
  assert.equal(dictationHint('apple', 1), 'a…');
  assert.equal(dictationHint('apple', 2), 'a _ _ _ _');
  assert.equal(dictationHint('look after', 2), 'l _ _ _   _ _ _ _ _');
});

test('lineCells snaps to horizontal or vertical line', () => {
  assert.deepEqual(lineCells([1, 1], [1, 1]), [[1, 1]]);
  assert.deepEqual(lineCells([1, 1], [1, 4]), [[1, 1], [1, 2], [1, 3], [1, 4]]);
  assert.deepEqual(lineCells([3, 2], [1, 2]), [[3, 2], [2, 2], [1, 2]]);
  assert.deepEqual(lineCells([0, 0], [1, 3]), [[0, 0], [0, 1], [0, 2], [0, 3]]);
  assert.deepEqual(lineCells([0, 0], [3, 1]), [[0, 0], [1, 0], [2, 0], [3, 0]]);
});

test('matchesPlaced accepts either direction', () => {
  const cells = [[0, 1], [0, 2], [0, 3]];
  assert.equal(matchesPlaced([[0, 1], [0, 2], [0, 3]], cells), true);
  assert.equal(matchesPlaced([[0, 3], [0, 2], [0, 1]], cells), true);
  assert.equal(matchesPlaced([[0, 1], [0, 2]], cells), false);
  assert.equal(matchesPlaced([[1, 1], [1, 2], [1, 3]], cells), false);
});
