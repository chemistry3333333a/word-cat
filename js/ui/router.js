// 해시 라우터: '#play/A?x=1' → { pattern:'play/:id', params:{id:'A'}, query:{x:'1'} }
export function parseRoute(hash, patterns) {
  const raw = String(hash || '').replace(/^#\/?/, '');
  const [path, qs = ''] = raw.split('?');
  const query = Object.fromEntries(new URLSearchParams(qs));
  const segs = path.split('/').filter(Boolean);
  for (const pattern of patterns) {
    const ps = pattern.split('/');
    if (ps.length !== segs.length) continue;
    const params = {};
    let ok = true;
    ps.forEach((p, i) => {
      if (p.startsWith(':')) params[p.slice(1)] = decodeURIComponent(segs[i]);
      else if (p !== segs[i]) ok = false;
    });
    if (ok) return { pattern, params, query };
  }
  return { pattern: 'home', params: {}, query: {} };
}

let cleanup = null;

export function startRouter(routes, el) {
  const patterns = Object.keys(routes);
  const render = () => {
    if (typeof cleanup === 'function') { try { cleanup(); } catch (e) { console.error(e); } }
    cleanup = null;
    const r = parseRoute(location.hash, patterns);
    document.querySelectorAll('.modal-back, .overlay-full').forEach(x => x.remove());
    el.replaceChildren();
    el.scrollTop = 0;
    window.scrollTo(0, 0);
    cleanup = routes[r.pattern](el, r.params, r.query) || null;
  };
  window.addEventListener('hashchange', render);
  render();
  return render;
}

// replace: true면 기록을 남기지 않아 뒤로 가기로 게임/결과가 다시 열리지 않는다
export function go(hash, { replace = false } = {}) {
  const h = hash.startsWith('#') ? hash : '#' + hash;
  if (location.hash === h) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else if (replace) location.replace(h);
  else location.hash = h;
}
