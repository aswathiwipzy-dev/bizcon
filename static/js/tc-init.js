/*!
 * Template Name: Subar – Bootstrap 5 Admin Dashboard Template
 * Author: TogoTheme
 * Author URI: https://themeforest.net/user/togotheme/portfolio
 * Support: NAFIULPUST@GMAIL.COM
 * Description: Subar – Bootstrap 5 Admin Dashboard Template
 * Version: 1.0
 *
 * File:     tc-init.js
 * Purpose:  Initial state.
 * Applies the saved UI preferences to <html> as soon as the page is parsed: the `js` class, theme, density,
 * accent preset, text direction and sidebar state, so the page opens in the right layout.
 * Storage keys: tc-theme (light | dark | system, default light), tc-density (compact),
 * tc-accent (preset name, see assets/scss/base/_tokens.scss), tc-dir (rtl), tc-sidebar (collapsed).
 * Loaded at the end of <body>, before tc-main.js.
 *
 * INDEX
 *   01. Setup and helpers
 *   02. Direction (RTL)
 *   03. Icon rail
 */
(function (d) {

  /* ========== 01. Setup and helpers ========== */
  var h = d.documentElement, t = null, s = null, n = null, a = null, r = null;
  h.classList.add('js', 'tc-preload'); /* tc-preload: no transitions while the saved state is applied */
  try {
    t = localStorage.getItem('tc-theme');
    s = localStorage.getItem('tc-sidebar');
    n = localStorage.getItem('tc-density');
    a = localStorage.getItem('tc-accent');
    r = localStorage.getItem('tc-dir');
  } catch (e) { /* storage unavailable (private mode): use the defaults */ }

  if (t === 'system') t = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  else if (t !== 'light' && t !== 'dark') t = 'light'; /* light is the default */
  h.setAttribute('data-bs-theme', t);

  if (n === 'compact') h.classList.add('tc-compact');
  if (a && /^[a-z]+$/.test(a) && a !== 'teal') h.setAttribute('data-tc-accent', a);
  if (s === 'collapsed') h.classList.add('tc-collapsed');

  /* ========== 02. Direction (RTL) ========== */
  /* TC.applyDirStyles(rtl): swaps Bootstrap's stylesheet for its RTL build (or back). The new file is added next
     to the old one and the old one is removed once the new one has loaded, so the page never shows unstyled.
     The theme CSS (main.css) uses logical properties and needs no swap. Also used by TC.setDir in tc-main.js. */
  var TC = window.TC = window.TC || {};
  var BS = /bootstrap(\.rtl)?\.min\.css(\?.*)?$/;
  TC.applyDirStyles = function (rtl) {
    var links = Array.prototype.filter.call(d.querySelectorAll('link[rel="stylesheet"]'), function (l) { return BS.test(l.getAttribute('href') || ''); });
    var cur = links[links.length - 1];
    if (!cur) return;
    var href = cur.getAttribute('href'), want = href.replace(/bootstrap(\.rtl)?\.min\.css/, rtl ? 'bootstrap.rtl.min.css' : 'bootstrap.min.css');
    if (want === href) return;
    var next = cur.cloneNode(false);
    next.setAttribute('href', want);
    next.addEventListener('load', function () {
      links.forEach(function (l) { if (l.parentNode) l.parentNode.removeChild(l); });
    });
    cur.parentNode.insertBefore(next, cur.nextSibling);
  };
  if (r === 'rtl') {
    h.setAttribute('dir', 'rtl');
    TC.applyDirStyles(true);
  }

  /* ========== 03. Icon rail ========== */
  if (window.matchMedia && (matchMedia('(min-width: 992px) and (max-width: 1199.98px)').matches ||
      (s === 'collapsed' && matchMedia('(min-width: 1200px)').matches))) h.classList.add('tc-rail');

  /* Re-enable transitions after the first frame, so the saved theme does not fade in. */
  window.addEventListener('load', function () {
    (window.requestAnimationFrame || window.setTimeout)(function () { h.classList.remove('tc-preload'); });
  });
})(document);
