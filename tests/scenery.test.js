import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCENES, BOSS_NAMES } from '../js/ui/scenery.js';
import { bossArt, BOSS_COUNT } from '../js/ui/boss-art.js';
import { zoneSvg, sceneSvg, mirrored } from '../js/ui/map-art.js';

const lum = hex => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)); return .2126 * r + .7152 * g + .0722 * b; };

test('ten different scenes, each with its own boss', () => {
  assert.equal(new Set(SCENES.map(s => s.name)).size, 10);
  assert.equal(new Set(BOSS_NAMES).size, SCENES.length);
});
test('every scene draws without holes and has a readable accent', () => {
  SCENES.forEach((s, i) => {
    const svg = zoneSvg(i, [{ id: 0, status: 'cur', stars: 0, ratio: 0, icon: 'star' }]) + sceneSvg(i);
    assert.doesNotMatch(svg, /undefined|NaN|null/, s.name);
    assert.equal(s.layers.length, 7, s.name);
    assert.ok(1.05 / (lum(s.accent) + .05) >= 4, `${s.name} 흰 글자 대비`); // 버튼 위 흰 글자
  });
});
test('long maps fill the gaps with flipped art that does not sit on the original', () => {
  const art = (x, y) => `<g transform="translate(${x},${y}) scale(1)"></g>`;
  assert.deepEqual(mirrored([[4, art(306, 592)], [4, art(34, 640)]]).length, 1); // 왼쪽 34,654는 34,640과 겹친다
  assert.deepEqual(mirrored([[2, art(36, 412)], [0, art(36, 200)], [5, art(300, 700)]]).map(d => d[0]), [2]);
  SCENES.forEach(s => assert.ok(mirrored(s.deco).length >= 1, s.name));
});
test('every scene has its own boss face in all three moods', () => {
  assert.equal(BOSS_COUNT, SCENES.length);
  for (const status of ['lock', 'open', 'done']) {
    const faces = SCENES.map((_, i) => bossArt(status, i));
    assert.equal(new Set(faces).size, SCENES.length);
    faces.forEach((f, i) => assert.doesNotMatch(f, /undefined|NaN|null/, `${status} ${SCENES[i].name}`));
  }
  const at = i => zoneSvg(i, [{ type: 'boss', key: 'b', status: 'open', stars: 0 }]);
  assert.ok(at(7).includes(bossArt('open', 7)) && at(12).includes(bossArt('open', 2)));
});
