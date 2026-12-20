// 효과음(Web Audio 합성)과 진동. settings 객체를 setSfxSettings로 연결.
let ctx = null;
let settings = { sound: true, vibrate: true };
export function setSfxSettings(s) { settings = s; }

const TONES = {
  ok: [[660, 0, 0.08], [880, 0.08, 0.12]],
  bad: [[220, 0, 0.18]],
  combo: [[660, 0, 0.06], [880, 0.06, 0.06], [1100, 0.12, 0.12]],
  levelup: [[523, 0, 0.1], [659, 0.1, 0.1], [784, 0.2, 0.1], [1046, 0.3, 0.25]],
  star1: [[660, 0, 0.14]],
  star2: [[784, 0, 0.14]],
  star3: [[988, 0, 0.1], [1319, 0.09, 0.22]],
  tap: [[440, 0, 0.03]],
  win: [[523, 0, 0.12], [784, 0.12, 0.12], [1046, 0.24, 0.3]],
};

export function play(name) {
  if (!settings.sound) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const now = ctx.currentTime;
    for (const [freq, start, dur] of TONES[name] || []) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = name === 'bad' ? 'square' : 'triangle';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, now + start);
      g.gain.exponentialRampToValueAtTime(0.2, now + start + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      o.connect(g).connect(ctx.destination);
      o.start(now + start);
      o.stop(now + start + dur + 0.02);
    }
  } catch { /* 소리 실패는 무시 */ }
}

export function vibrate(ms = 30) {
  if (settings.vibrate) navigator.vibrate?.(ms);
}

export const sfx = { play, vibrate };
