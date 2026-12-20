// 홈·게임 목록·결과가 함께 쓰는 종이 풍경. 지도에서 지금 있는 구역을 따라간다
import { app } from '../app.js';
import { h } from './dom.js';
import { buildMap } from '../core/map.js';
import { SCENES, sceneSvg } from './map-art.js';

export function currentScene() {
  const map = buildMap(app.state, app.basicIndex);
  const zone = map.zones.find(z => z.nodes.some(n => n.id === map.current)) || map.zones.at(-1);
  return { map, zone, scene: (zone?.index || 0) % SCENES.length };
}

// 화면 뒤에 붙박이로 까는 풍경
export const sceneBackdrop = scene => h('div', { class: 'scene-back', style: { background: SCENES[scene].layers.at(-1) }, html: sceneSvg(scene) });

// 풍경 위에 카드를 쌓는 화면. height = 풍경 그림 길이(긴 화면일수록 크게)
export function scenePage(scene, height, ...children) {
  const page = h('div', { class: 'home-screen', style: { background: SCENES[scene].layers.at(-1) } },
    h('div', { class: 'home-page' }, h('div', { class: 'home-bg', html: sceneSvg(scene, height) }), children));
  page.style.setProperty('--accent', SCENES[scene].accent);
  return page;
}
