// 소리 내어 읽기 녹음: 문장을 읽어 녹음하고 원어민 음성과 번갈아 들어 본다
//   녹음은 이 화면에서만 들을 수 있고 기기에 저장하지 않는다. 마이크는 녹음할 때만 켠다
import { h, toast } from './dom.js';
import { speak, stopSpeaking, hasEnglishVoice } from './tts.js';

export const canRecord = () => !!(globalThis.navigator?.mediaDevices?.getUserMedia && globalThis.MediaRecorder);

const MAX_MS = 10000;
let current = null; // 한 번에 하나만 녹음·재생

// 문장 한 줄에 붙이는 녹음 막대. 녹음할 수 없는 기기면 null
export function readAloud(text) {
  if (!canRecord()) return null;
  let url = null, rec = null, stream = null, stopTimer = 0, audio = null;
  const voice = hasEnglishVoice();

  const recBtn = h('button', { class: 'ra-btn ra-rec', 'aria-label': '녹음하기', onclick: e => { e.stopPropagation(); toggle(); } }, '🎙️ 녹음');
  const mineBtn = h('button', { class: 'ra-btn', disabled: true, onclick: e => { e.stopPropagation(); playMine(); } }, '▶ 내 목소리');
  const bothBtn = voice ? h('button', { class: 'ra-btn', disabled: true, onclick: e => { e.stopPropagation(); compare(); } }, '🔁 번갈아') : null;
  const nativeBtn = voice ? h('button', { class: 'ra-btn', onclick: e => { e.stopPropagation(); stopAudio(); speak(text); } }, '🔊 원어민') : null;
  const bar = h('div', { class: 'ra-bar' }, nativeBtn, recBtn, mineBtn, bothBtn);

  const stopAudio = () => { if (audio) { audio.pause(); audio = null; } };
  const playMine = () => new Promise(resolve => {
    if (!url) return resolve();
    stopSpeaking(); stopAudio();
    audio = new Audio(url);
    audio.onended = audio.onerror = () => resolve();
    audio.play().catch(() => resolve());
  });
  async function compare() {
    await speak(text);
    if (bar.isConnected) await playMine();
  }

  async function start() {
    if (current && current !== api) current.stop();
    current = api;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      toast('마이크를 쓸 수 없어. 마이크 허락을 확인해 줘');
      return;
    }
    if (!bar.isConnected) return release();
    const chunks = [];
    rec = new MediaRecorder(stream);
    rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      if (!chunks.length) return release();
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType || 'audio/webm' }));
      release();
      mineBtn.disabled = false;
      if (bothBtn) bothBtn.disabled = false;
      if (bar.isConnected) compare(); // 녹음이 끝나면 바로 원어민 → 내 목소리
    };
    stopSpeaking(); stopAudio();
    rec.start();
    recBtn.textContent = '⏹ 그만';
    recBtn.classList.add('on');
    stopTimer = setTimeout(stop, MAX_MS); // 너무 길어지지 않게
  }
  function stop() {
    clearTimeout(stopTimer);
    if (rec && rec.state !== 'inactive') rec.stop(); else release();
  }
  function release() {
    stream?.getTracks().forEach(t => t.stop());
    stream = null;
    recBtn.textContent = url ? '🎙️ 다시' : '🎙️ 녹음';
    recBtn.classList.remove('on');
    if (current === api) current = null;
  }
  const toggle = () => (rec && rec.state === 'recording' ? stop() : start());

  const api = { el: bar, stop, dispose() { stop(); stopAudio(); if (url) URL.revokeObjectURL(url); url = null; } };
  bar.dispose = api.dispose;
  return api;
}

// 화면을 떠날 때: 켜져 있는 마이크와 소리를 모두 끈다
export function stopReadAloud(root = document) {
  root.querySelectorAll('.ra-bar').forEach(b => b.dispose?.());
}
