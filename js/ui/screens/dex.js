// 단어 도감: 외운 단어를 카드로 모아 본다. 묶음을 다 모으면 금색으로 바꾼다
import { app } from '../../app.js';
import { h, toast } from '../dom.js';
import { go } from '../router.js';
import { buildDex, claimGold, hasCard, cardLeft, cardNeed, GOLD_STARS, PACK_SIZE } from '../../core/dex.js';
import { buildMap } from '../../core/map.js';
import { nodeLabel } from '../../core/map-topics.js';
import { hasEnglishVoice, speak, stopSpeaking } from '../tts.js';
import { sfx } from '../sfx.js';
import { burst } from '../fx.js';
import { currentScene, scenePage } from '../scene.js';
import { iconSvg } from '../map-art.js';

export const packLabel = pack => (pack.stage === 'mine' ? { title: `내 단어 ${pack.no + 1}`, icon: 'star' } : nodeLabel({ id: pack.no, words: pack.words }));

export function dexScreen(el) {
  const { state, basicIndex } = app;
  const { scene } = currentScene();
  const nodes = new Map(buildMap(state, basicIndex).nodes.map(n => [n.words[0].key, n]));
  let dex = buildDex(state, basicIndex);
  const first = dex.ready[0] || dex.next;
  let tab = first?.stage || state.settings.basicStartStage, open = first?.id || null;
  if (!dex.books.some(b => b.id === tab)) tab = dex.books[0].id;

  const count = h('small', {});
  const say = h('p', { class: 'dex-say' });
  const tabs = h('div', { class: 'dex-tabs', role: 'tablist' });
  const list = h('div', { class: 'dex-list' });

  function render() {
    dex = buildDex(state, basicIndex);
    count.textContent = `${dex.got}장 모았어`;
    say.textContent = dex.ready.length ? `다 모은 묶음이 ${dex.ready.length}개 있어. 금색으로 바꿔 봐!`
      : dex.next ? `‘${packLabel(dex.next).title}’ ${PACK_SIZE - dex.next.got}장만 더 모으면 완성!`
      : '게임에서 세 번 맞힌 단어가 카드가 돼!';
    tabs.replaceChildren(...dex.books.map(b => h('button', { class: b.id === tab ? 'on' : '', role: 'tab', 'aria-selected': String(b.id === tab), onclick: () => { tab = b.id; open = null; sfx.play('tap'); render(); } },
      b.name, h('small', {}, `${b.got}`))));
    list.replaceChildren(...dex.books.find(b => b.id === tab).packs.map(packEl));
  }

  function packEl(pack) {
    const { title, icon } = packLabel(pack), isOpen = open === pack.id;
    return h('section', { class: `home-panel dex-pack${pack.gold ? ' gold' : pack.full ? ' ready' : ''}`, 'data-pack': pack.id },
      h('button', { class: 'dex-head', 'aria-expanded': String(isOpen), onclick: () => { open = isOpen ? null : pack.id; sfx.play('tap'); render(); } },
        h('span', { class: 'home-medal', html: iconSvg(icon) }),
        h('span', { class: 'grow' },
          h('span', { class: 'home-map-row' }, h('b', {}, title), h('small', {}, pack.gold ? '금색 완성' : `${pack.got} / ${pack.words.length}`)),
          h('span', { class: 'map-seg' }, pack.words.map((_, i) => h('i', { class: i < pack.got ? 'on' : '' }))))),
      pack.full && !pack.gold ? h('button', { class: 'home-start dex-claim', onclick: e => claim(pack, e.currentTarget) }, `금색으로 바꾸기 · 별 ${GOLD_STARS}개`) : null,
      isOpen ? [h('div', { class: 'dex-grid' }, pack.words.map(cardEl)), practice(pack)] : null);
  }

  function cardEl(w) {
    const p = state.progress[w.key], left = cardLeft(p), need = cardNeed(p);
    if (hasCard(p)) return h('button', { class: 'dex-card', onclick: () => detail(w) }, w.emoji ? h('span', { class: 'dex-emoji' }, w.emoji) : null, h('span', {}, h('b', {}, w.en), h('small', {}, w.ko[0])));
    if (!p || p.status === 'new') return h('div', { class: 'dex-card none' }, h('span', {}, h('b', {}, '?'), h('small', {}, '아직 안 배웠어')));
    return h('div', { class: 'dex-card none' }, h('span', {}, h('b', {}, w.en),
      h('small', {}, `${left}번 더 맞히면 카드! `, h('span', { class: 'dex-dots', 'aria-hidden': 'true' }, '●'.repeat(need - left) + '○'.repeat(left)))));
  }

  // 지도에서 열려 있는 칸이면 그 단어로 바로 게임
  function practice(pack) {
    const n = nodes.get(pack.words[0].key);
    if (pack.full || !n || n.status === 'lock' || !n.learned) return null;
    return h('button', { class: 'home-plain dex-go', onclick: () => go(`#play/node?n=${n.id}&m=review&from=dex`) }, '이 단어로 게임하기');
  }

  function claim(pack, btn) {
    if (!claimGold(state, pack)) return;
    app.save();
    const r = btn.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top, { shape: 'star', count: 24, power: 1.4 });
    sfx.play('win');
    toast(`‘${packLabel(pack).title}’ 금색 완성! 별 ${GOLD_STARS}개를 받았어 ✨`);
    render();
  }

  function detail(w) {
    closeDetail();
    const voice = hasEnglishVoice(), close = h('button', { class: 'btn btn-primary', onclick: closeDetail }, '닫기');
    const ov = h('div', { class: 'modal-back dex-over', role: 'dialog', 'aria-label': w.en, onclick: e => { if (e.target === ov) closeDetail(); } },
      h('div', { class: 'modal dex-big' },
        w.emoji ? h('div', { class: 'big-emoji' }, w.emoji) : null,
        h('h2', {}, w.en), h('p', { class: 'dex-ko' }, w.ko.join(', ')),
        w.ex ? h('p', { class: 'dex-ex' }, w.ex, h('small', {}, w.exKo)) : null,
        h('div', { class: 'row' }, voice ? h('button', { class: 'btn', onclick: () => speak(w.ex ? `${w.en}. ${w.ex}` : w.en) }, '🔊 듣기') : null, close)));
    document.body.append(ov);
    close.focus();
    if (voice && state.settings.autoSpeak !== false) speak(w.en);
  }
  function closeDetail() { document.querySelector('.dex-over')?.remove(); stopSpeaking(); }

  el.append(scenePage(scene, 2600,
    h('div', { class: 'home-bar gl-bar' },
      h('button', { class: 'map-back', 'aria-label': '홈으로', onclick: () => go('#home') }, '←'),
      h('div', { class: 'gl-title grow' }, h('h2', {}, '단어 도감'), count)),
    h('div', { class: 'home-panel dex-top' }, say, tabs), list));
  render();
  if (open) list.querySelector(`[data-pack="${open}"]`)?.scrollIntoView({ block: 'center' });
  return closeDetail;
}
