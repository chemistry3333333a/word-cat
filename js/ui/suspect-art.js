// 고양이 탐정의 용의자 그림. 키가 다른 사람들이 같은 바닥에 선다(가로 60, 세로 170)
import { HOLDS } from '../core/detective.js';

const SHIRT = { red: '#e5484d', blue: '#3b82f6', green: '#3a9d4f', yellow: '#f5c518' };
const HAIR = { black: '#2b2b33', brown: '#8a5230', blond: '#f0cf6b' };
const FLOOR = 164, STEP = 10;

export function suspectSvg(s) {
  const grow = s.height * STEP;
  const head = FLOOR - 92 - grow;            // 머리 가운데
  const neck = head + 13, hip = neck + 32 + grow * .35;
  const hair = HAIR[s.hair], shirt = SHIRT[s.shirt];
  const back = s.long ? `<path d="M15 ${head}c0-19 30-19 30 0v30c0 4-30 4-30 0z" fill="${hair}"/>`
    : s.girl ? `<path d="M15.500 ${head}c0-19 29-19 29 0v9c0 4-29 4-29 0z" fill="${hair}"/>` : '';
  const bangs = `<path d="M16.500 ${head - 1}c0-19 27-19 27 0-4-6-9-7.500-13.500-7.500S20.500 ${head - 7} 16.500 ${head - 1}z" fill="${hair}"/>`;
  const legs = s.girl
    ? `<path d="M26 ${hip + 8}V${FLOOR - 3}M34 ${hip + 8}V${FLOOR - 3}" stroke="#f4c9a4" stroke-width="5"/><path d="M20 ${hip - 3}h20l5 16H15z" fill="#5b5f77"/>`
    : `<path d="M25.500 ${hip - 3}V${FLOOR - 3}M34.500 ${hip - 3}V${FLOOR - 3}" stroke="#5b5f77" stroke-width="7.500"/>`;
  const hand = hip - 4;
  const hat = s.hat ? `<path d="M16 ${head - 5}c0-15 28-15 28 0z" fill="${SHIRT[s.hat]}" stroke="#24302b" stroke-opacity=".35"/><path d="M14 ${head - 5}h35" stroke="${SHIRT[s.hat]}" stroke-width="4" stroke-linecap="round"/><path d="M16 ${head - 3}h32" stroke="#24302b" stroke-opacity=".35"/>` : '';
  const glasses = s.glasses ? `<g fill="#fff" fill-opacity=".55" stroke="#24302b" stroke-width="1.700"><circle cx="24.500" cy="${head + 2}" r="4.600"/><circle cx="35.500" cy="${head + 2}" r="4.600"/><path d="M29.100 ${head + 2}h1.800"/></g>` : '';
  const held = s.hold ? `<text x="${s.hold === 'balloon' ? 52 : 50}" y="${s.hold === 'balloon' ? hand - 20 : hand + 9}" font-size="17" text-anchor="middle">${HOLDS[s.hold][2]}</text>` : '';
  return `<svg viewBox="0 0 60 170" aria-hidden="true"><ellipse cx="30" cy="${FLOOR}" rx="17" ry="4" fill="#24302b" opacity=".18"/>${back}<g stroke-linecap="round" fill="none">${legs}</g>
<path d="M22 ${neck + 6} 14 ${hand}M38 ${neck + 6}l9 ${hand - neck - 6}" stroke="#f4c9a4" stroke-width="5" stroke-linecap="round"/>
<path d="M21 ${neck}h18c4 0 6 3 6 6l-3 7-3-2V${hip}H21V${neck + 11}l-3 2-3-7c0-3 2-6 6-6z" fill="${shirt}" stroke="#24302b" stroke-opacity=".25"/>
<circle cx="30" cy="${head}" r="13" fill="#fbd9b8"/>${bangs}<circle cx="24.500" cy="${head + 2}" r="1.700" fill="#24302b"/><circle cx="35.500" cy="${head + 2}" r="1.700" fill="#24302b"/><path d="M26.500 ${head + 7.5}q3.500 2.500 7 0" fill="none" stroke="#24302b" stroke-width="1.500" stroke-linecap="round"/>${glasses}${hat}${held}</svg>`;
}
