// 자리표시 — Task 14에서 SVG 캐릭터로 교체
export function drawAvatar(character, equipped = {}, size = 110) {
  const el = document.createElement('div');
  el.style.cssText = `width:${size}px;height:${size}px;font-size:${size * 0.7}px;line-height:${size}px;text-align:center`;
  el.textContent = character === 'blocky' ? '🧱' : '🐱';
  return el;
}
