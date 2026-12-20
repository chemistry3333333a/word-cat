// 영어 듣고 받아 적기 (Web Speech SpeechRecognition). 크롬은 소리를 구글 서버로 보내 알아듣는다
const native = () => globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
const MAX_MS = 15000;
const STATUS = { 'no-speech': 'silent', 'not-allowed': 'denied', 'service-not-allowed': 'denied', 'audio-capture': 'denied', network: 'network', aborted: 'aborted' };

export const canListen = () => !!native();

// 한 번 듣는다. result → { status: 'ok', texts: [후보...] } 또는 { status: 'silent'|'denied'|'network'|'aborted'|'error' }
export function listenOnce({ onStart, onPartial, Recognition = native() } = {}) {
  let rec = null, timer = 0, settled = false, partial = '', problem = '', finish;
  const result = new Promise(resolve => {
    finish = r => { if (settled) return; settled = true; clearTimeout(timer); resolve(r); };
  });
  try {
    rec = new Recognition();
    rec.lang = 'en-US';
    rec.interimResults = true;
    rec.maxAlternatives = 5;
    rec.onstart = () => onStart?.();
    rec.onresult = e => {
      const all = [...e.results];
      partial = all.map(r => r[0].transcript).join(' ').trim();
      if (!all.every(r => r.isFinal)) { onPartial?.(partial); return; }
      const texts = all.length === 1 ? [...all[0]].map(a => a.transcript.trim()) : [partial];
      if (texts.some(Boolean)) finish({ status: 'ok', texts: texts.filter(Boolean) });
    };
    rec.onerror = e => { problem = STATUS[e.error] || 'error'; };
    // 마지막 결과 없이 끝나면 듣던 데까지로 채점한다
    rec.onend = () => finish(problem && problem !== 'silent' ? { status: problem } : partial ? { status: 'ok', texts: [partial] } : { status: 'silent' });
    timer = setTimeout(() => { rec.abort(); finish(partial ? { status: 'ok', texts: [partial] } : { status: 'silent' }); }, MAX_MS);
    rec.start();
  } catch {
    finish({ status: 'error' });
  }
  return {
    result,
    stop() { try { rec?.stop(); } catch { /* 이미 끝남 */ } },
    abort() { try { rec?.abort(); } catch { /* 이미 끝남 */ } finish({ status: 'aborted' }); },
  };
}
