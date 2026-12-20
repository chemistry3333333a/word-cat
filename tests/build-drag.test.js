import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dropIndex, dropTile } from '../js/games/build-core.js';

// 두 줄로 놓인 조각: 윗줄 a b, 아랫줄 c
const R = (left, top) => ({ left, right: left + 60, top, bottom: top + 40 });
const rects = [R(0, 0), R(70, 0), R(0, 50)];

test('a piece lands before the tile whose middle is right of the finger', () => {
  assert.equal(dropIndex(rects, 10, 20), 0);
  assert.equal(dropIndex(rects, 45, 20), 1);
  assert.equal(dropIndex(rects, 200, 20), 2);
});
test('the second line counts everything on the first line', () => {
  assert.equal(dropIndex(rects, 5, 70), 2);
  assert.equal(dropIndex(rects, 200, 70), 3);
});
test('above or below all lines goes to the start or the end', () => {
  assert.equal(dropIndex(rects, 100, -30), 0);
  assert.equal(dropIndex(rects, 5, 200), 3);
  assert.equal(dropIndex([], 5, 5), 0);
});

const A = { text: 'We', fixed: true }, B = { text: 'play' }, C = { text: 'here' };
test('reordering moves the piece to its new place', () => {
  assert.deepEqual(dropTile([A, B, C], C, 1, 1).map(t => t.text), ['We', 'here', 'play']);
});
test('a piece from the pool is inserted', () => assert.deepEqual(dropTile([A, B], C, 1, 1), [A, C, B]));
test('nothing goes in front of the fixed first piece', () => assert.deepEqual(dropTile([A, B], C, 0, 1), [A, C, B]));
test('dropping outside takes the piece out', () => assert.deepEqual(dropTile([A, B, C], B, null, 1), [A, C]));
