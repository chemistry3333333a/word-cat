import { initApp, app } from './app.js';
import { startRouter } from './ui/router.js';
import { h } from './ui/dom.js';

const placeholder = name => el => el.append(h('div', { class: 'screen' }, h('h2', {}, name), h('p', { class: 'muted' }, `단어 ${app.basicIndex.size}개 로드됨`)));

const routes = {
  home: placeholder('홈'),
};

async function main() {
  await initApp();
  startRouter(routes, document.getElementById('app'));
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  if ('serviceWorker' in navigator && !local) navigator.serviceWorker.register('sw.js');
}
main();
