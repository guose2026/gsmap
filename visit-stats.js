(function () {
  'use strict';

  var KEY = 'gs_visit_stats_v1';
  var SESSION_GAP = 30 * 60 * 1000; // 30 分钟内的刷新视为同一次访问

  var now = Date.now();
  var prevLast = 0;
  var localCount = 1;

  try {
    var raw = localStorage.getItem(KEY);
    if (raw) {
      var o = JSON.parse(raw);
      if (o && typeof o.count === 'number' && isFinite(o.count)) {
        prevLast = Number(o.last) || 0;
        localCount = now - prevLast < SESSION_GAP ? o.count : o.count + 1;
        if (localCount < 1) localCount = 1;
      }
    }
    localStorage.setItem(KEY, JSON.stringify({ count: localCount, last: now }));
  } catch (e) {
    /* 隐私模式或禁用 localStorage 时退化为本次访问 */
  }

  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function fmt(ts) {
    if (!ts) return '首次访问';
    var d = new Date(ts);
    return pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function num(n) {
    n = Number(n);
    if (!isFinite(n)) return '—';
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  var ICON_EYE = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/></svg>';
  var ICON_USER = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
  var ICON_CLOCK = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>';

  var CSS = [
    /* ===== 侧边栏底部统计区：横线分隔，内联于面板底部 ===== */
    '.gs-visit-footer{',
    '  flex:none;',
    '  border-top:1px solid #dde3ea;',
    '  padding:10px 16px 12px;',
    '  display:flex;flex-direction:column;gap:5px;',
    '  font-size:11px;line-height:1.5;color:#6b7a8c;',
    '  background:transparent;',
    '}',
    '.gs-visit-row{display:flex;align-items:center;gap:6px;min-width:0;white-space:nowrap}',
    '.gs-visit-row svg{flex:none;color:#1565c0;opacity:.8}',
    '.gs-visit-label{color:#6b7a8c}',
    '.gs-visit-num{font-weight:700;color:#0d47a1;font-size:12px;font-variant-numeric:tabular-nums}',
    '.gs-visit-time{color:#37474f;font-variant-numeric:tabular-nums;overflow:hidden;text-overflow:ellipsis}',
    '.gs-visit-unit{color:#6b7a8c}',
    '.gs-visit-dot{color:#c3ccd6;margin:0 2px}',
    '.gs-panel.collapsed .gs-visit-footer{display:none}',

    /* ===== 折叠把手：缩小为半透明小按钮，弱化存在感 ===== */
    /* 展开态：镜像翻转，圆角在左，直角边与侧边栏右缘重合 */
    'body .gs-collapse-handle{',
    '  width:20px;height:38px;',
    '  background:rgba(255,255,255,.55);',
    '  -webkit-backdrop-filter:blur(6px) saturate(140%);backdrop-filter:blur(6px) saturate(140%);',
    '  border:1px solid rgba(21,101,192,.18);',
    '  border-radius:10px 0 0 10px;',
    '  box-shadow:0 2px 8px rgba(13,71,161,.12);',
    '  color:#1565c0;',
    '  left:260px;',
    '}',
    'body .gs-collapse-handle:hover{background:rgba(255,255,255,.88)}',
    'body .gs-collapse-handle svg{width:15px;height:15px}',
    /* 收缩态：保持原有样式不变 */
    'body .gs-collapse-handle.collapsed{left:0;border-radius:0 10px 10px 0}'
  ].join('\n');

  function build() {
    var footer = document.createElement('div');
    footer.className = 'gs-visit-footer';
    footer.setAttribute('aria-label', '访问统计');
    footer.title = '累计访问与独立访客为全站统计；上次访问为当前浏览器上次打开时间';
    footer.innerHTML =
      '<div class="gs-visit-row">' + ICON_EYE +
        '<span class="gs-visit-label">累计访问</span>' +
        '<span class="gs-visit-num" data-k="pv">' + num(localCount) + '</span><span class="gs-visit-unit">次</span>' +
        '<span class="gs-visit-dot">·</span>' + ICON_USER +
        '<span class="gs-visit-label">独立访客</span>' +
        '<span class="gs-visit-num" data-k="uv">—</span><span class="gs-visit-unit">人</span>' +
      '</div>' +
      '<div class="gs-visit-row">' + ICON_CLOCK +
        '<span class="gs-visit-label">上次访问</span>' +
        '<span class="gs-visit-time" title="当前浏览器上一次打开本页的时间">' + fmt(prevLast) + '</span>' +
      '</div>';
    return footer;
  }

  function ensure() {
    var panel = document.querySelector('.gs-panel');
    if (!panel) return false;
    if (panel.querySelector('.gs-visit-footer')) return true;
    panel.appendChild(build());
    return true;
  }

  function injectCss() {
    if (document.getElementById('gs-visit-stats-css')) return;
    var st = document.createElement('style');
    st.id = 'gs-visit-stats-css';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  var lastData = null;

  function renderCounters(data) {
    if (!data) return;
    lastData = data;
    var footer = document.querySelector('.gs-visit-footer');
    if (!footer) return;
    var pv = footer.querySelector('[data-k="pv"]');
    var uv = footer.querySelector('[data-k="uv"]');
    if (pv && data.pv != null) pv.textContent = num(data.pv);
    if (uv && data.uv != null) uv.textContent = num(data.uv);
  }

  function markFallback() {
    var footer = document.querySelector('.gs-visit-footer');
    if (!footer) return;
    var label = footer.querySelector('.gs-visit-label');
    if (label) label.textContent = '本机访问';
    footer.title = '全站统计服务暂不可用，当前显示本机累计访问次数';
  }

  function loadCounters() {
    var host = location.hostname;
    if (host === 'localhost' || host === '127.0.0.1' || host === '') return; // 本地预览不计数
    var url = location.origin + location.pathname;
    if (!/\/$/.test(url)) {
      if (!/\.[a-z0-9]+$/i.test(url)) url += '/';
    }
    try {
      fetch('https://cdn.busuanzi.cc/api.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url, referrer: document.referrer || '' }),
        cache: 'no-store'
      })
        .then(function (r) { return r.json(); })
        .then(function (r) {
          renderCounters({
            pv: r.busuanzi_page_pv != null ? r.busuanzi_page_pv : r.busuanzi_site_pv,
            uv: r.busuanzi_page_uv != null ? r.busuanzi_page_uv : r.busuanzi_site_uv
          });
        })
        .catch(function () { markFallback(); });
    } catch (e) {
      /* fetch 不可用 */
    }
  }

  injectCss();

  if (!ensure()) {
    var tries = 0;
    var timer = setInterval(function () {
      tries += 1;
      if (ensure() || tries > 60) clearInterval(timer);
    }, 300);
  }

  // React 重渲染后若节点被移除，自动补回
  new MutationObserver(function () {
    if (!document.querySelector('.gs-visit-footer')) {
      ensure();
      renderCounters(lastData);
    }
  }).observe(document.body, { childList: true, subtree: true });

  loadCounters();
})();
