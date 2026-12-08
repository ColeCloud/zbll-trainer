/* GitHub Pages live-reload: poll version.json. No SSE, no /__reload, no /__progress. */
window.ZBLL_STATIC = true;
(function () {
  if (!/^https?:$/.test(location.protocol)) return;
  var current = null, timer = null, INTERVAL = 10000, checking = false;
  function verUrl() { return new URL('version.json?t=' + Date.now(), location.href).href; }
  async function check() {
    if (document.hidden || checking) return;
    checking = true;
    try {
      var r = await fetch(verUrl(), { cache: 'no-store' });
      if (!r.ok) return;
      var j = await r.json();
      var v = j && j.v;
      if (v == null || v === '') return;
      if (current == null) { current = v; return; }
      if (v !== current) {
        try { if (window.__zbll && typeof window.__zbll.saveNow === 'function') window.__zbll.saveNow(); } catch (e) {}
        location.reload();
      }
    } catch (e) {
      /* offline or blocked: stay quiet */
    } finally {
      checking = false;
    }
  }
  function arm() {
    clearInterval(timer);
    timer = setInterval(check, INTERVAL);
    check();
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
  window.addEventListener('focus', check);
  window.addEventListener('pageshow', check);
  window.__zbllPoll = { check: check, get v() { return current; }, get interval() { return INTERVAL; } };
  arm();
})();
