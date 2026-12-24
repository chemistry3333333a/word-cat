import { initApp, app } from './app.js';
import { startRouter, go } from './ui/router.js';
import { h } from './ui/dom.js';
import { onboardingScreen } from './ui/screens/onboarding.js';
import { homeScreen } from './ui/screens/home.js';
import { gameListScreen } from './ui/screens/gamelist.js';
import { mapScreen } from './ui/screens/map.js';
import { gameMapScreen } from './ui/screens/gamemap.js';
import { verbMapScreen } from './ui/screens/verbmap.js';
import { verbPlayScreen } from './ui/screens/verbplay.js';
import { grammarScreen } from './ui/screens/grammar.js';
import { notesScreen } from './ui/screens/notes.js';
import { dexScreen } from './ui/screens/dex.js';
import { placementScreen } from './ui/screens/placement.js';
import { playScreen } from './ui/screens/play.js';
import { resultScreen } from './ui/screens/result.js';
import { avatarScreen } from './ui/screens/avatar.js';
import { adminScreen } from './ui/screens/admin/index.js';

// 캐릭터를 고르기 전에는 첫 실행 화면으로
const gated = fn => (el, params, query) => {
  if (!app.state.profile.character) return onboardingScreen(el);
  return fn(el, params, query);
};

const routes = {
  home: gated(homeScreen),
  games: gated(gameListScreen),
  map: gated(mapScreen),
  gamemap: gated(gameMapScreen),
  verbmap: gated(verbMapScreen),
  grammar: gated(grammarScreen),
  notes: gated(notesScreen),
  dex: gated(dexScreen),
  placement: gated(placementScreen),
  'verb/:id': gated(verbPlayScreen),
  'play/:id': gated(playScreen),
  result: gated(resultScreen),
  avatar: gated(avatarScreen),
  'admin/:page': gated(adminScreen),
};

async function main() {
  await initApp();
  startRouter(routes, document.getElementById('app'));
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  if ('serviceWorker' in navigator && !local) {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) location.reload(); });
    navigator.serviceWorker.register('sw.js');
  }
}
main().catch(err => {
  console.error(err);
  document.getElementById('app').replaceChildren(h('div', { class: 'screen center' }, h('h2', {}, '앗, 문제가 생겼어 😿'), h('p', { class: 'muted' }, String(err))));
});
export { go };
