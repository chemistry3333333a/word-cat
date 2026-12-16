// 영어 발음 (Web Speech speechSynthesis)
let voice = null;
const listeners = [];

function pickVoice() {
  const vs = globalThis.speechSynthesis?.getVoices?.() || [];
  voice = vs.find(v => v.lang === 'en-US') || vs.find(v => /^en[-_]/i.test(v.lang)) || null;
  if (voice) listeners.splice(0).forEach(cb => cb());
}

if (globalThis.speechSynthesis) {
  pickVoice();
  speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
}

export function hasEnglishVoice() {
  if (!voice) pickVoice();
  return !!voice;
}

export function onVoicesReady(cb) {
  if (hasEnglishVoice()) cb(); else listeners.push(cb);
}

export function speak(text, { rate = 0.9 } = {}) {
  if (!hasEnglishVoice() || !text) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = rate;
  speechSynthesis.speak(u);
}

export function stopSpeaking() {
  globalThis.speechSynthesis?.cancel();
}
