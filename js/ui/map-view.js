// 단어 지도와 게임 지도가 함께 쓰는 것: 길 위의 캐릭터
import { app } from '../app.js';
import { avatarOf } from './cheers.js';
import { calm } from './fx.js';
import { catPos, sceneHeight, CAT } from './map-art.js';

// slot번째 칸 옆에 세운다. from(칸 번호)이 있으면 거기서 걸어온다
export function placeCat(scroll, count, slot, from = -1) {
  if (slot < 0) return;
  const H = sceneHeight(count), holder = scroll.querySelector('.mp-cat');
  const bob = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  bob.setAttribute('class', 'mp-bob');
  bob.append(avatarOf(app.state, CAT));
  holder.append(bob);
  const tf = k => { const [x, y] = catPos(k, H); return `translate(${x}px, ${y}px)`; };
  holder.style.transform = tf(slot);
  if (from >= 0 && from < slot && !calm()) {
    holder.animate([{ transform: tf(from) }, { transform: tf(slot) }], { duration: 1100, delay: 350, fill: 'backwards', easing: 'ease-in-out' });
  }
}
