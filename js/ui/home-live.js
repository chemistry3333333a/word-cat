// 홈을 살아 있게: 시간대에 따라 바뀌는 하늘, 떠다니는 구름, 풍경마다 다른 꽃잎·눈·물방울(캐릭터는 live-cat.js)
// 움직임은 css(transform·opacity)만 쓴다. 화면 효과를 끄면 멈춘 그림으로 남는다
import { h } from './dom.js';
import { calm } from './fx.js';

export const partOfDay = hour => (hour < 5 || hour >= 20 ? 'night' : hour < 9 ? 'dawn' : hour < 17 ? 'day' : 'dusk');

// 풍경 번호마다 흩날리는 것: [모양, 색들, 개수]. up: 아래에서 위로
const DRIFT = [
  ['leaf', ['#8cc27a', '#5fa56a', '#d6e59a'], 9], ['spark', ['#fff'], 12], ['spark', ['#fff3cf', '#ffd98a'], 12],
  ['petal', ['#ffd0dd', '#f9aec4', '#fff'], 14], ['snow', ['#fff'], 18], ['leaf', ['#e39a52', '#cf5f3a', '#e7b13f'], 12],
  ['bubble', ['#fff'], 12, 'up'], ['sprinkle', ['#f49ab4', '#8fd0bd', '#f3c34f', '#b98be0'], 14], ['spark', ['#fff', '#ffe9a8'], 16], ['snow', ['#fff'], 8],
];
const DARK_SKY = [4, 8]; // 이미 밤인 풍경
const NO_CLOUD = [4, 6, 8];
const at = (i, n) => ((i * 61 + n * 37) % 100) / 100; // 늘 같은 자리: 다시 그려도 튀지 않게

export function liveSky(scene, hour = new Date().getHours()) {
  const part = DARK_SKY.includes(scene) ? 'day' : partOfDay(hour), night = part === 'night';
  const [shape, colors, count, dir] = night && scene === 0 ? ['firefly', ['#fff2a0'], 14] : DRIFT[scene] || DRIFT[0];
  const bits = Array.from({ length: count }, (_, i) => h('i', { class: `hl-bit ${shape}${dir ? ' up' : ''}`, style: {
    left: `${Math.round(at(i, 1) * 96)}%`, top: ['spark', 'firefly'].includes(shape) ? `${Math.round(6 + at(i, 2) * 80)}%` : null, color: colors[i % colors.length],
    animationDuration: `${(['spark', 'firefly'].includes(shape) ? 2.4 : 8) + at(i, 3) * 6}s`, animationDelay: `${(-at(i, 4) * 14).toFixed(1)}s`, scale: String(.6 + at(i, 5) * .7) } }));
  const stars = night ? Array.from({ length: 16 }, (_, i) => h('i', { class: 'hl-star', style: { left: `${Math.round(at(i, 6) * 97)}%`, top: `${Math.round(at(i, 7) * 46)}%`, animationDelay: `${(-at(i, 8) * 4).toFixed(1)}s` } })) : [];
  const clouds = NO_CLOUD.includes(scene) ? [] : [1, 2, 3].map(n => h('i', { class: `hl-cloud c${n}` }));
  return h('div', { class: `hl-sky ${part}`, 'aria-hidden': 'true' }, h('i', { class: 'hl-glow' }), stars, clouds, bits);
}

// 스크롤하면 풍경이 카드보다 천천히 따라온다. 냥이가 안 보이면 하늘 움직임을 멈춘다(배터리)
export function liveScroll(screen, hero) {
  const bg = screen.querySelector('.home-bg'), sky = screen.querySelector('.hl-sky');
  let raf = 0;
  const move = () => { raf = 0; bg.style.transform = calm() ? '' : `translate3d(0,${Math.round(screen.scrollTop * .28)}px,0)`; };
  const onScroll = () => { raf ||= requestAnimationFrame(move); };
  screen.addEventListener('scroll', onScroll, { passive: true });
  const eye = new IntersectionObserver(([e]) => sky.classList.toggle('rest', !e.isIntersecting), { root: screen });
  eye.observe(hero);
  return () => { screen.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); eye.disconnect(); };
}
