/*!
 * Template Name: Subar – Bootstrap 5 Admin Dashboard Template
 * Author: TogoTheme
 * Author URI: https://themeforest.net/user/togotheme/portfolio
 * Support: NAFIULPUST@GMAIL.COM
 * Description: Subar – Bootstrap 5 Admin Dashboard Template
 * Version: 1.0
 *
 * File:     tc-main.js
 * Purpose:  Core script. Vanilla ES5, no dependencies
 * (uses window.bootstrap from bootstrap.bundle.min.js when present). Classic script, works from file://.
 *
 * INDEX
 *   01. Helpers
 *   02. Reduced motion, css vars, colours
 *   03. Live regions
 *   04. Theme & direction
 *   05. Density & accent presets
 *   06. Toasts
 *   07. Clipboard
 *   08. Password visibility
 *   09. Bootstrap tooltips / popovers
 *   10. Shell
 *   11. Search shortcut
 *   12. Dropdowns
 *   13. "On this page" navigation
 *   14. Data tables
 *   15. Dropzone
 *   16. Form validation
 *   17. Init
 *
 * FILES (load order)
 *   assets/js/bootstrap.bundle.min.js   Bootstrap 5.3 + Popper (vendor)
 *   assets/js/tc-init.js                applies saved theme / direction / sidebar state before the layout is used
 *   assets/js/tc-main.js                this file: core behaviour and the window.TC API
 *   assets/js/chart.umd.min.js          Chart.js (vendor, chart pages only)
 *   assets/js/tc-charts.js              TC.charts helper (chart pages only)
 *   assets/js/pages/tc-*.js             one script per interactive page
 *
 * PUBLIC API  (window.TC; the only global the template defines)
 * --------------------------------------------------------------------------------------------------
 *   TC.version                      "1.0.0"
 *   TC.getTheme()                   -> "light" | "dark" (what is applied now)
 *   TC.getThemePreference()         -> "light" | "dark" | "system" (what the user chose; light is the default)
 *   TC.setTheme(theme, persist)     "light" | "dark" (persist defaults to true: saved in localStorage) or
 *                                      "system" (saved; follows the OS setting, live)
 *   TC.onThemeChange(cb)            cb(theme) after every theme change; returns an unsubscribe fn
 *   TC.getDir() / TC.isRtl()        -> "ltr" | "rtl" / true when the page is right to left
 *   TC.setDir(dir, persist)         "ltr" | "rtl": sets <html dir>, swaps Bootstrap's RTL stylesheet, persists
 *                                      (localStorage "tc-dir") unless persist is false
 *   TC.dirKey(key)                  swaps "ArrowLeft"/"ArrowRight" in RTL, so arrow-key handlers move visually
 *   TC.getDensity() / setDensity(d) "comfortable" | "compact" (html.tc-compact, persisted, site-wide)
 *   TC.accents                      { name: label } of the AA-checked accent presets (CSS in subar.css)
 *   TC.getAccent() / setAccent(n)   current preset / apply + persist a preset site-wide ("teal" = default)
 *   TC.cssVar(name, el)             computed value of a custom property ("--tc-primary" or "tc-primary")
 *   TC.color(value, alpha)          resolve any CSS colour / "var(--tc-x)" / "--tc-x" to "rgb(a)(...)"
 *   TC.reducedMotion()              -> true when the user prefers reduced motion
 *   TC.announce(msg, politeness)    speak a message via a persistent live region ("polite"|"assertive")
 *   TC.toast({title, message, variant, duration|delay, sticky|autohide:false, position, actions})
 *                                      show a toast (variant: primary|success|warning|danger|info; position:
 *                                      top-left|top-center|top-right|bottom-left|bottom-center|bottom-right;
 *                                      actions: [{label, onClick(event, toastEl) (return false to keep it open)}]);
 *                                      returns the toast element (toastEl.sbDismiss() closes it). One aria-live
 *                                      stack per position. TC.toast.clear() dismisses all.
 *   TC.copy(text)                   -> Promise<boolean>; clipboard API with execCommand fallback (file://)
 *   TC.init(root)                   (re)initialise all data hooks inside root (idempotent). Call after
 *                                      injecting HTML that uses the hooks below.
 *   TC.table(tableEl)               -> data-table API { refresh(), sort(col, dir), filter(q), filterColumn(col, v),
 *                                         where(name, fn|null), page(n), selected(), rows(), filteredRows(),
 *                                         visibleRows(), state() } (initialises the table if needed)
 *   TC.contextMenu(trigger, menu)   -> { show(x, y), hide(refocus) } (same as [data-tc-context-menu])
 *   TC.sidebar                      { open(), close(), toggle(), collapse(bool) }
 *   TC.charts                       defined by assets/js/charts.js (pages with libs="chart")
 *
 * DATA HOOKS (markup only, no page JS needed)
 * --------------------------------------------------------------------------------------------------
 *   [data-theme-toggle]                button that flips light/dark (aria-pressed kept in sync)
 *   [data-dir-toggle]                  button that flips LTR/RTL (aria-pressed kept in sync)
 *   [data-tc-search]                   the topbar search input focused by Ctrl+K / Cmd+K
 *   [data-bs-toggle="tooltip|popover"] Bootstrap tooltips/popovers, initialised once
 *   table[data-tc-table]               progressive data table:
 *       data-page-size="10"            rows per page (omit or 0: no paging)
 *       data-empty-text="..."          message for the "no results" row
 *       th[data-sort="text|number|date"]  sortable column (cells may carry data-value="sortable value")
 *       [data-tc-table-search="#id"]   text input filtering the table
 *       [data-tc-table-filter="#id"][data-filter-col="3"]  select filtering one column (exact, case-insensitive)
 *       [data-tc-table-tabs="#id"][data-filter-col="3"]    button group (button[data-value], "" = all) doing the same
 *       [data-tc-table-size="#id"]     select changing the page size
 *       [data-tc-table-pager="#id"]    container that receives the result count + pagination
 *       [data-tc-select-all] / [data-tc-select]  header / row checkboxes
 *       [data-tc-bulk="#id"]           element shown while rows are selected; [data-tc-selected-count] inside
 *       Event: "tc:selection" on the table, detail { count, rows }
 *   [data-tc-dropzone]                 file drop area around an input[type=file] (see CORE-API.md):
 *       data-max-size="5MB" data-accept=".png,image/*" data-max-files="3"; event "tc:files" detail {files}
 *   [data-tc-toggle-password="#id"]    show/hide a password field (aria-pressed)
 *   [data-tc-copy="#id"] | [data-tc-copy-text="literal"]   copy to clipboard with feedback
 *   form[data-tc-validate]             Constraint-Validation-API helper: adds .was-validated, sets aria-invalid,
 *                                      focuses the first invalid field, announces the error count.
 *       [data-tc-match="#password"]    field must equal another field (data-tc-match-message="...")
 *       [data-tc-form-summary]         element that receives the "N fields need attention" text
 *       data-tc-success="..."          toast text on valid submit (forms without an action never navigate)
 *       Event: "tc:valid" (cancelable) on the form when it passes validation
 *   li[data-tc-submenu] > .dropdown-item + .dropdown-menu   nested sub-menu (hover/click/Arrow keys, flips at the edge)
 *   [data-tc-context-menu="#menu"]     right-click / Menu key / Shift+F10 opens a hidden ul.dropdown-menu there
 *   [data-tc-menu-search]              input inside a .dropdown-menu: ArrowDown enters the items, ArrowUp returns
 *   [data-tc-fixed-dropdown]           dropdowns inside use Popper "fixed" (automatic inside .table-responsive)
 *   nav[data-tc-toc]                   "On this page" links: highlights the section in view
 *   Shell: [data-sidebar-toggle] [data-sidebar-close] [data-sidebar-backdrop] [data-sidebar-collapse]
 *
 * Document events: "tc:themechange" { theme }, "tc:dirchange" { dir }, "tc:accentchange" { accent },
 * "tc:densitychange" { density }.
 */
(function () {
  'use strict';

  var TC = window.TC = window.TC || {};
  var doc = document;
  var root = doc.documentElement;
  var uid = 0;

  TC.version = '1.0.0';

  /* ========== 01. Helpers ========== */
  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function mq(q) {
    return window.matchMedia ? window.matchMedia(q) : { matches: false, addListener: function () {} };
  }
  function onMq(m, fn) {
    if (m.addEventListener) m.addEventListener('change', fn);
    else if (m.addListener) m.addListener(fn);
  }
  function store(key, value) {
    try {
      if (arguments.length > 1) { localStorage.setItem(key, value); return value; }
      return localStorage.getItem(key);
    } catch (e) { return null; }
  }
  function unstore(key) { try { localStorage.removeItem(key); } catch (e) { /* storage unavailable */ } }
  function emit(target, name, detail, cancelable) {
    var ev;
    try { ev = new CustomEvent(name, { bubbles: true, cancelable: !!cancelable, detail: detail }); }
    catch (e) { ev = doc.createEvent('CustomEvent'); ev.initCustomEvent(name, true, !!cancelable, detail); }
    return target.dispatchEvent(ev);
  }
  function el(tag, cls, text) {
    var n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function icon(name) { var i = el('i', name); i.setAttribute('aria-hidden', 'true'); return i; }
  function once(node, key) {
    if (!node || node['__sb' + key]) return false;
    node['__sb' + key] = true;
    return true;
  }
  function visible(node) { return !!(node.offsetWidth || node.offsetHeight || node.getClientRects().length); }
  function focusables(ctx) {
    return $$('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])', ctx)
      .filter(visible);
  }
  function resolveTarget(sel) {
    if (!sel) return null;
    try { return doc.querySelector(sel); } catch (e) { return null; }
  }

  /* ========== 02. Reduced motion, css vars, colours ========== */
  var motionMq = mq('(prefers-reduced-motion: reduce)');
  TC.reducedMotion = function () { return !!motionMq.matches; };

  TC.cssVar = function (name, node) {
    if (name.indexOf('--') !== 0) name = '--' + name;
    return getComputedStyle(node || root).getPropertyValue(name).trim();
  };

  var probe = null;
  function parseColor(str) {
    var m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i.exec(str);
    if (m) return [+m[1], +m[2], +m[3], m[4] == null ? 1 : (m[4].slice(-1) === '%' ? parseFloat(m[4]) / 100 : +m[4])];
    m = /^color\(srgb\s+([\d.e-]+)\s+([\d.e-]+)\s+([\d.e-]+)(?:\s*\/\s*([\d.]+%?))?\s*\)$/i.exec(str);
    if (m) return [m[1] * 255, m[2] * 255, m[3] * 255, m[4] == null ? 1 : (m[4].slice(-1) === '%' ? parseFloat(m[4]) / 100 : +m[4])];
    return null;
  }
  TC.color = function (value, alpha) {
    if (!value) return '';
    if (value.indexOf('--') === 0) value = 'var(' + value + ')';
    if (!probe) {
      probe = el('span', 'tc-color-probe');
      probe.setAttribute('aria-hidden', 'true');
      (doc.body || root).appendChild(probe);
    }
    probe.style.color = '';
    probe.style.color = value;
    var c = parseColor(getComputedStyle(probe).color);
    if (!c) return value;
    var a = alpha == null ? c[3] : c[3] * alpha;
    var r = Math.round(c[0]), g = Math.round(c[1]), b = Math.round(c[2]);
    return a >= 1 ? 'rgb(' + r + ', ' + g + ', ' + b + ')' : 'rgba(' + r + ', ' + g + ', ' + b + ', ' + Math.round(a * 1000) / 1000 + ')';
  };

  /* ========== 03. Live regions ========== */
  var regions = {};
  function region(kind) {
    if (regions[kind]) return regions[kind];
    var r = el('div', 'visually-hidden');
    r.setAttribute('aria-live', kind);
    r.setAttribute('aria-atomic', 'true');
    if (kind === 'assertive') r.setAttribute('role', 'alert');
    doc.body.appendChild(r);
    regions[kind] = r;
    return r;
  }
  TC.announce = function (message, politeness) {
    var r = region(politeness === 'assertive' ? 'assertive' : 'polite');
    r.textContent = '';
    setTimeout(function () { r.textContent = message; }, 60);
  };

  /* ========== 04. Theme & direction ========== */
  var themeCbs = [];
  var THEME_KEY = 'tc-theme';
  function syncThemeToggles() {
    var dark = TC.getTheme() === 'dark';
    $$('[data-theme-toggle]').forEach(function (b) { b.setAttribute('aria-pressed', String(dark)); });
  }
  var darkMq = mq('(prefers-color-scheme: dark)');
  function osTheme() { return darkMq.matches ? 'dark' : 'light'; }
  TC.getTheme = function () { return root.getAttribute('data-bs-theme') === 'dark' ? 'dark' : 'light'; };
  TC.getThemePreference = function () { var s = store(THEME_KEY); return s === 'light' || s === 'dark' || s === 'system' ? s : 'light'; };
  TC.setTheme = function (theme, persist) {
    if (theme === 'system') { store(THEME_KEY, 'system'); theme = osTheme(); persist = false; }
    theme = theme === 'dark' ? 'dark' : 'light';
    if (persist !== false) store(THEME_KEY, theme);
    var changed = root.getAttribute('data-bs-theme') !== theme;
    root.setAttribute('data-bs-theme', theme);
    syncThemeToggles();
    if (!changed) return;
    themeCbs.slice().forEach(function (cb) {
      try { cb(theme); } catch (e) { setTimeout(function () { throw e; }); }
    });
    emit(doc, 'tc:themechange', { theme: theme });
  };
  TC.onThemeChange = function (cb) {
    if (typeof cb === 'function') themeCbs.push(cb);
    return function () { var i = themeCbs.indexOf(cb); if (i > -1) themeCbs.splice(i, 1); };
  };
  doc.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-theme-toggle]');
    if (t) TC.setTheme(TC.getTheme() === 'dark' ? 'light' : 'dark');
  });
  onMq(darkMq, function () {
    if (TC.getThemePreference() === 'system') TC.setTheme(osTheme(), false);
  });
  syncThemeToggles();

  /* Direction: html[dir="rtl"]. The theme CSS uses logical properties; Bootstrap's RTL build is swapped in
     by TC.applyDirStyles (tc-init.js). */
  var DIR_KEY = 'tc-dir';
  function syncDirToggles() {
    var rtl = TC.isRtl();
    $$('[data-dir-toggle]').forEach(function (b) { b.setAttribute('aria-pressed', String(rtl)); });
  }
  TC.getDir = function () { return (root.getAttribute('dir') || '').toLowerCase() === 'rtl' ? 'rtl' : 'ltr'; };
  TC.isRtl = function () { return TC.getDir() === 'rtl'; };
  TC.dirKey = function (key) {
    if (!TC.isRtl()) return key;
    return key === 'ArrowLeft' ? 'ArrowRight' : key === 'ArrowRight' ? 'ArrowLeft' : key;
  };
  TC.setDir = function (dir, persist) {
    dir = dir === 'rtl' ? 'rtl' : 'ltr';
    if (persist !== false) { if (dir === 'rtl') store(DIR_KEY, 'rtl'); else unstore(DIR_KEY); }
    var changed = TC.getDir() !== dir;
    root.setAttribute('dir', dir);
    if (TC.applyDirStyles) TC.applyDirStyles(dir === 'rtl');
    syncDirToggles();
    if (changed) emit(doc, 'tc:dirchange', { dir: dir });
  };
  doc.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-dir-toggle]');
    if (t) TC.setDir(TC.isRtl() ? 'ltr' : 'rtl');
  });
  syncDirToggles();

  /* ========== 05. Density & accent presets ==========
   applied before first paint by the head script) */
  var DENSITY_KEY = 'tc-density', ACCENT_KEY = 'tc-accent';
  /* Names must match the [data-tc-accent] presets in subar.css (every pair there is AA-checked). */
  TC.accents = { teal: 'Teal (default)', indigo: 'Indigo', violet: 'Violet', rose: 'Rose', blue: 'Blue', orange: 'Amber' };
  TC.getDensity = function () { return root.classList.contains('tc-compact') ? 'compact' : 'comfortable'; };
  TC.setDensity = function (d, persist) {
    var compact = d === 'compact';
    root.classList.toggle('tc-compact', compact);
    if (persist !== false) { if (compact) store(DENSITY_KEY, 'compact'); else unstore(DENSITY_KEY); }
    emit(doc, 'tc:densitychange', { density: compact ? 'compact' : 'comfortable' });
  };
  TC.getAccent = function () { var a = root.getAttribute('data-tc-accent'); return a && Object.prototype.hasOwnProperty.call(TC.accents, a) ? a : 'teal'; };
  TC.setAccent = function (name, persist) {
    if (!Object.prototype.hasOwnProperty.call(TC.accents, name)) name = 'teal';
    var changed = TC.getAccent() !== name;
    if (name === 'teal') root.removeAttribute('data-tc-accent'); else root.setAttribute('data-tc-accent', name);
    if (persist !== false) { if (name === 'teal') unstore(ACCENT_KEY); else store(ACCENT_KEY, name); }
    if (changed) emit(doc, 'tc:accentchange', { accent: name });
    return name;
  };
  /* Another tab changed a preference: follow it */
  window.addEventListener('storage', function (e) {
    if (e.key === THEME_KEY) TC.setTheme(e.newValue === 'system' ? osTheme() : e.newValue === 'dark' ? 'dark' : 'light', false);
    else if (e.key === DENSITY_KEY) TC.setDensity(e.newValue, false);
    else if (e.key === ACCENT_KEY) TC.setAccent(e.newValue || 'teal', false);
  });

  /* ========== 06. Toasts ========== */
  var stacks = {};
  var POSITIONS = { 'top-left': 'tl', 'top-center': 'tc', 'top-right': 'tr', 'bottom-left': 'bl', 'bottom-center': 'bc', 'bottom-right': 'br' };
  function toastStack(pos) {
    pos = POSITIONS[pos] || (/^(t|b)(l|c|r)$/.test(pos || '') ? pos : 'br');
    if (stacks[pos]) return stacks[pos];
    var st = el('div', 'tc-toast-stack' + (pos === 'br' ? '' : ' pos-' + pos));
    st.setAttribute('aria-live', 'polite');
    st.setAttribute('aria-relevant', 'additions');
    doc.body.appendChild(st);
    stacks[pos] = st;
    return st;
  }
  var TOAST_ICONS = { primary: 'fa-solid fa-bell', success: 'fa-solid fa-circle-check', warning: 'fa-solid fa-triangle-exclamation', danger: 'fa-solid fa-circle-xmark', info: 'fa-solid fa-circle-info' };
  TC.toast = function (opts) {
    opts = typeof opts === 'string' ? { message: opts } : (opts || {});
    var variant = TOAST_ICONS[opts.variant] ? opts.variant : 'primary';
    var t = el('div', 'toast tc-toast ' + variant);
    t.setAttribute('aria-atomic', 'true');
    var body = el('div', 'tc-toast-body');
    var tile = el('span', 'tc-icon-tile sm round ' + variant);
    tile.appendChild(icon(TOAST_ICONS[variant]));
    var text = el('div', 'tc-toast-text');
    if (opts.title) text.appendChild(el('strong', 'tc-toast-title', opts.title));
    if (opts.message) text.appendChild(el('span', 'tc-toast-message', opts.message));
    var close = el('button', 'btn-close');
    close.type = 'button';
    close.setAttribute('aria-label', 'Dismiss notification');
    close.setAttribute('data-bs-dismiss', 'toast');
    var inst = null;
    function remove() { if (t.parentNode) t.parentNode.removeChild(t); }
    function dismiss() { if (inst) inst.hide(); else remove(); }
    t.sbDismiss = dismiss;
    var actions = (opts.actions || []).filter(function (a) { return a && a.label; });
    if (actions.length) {
      var bar = el('div', 'tc-toast-actions');
      actions.forEach(function (a, i) {
        var b = el('button', 'btn btn-sm ' + (a.className || (i === 0 ? 'tc-btn-soft' : 'tc-btn-ghost')), a.label);
        b.type = 'button';
        b.addEventListener('click', function (e) {
          var keep = typeof a.onClick === 'function' ? a.onClick(e, t) : undefined;
          if (keep !== false) dismiss();
        });
        bar.appendChild(b);
      });
      text.appendChild(bar);
    }
    body.appendChild(tile); body.appendChild(text); body.appendChild(close);
    t.appendChild(body);
    toastStack(opts.position).appendChild(t);
    var delay = opts.duration || opts.delay || (actions.length ? 8000 : 5000);
    var autohide = !(opts.sticky || opts.autohide === false);
    if (window.bootstrap && window.bootstrap.Toast) {
      t.addEventListener('hidden.bs.toast', remove);
      inst = new window.bootstrap.Toast(t, { delay: delay, autohide: autohide, animation: !TC.reducedMotion() });
      inst.show();
    } else {
      t.classList.add('show');
      close.addEventListener('click', remove);
      if (autohide) setTimeout(remove, delay);
    }
    return t;
  };
  /* Dismiss every visible toast (all positions) */
  TC.toast.clear = function () {
    Object.keys(stacks).forEach(function (k) { $$('.toast', stacks[k]).forEach(function (t) { if (t.sbDismiss) t.sbDismiss(); }); });
  };

  /* ========== 07. Clipboard ========== */
  function legacyCopy(text) {
    var ta = el('textarea', 'tc-copy-buffer');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.setAttribute('aria-hidden', 'true');
    ta.tabIndex = -1;
    doc.body.appendChild(ta);
    var active = doc.activeElement;
    ta.select();
    var ok = false;
    try { ok = doc.execCommand('copy'); } catch (e) { ok = false; }
    doc.body.removeChild(ta);
    if (active && active.focus) active.focus();
    return ok;
  }
  TC.copy = function (text) {
    text = String(text == null ? '' : text);
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  };
  doc.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-tc-copy], [data-tc-copy-text]');
    if (!btn) return;
    e.preventDefault();
    var target = resolveTarget(btn.getAttribute('data-tc-copy'));
    var text = btn.hasAttribute('data-tc-copy-text') ? btn.getAttribute('data-tc-copy-text')
      : target ? ('value' in target && target.value !== undefined ? target.value : target.textContent) : '';
    TC.copy(text).then(function (ok) {
      if (ok) {
        btn.classList.add('is-copied');
        var i = btn.querySelector('.fa-solid, .fa-regular');
        var label = btn.querySelector('[data-tc-copy-label]');
        var prevIcon = i && i.className, prevLabel = label && label.textContent;
        if (i) i.className = 'fa-solid fa-check';
        if (label) label.textContent = 'Copied';
        TC.announce('Copied to clipboard');
        clearTimeout(btn.__sbCopyTimer);
        btn.__sbCopyTimer = setTimeout(function () {
          btn.classList.remove('is-copied');
          if (i) i.className = prevIcon;
          if (label) label.textContent = prevLabel;
        }, 1600);
      } else {
        if (target && window.getSelection) {
          var range = doc.createRange();
          range.selectNodeContents(target);
          var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
        }
        TC.toast({ title: 'Copy not available', message: 'The text is selected: press ' + (isMac ? 'Cmd' : 'Ctrl') + '+C to copy it.', variant: 'warning' });
      }
    });
  });

  /* ========== 08. Password visibility ========== */
  doc.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-tc-toggle-password]');
    if (!btn) return;
    var input = resolveTarget(btn.getAttribute('data-tc-toggle-password'));
    if (!input) { var wrap = btn.closest('.input-group, .tc-password'); input = wrap && wrap.querySelector('input'); }
    if (!input) return;
    var show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    btn.setAttribute('aria-pressed', String(show));
    var i = btn.querySelector('.fa-solid, .fa-regular');
    if (i) { i.classList.toggle('fa-eye', !show); i.classList.toggle('fa-eye-slash', show); }
  });
  function initPasswordToggles(ctx) {
    $$('[data-tc-toggle-password]', ctx).forEach(function (btn) {
      if (!once(btn, 'pw')) return;
      if (!btn.hasAttribute('aria-pressed')) btn.setAttribute('aria-pressed', 'false');
      var sel = btn.getAttribute('data-tc-toggle-password');
      if (sel && sel.charAt(0) === '#') btn.setAttribute('aria-controls', sel.slice(1));
    });
  }

  /* ========== 09. Bootstrap tooltips / popovers ========== */
  function initBootstrap(ctx) {
    if (!window.bootstrap) return;
    $$('[data-bs-toggle="tooltip"]', ctx).forEach(function (n) { if (once(n, 'tt')) window.bootstrap.Tooltip.getOrCreateInstance(n); });
    $$('[data-bs-toggle="popover"]', ctx).forEach(function (n) { if (once(n, 'po')) window.bootstrap.Popover.getOrCreateInstance(n); });
  }

  /* ========== 10. Shell (sidebar groups, rail flyouts, drawer, collapse) ========== */
  var isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || '');
  var side = $('#tc-sidebar');
  TC.sidebar = { open: function () {}, close: function () {}, toggle: function () {}, collapse: function () {} };

  if (side) (function () {
    var mqDesktop = mq('(min-width: 992px)');
    var mqRail = mq('(min-width: 992px) and (max-width: 1199.98px)');
    var mqWide = mq('(min-width: 1200px)');
    var main = $('.tc-main');
    var nav = $('.tc-nav', side);
    var openBtn = $('[data-sidebar-toggle]');
    var closeBtn = $('[data-sidebar-close]', side);
    var backdrop = $('[data-sidebar-backdrop]');
    var colBtn = $('[data-sidebar-collapse]');
    var groups = $$('.tc-nav-group', side);
    var drawerOpen = false;
    var lastFocus = null;
    var flyout = null;

    function isDrawer() { return !mqDesktop.matches; }
    function isRail() { return mqDesktop.matches && root.classList.contains('tc-rail'); }
    function toggleOf(g) { return $('.tc-nav-toggle', g); }

    /* Rail tooltip (labels stay in the accessibility tree; this is visual only) */
    var tip = el('div', 'tc-rail-tip');
    tip.setAttribute('aria-hidden', 'true');
    tip.hidden = true;
    doc.body.appendChild(tip);
    function hideTip() { tip.hidden = true; }
    function showTip(link) {
      if (!isRail()) return;
      var g = link.closest('.tc-nav-group');
      if (g && g === flyout) return;
      var label = $('.tc-text', link);
      if (!label) return;
      tip.textContent = label.textContent;
      var r = link.getBoundingClientRect();
      tip.style.top = (r.top + r.height / 2) + 'px';
      tip.hidden = false;
      var sr = side.getBoundingClientRect();
      tip.style.left = (TC.isRtl() ? sr.left - 10 - tip.offsetWidth : sr.right + 10) + 'px';
    }
    side.addEventListener('mouseover', function (e) { var l = e.target.closest('.tc-nav-link'); if (l) showTip(l); });
    side.addEventListener('mouseout', function (e) { var l = e.target.closest('.tc-nav-link'); if (l && !l.contains(e.relatedTarget)) hideTip(); });
    side.addEventListener('focusin', function (e) { if (e.target.classList.contains('tc-nav-link')) showTip(e.target); else hideTip(); });
    side.addEventListener('focusout', hideTip);

    function syncGroups() {
      var rail = isRail();
      groups.forEach(function (g) {
        var b = toggleOf(g);
        if (b) b.setAttribute('aria-expanded', String(rail ? g === flyout : g.classList.contains('is-open')));
      });
    }

    /* Flyouts (rail mode only). position:fixed escapes the sidebar's scroll container. */
    function placeFlyout(g) {
      var b = toggleOf(g), sub = $('.tc-subnav', g);
      if (!b || !sub) return;
      var r = b.getBoundingClientRect(), s = side.getBoundingClientRect();
      var top = Math.max(12, r.top - 6);
      sub.style.setProperty('--tc-flyout-left', (TC.isRtl() ? s.left - 8 - sub.offsetWidth : s.right + 8) + 'px');
      sub.style.setProperty('--tc-flyout-top', top + 'px');
      var h = sub.offsetHeight, maxTop = window.innerHeight - h - 12;
      if (top > maxTop) sub.style.setProperty('--tc-flyout-top', Math.max(12, maxTop) + 'px');
    }
    function openFlyout(g) {
      closeFlyout(false);
      flyout = g;
      g.classList.add('is-flyout');
      hideTip();
      placeFlyout(g);
      syncGroups();
    }
    function closeFlyout(returnFocus) {
      if (!flyout) return;
      var g = flyout;
      flyout = null;
      g.classList.remove('is-flyout');
      syncGroups();
      if (returnFocus) { var b = toggleOf(g); if (b) b.focus(); }
    }

    groups.forEach(function (g) {
      var b = toggleOf(g);
      if (!b) return;
      b.addEventListener('click', function () {
        if (isRail()) { if (flyout === g) closeFlyout(false); else openFlyout(g); return; }
        g.classList.toggle('is-open');
        syncGroups();
      });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown' && isRail()) {
          e.preventDefault();
          if (flyout !== g) openFlyout(g);
          var first = $('.tc-nav-sublink', g);
          if (first) first.focus();
        }
      });
      $('.tc-subnav', g) && $('.tc-subnav', g).addEventListener('keydown', function (e) {
        if (!isRail() || flyout !== g || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
        var links = $$('.tc-nav-sublink', g), i = links.indexOf(doc.activeElement);
        if (i < 0) return;
        e.preventDefault();
        links[(i + (e.key === 'ArrowDown' ? 1 : links.length - 1)) % links.length].focus();
      });
    });
    doc.addEventListener('pointerdown', function (e) { if (flyout && !flyout.contains(e.target)) closeFlyout(false); });
    doc.addEventListener('focusin', function (e) { if (flyout && !flyout.contains(e.target)) closeFlyout(false); });
    if (nav) nav.addEventListener('scroll', function () { closeFlyout(false); hideTip(); }, { passive: true });
    window.addEventListener('resize', function () { if (flyout) placeFlyout(flyout); hideTip(); });

    /* Drawer (< 992px) */
    function setInert() {
      var hide = isDrawer() && !drawerOpen;
      side.inert = hide;
      if (hide) side.setAttribute('inert', ''); else side.removeAttribute('inert');
      if (main) {
        main.inert = drawerOpen;
        if (drawerOpen) main.setAttribute('inert', ''); else main.removeAttribute('inert');
      }
    }
    function setDrawer(open, restoreFocus) {
      if (open && !isDrawer()) return;
      if (open === drawerOpen) return;
      drawerOpen = open;
      if (open) lastFocus = doc.activeElement;
      root.classList.toggle('tc-drawer-open', open);
      if (openBtn) openBtn.setAttribute('aria-expanded', String(open));
      if (backdrop) backdrop.hidden = !open;
      setInert();
      if (open) {
        var target = closeBtn && visible(closeBtn) ? closeBtn : focusables(side)[0];
        if (target) target.focus();
      } else if (restoreFocus) {
        var back = lastFocus && doc.contains(lastFocus) && visible(lastFocus) ? lastFocus : openBtn;
        if (back) back.focus();
      }
    }
    if (openBtn) openBtn.addEventListener('click', function () { setDrawer(!drawerOpen, true); });
    if (closeBtn) closeBtn.addEventListener('click', function () { setDrawer(false, true); });
    if (backdrop) backdrop.addEventListener('click', function () { setDrawer(false, true); });
    side.addEventListener('keydown', function (e) {
      if (!drawerOpen || e.key !== 'Tab') return;
      var f = focusables(side);
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    /* Collapse (>= 1200px), persisted */
    function syncCollapseBtn() {
      if (!colBtn) return;
      var c = root.classList.contains('tc-collapsed');
      colBtn.setAttribute('aria-expanded', String(!c));
      var label = $('[data-sidebar-collapse-label]', colBtn);
      if (label) label.textContent = c ? 'Expand sidebar' : 'Collapse sidebar';
      var i = $('.fa-solid, .fa-regular', colBtn);
      if (i) { i.classList.toggle('fa-angles-left', !c); i.classList.toggle('fa-angles-right', c); }
    }
    var animTimer = 0;
    function setCollapsed(c) {
      /* html.tc-animate switches the width / margin / label transitions on for this one change */
      if (!TC.reducedMotion()) {
        root.classList.add('tc-animate');
        clearTimeout(animTimer);
        animTimer = setTimeout(function () { root.classList.remove('tc-animate'); }, 500);
      }
      root.classList.toggle('tc-collapsed', !!c);
      store('tc-sidebar', c ? 'collapsed' : 'expanded');
      applyMode();
    }
    if (colBtn) colBtn.addEventListener('click', function () { setCollapsed(!root.classList.contains('tc-collapsed')); });

    function applyMode() {
      var rail = mqRail.matches || (mqWide.matches && root.classList.contains('tc-collapsed'));
      root.classList.toggle('tc-rail', rail);
      closeFlyout(false);
      hideTip();
      if (!isDrawer() && drawerOpen) setDrawer(false, false);
      setInert();
      syncGroups();
      syncCollapseBtn();
    }
    onMq(mqDesktop, applyMode);
    onMq(mqRail, applyMode);
    onMq(mqWide, applyMode);

    doc.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' && e.key !== 'Esc') return;
      if (flyout) { e.preventDefault(); closeFlyout(true); return; }
      if (drawerOpen) { e.preventDefault(); setDrawer(false, true); }
    });

    TC.sidebar = {
      open: function () { setDrawer(true, false); },
      close: function () { setDrawer(false, true); },
      toggle: function () { setDrawer(!drawerOpen, true); },
      collapse: function (c) { setCollapsed(c === undefined ? true : !!c); }
    };
    TC.sidebar.isOpen = function () { return drawerOpen; };
    applyMode();

    /* Keep the active link in view inside the sidebar scroll area */
    var active = $('.tc-nav [aria-current="page"]', side);
    if (active && nav && !isDrawer()) {
      var ar = active.getBoundingClientRect(), nr = nav.getBoundingClientRect();
      if (ar.bottom > nr.bottom) nav.scrollTop += ar.bottom - nr.bottom + nr.height / 3;
    }
  })();

  /* ========== 11. Search shortcut (Ctrl+K / Cmd+K) ========== */
  $$('[data-tc-kbd-hint]').forEach(function (k) { k.textContent = isMac ? '⌘K' : 'Ctrl K'; });
  $$('[data-tc-search]').forEach(function (s) { s.setAttribute('aria-keyshortcuts', isMac ? 'Meta+K' : 'Control+K'); });
  doc.addEventListener('keydown', function (e) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || (e.key !== 'k' && e.key !== 'K')) return;
    var input = $('[data-tc-search]');
    if (!input) return;
    e.preventDefault();
    if (TC.sidebar.isOpen && TC.sidebar.isOpen()) TC.sidebar.close();
    input.focus();
    if (input.select) input.select();
  });
  $$('[data-tc-search]').forEach(function (input) {
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' || e.key === 'Esc') { if (input.value) input.value = ''; else input.blur(); }
    });
  });
  $$('[data-tc-search-form]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = $('input', f), q = input ? input.value.trim() : '';
      if (q) TC.toast({ title: 'Search', message: 'Search is not wired up in this demo. You searched for “' + q + '”.', variant: 'info' });
    });
  });

  /* ========== 12. Dropdowns (sub-menus, context menus, search fields, fixed positioning) ==========
     Bootstrap's dropdown keyboard handler is a capture listener on document and throws for a .dropdown-menu
     that has no toggle of its own (nested sub-menus, context menus). One window-level capture listener runs
     first, handles those menus and stops the event, so Bootstrap never sees it. */
  function menuItems(menu) {
    return $$('.dropdown-item', menu).filter(function (i) {
      return !i.disabled && !i.classList.contains('disabled') && i.closest('.dropdown-menu') === menu && visible(i);
    });
  }
  function moveFocus(list, key) {
    if (!list.length) return;
    var i = list.indexOf(doc.activeElement);
    if (key === 'Home') i = 0;
    else if (key === 'End') i = list.length - 1;
    else if (key === 'ArrowDown') i = (i + 1) % list.length;
    else i = (i - 1 + list.length) % list.length;
    list[i].focus();
  }
  function subParts(wrap) {
    var t = null, m = null;
    Array.prototype.forEach.call(wrap.children, function (c) {
      if (!t && c.classList.contains('dropdown-item')) t = c;
      if (!m && c.classList.contains('dropdown-menu')) m = c;
    });
    return { t: t, m: m };
  }
  function closeSub(wrap) {
    var p = subParts(wrap);
    if (!p.m || !p.m.classList.contains('show')) return;
    $$('[data-tc-submenu]', p.m).forEach(closeSub);
    p.m.classList.remove('show', 'tc-flip');
    if (p.t) p.t.setAttribute('aria-expanded', 'false');
  }
  function openSub(wrap, focusFirst) {
    var p = subParts(wrap);
    if (!p.t || !p.m) return;
    var parentMenu = wrap.parentNode && wrap.parentNode.closest('.dropdown-menu');
    if (parentMenu) $$('[data-tc-submenu]', parentMenu).forEach(function (w) { if (w !== wrap && !w.contains(wrap)) closeSub(w); });
    p.m.classList.add('show');
    p.t.setAttribute('aria-expanded', 'true');
    p.m.classList.remove('tc-flip');
    var mr = p.m.getBoundingClientRect();
    if (TC.isRtl() ? mr.left < 8 : mr.right > window.innerWidth - 8) p.m.classList.add('tc-flip');
    if (focusFirst) { var f = menuItems(p.m)[0]; if (f) f.focus(); }
  }
  function initSubmenus(ctx) {
    $$('[data-tc-submenu]', ctx).forEach(function (w) {
      if (!once(w, 'sub')) return;
      var p = subParts(w);
      if (!p.t || !p.m) return;
      p.t.setAttribute('aria-haspopup', 'true');
      p.t.setAttribute('aria-expanded', 'false');
      if (p.m.id) p.t.setAttribute('aria-controls', p.m.id);
    });
  }
  var hoverMq = mq('(hover: hover) and (min-width: 576px)');
  doc.addEventListener('mouseover', function (e) {
    if (!hoverMq.matches) return;
    var w = e.target.closest && e.target.closest('[data-tc-submenu]');
    if (w && !w.contains(e.relatedTarget)) openSub(w, false);
  });
  doc.addEventListener('mouseout', function (e) {
    if (!hoverMq.matches) return;
    var w = e.target.closest && e.target.closest('[data-tc-submenu]');
    if (w && !w.contains(e.relatedTarget) && !w.contains(doc.activeElement)) closeSub(w);
  });
  doc.addEventListener('hidden.bs.dropdown', function (e) {
    var scope = e.target.parentNode || doc;
    $$('[data-tc-submenu]', scope).forEach(closeSub);
  });

  /* Context menus: [data-tc-context-menu="#menu"] on the trigger; the menu is a hidden ul.dropdown-menu */
  var openCtx = null;
  function ctxMenu(trigger, menu) {
    if (!trigger || !menu) return null;
    if (trigger.__sbCtx) return trigger.__sbCtx;
    menu.classList.add('tc-context-menu');
    menu.hidden = true;
    if (!trigger.hasAttribute('aria-haspopup')) trigger.setAttribute('aria-haspopup', 'menu');
    var api = {
      trigger: trigger, menu: menu,
      show: function (x, y) {
        if (openCtx && openCtx !== api) openCtx.hide(false);
        menu.hidden = false;
        menu.classList.add('show');
        var w = menu.offsetWidth, h = menu.offsetHeight;
        if (TC.isRtl()) x -= w;
        x = Math.max(8, Math.min(x, window.innerWidth - w - 8));
        y = Math.max(8, Math.min(y, window.innerHeight - h - 8));
        menu.style.setProperty('--tc-menu-x', x + 'px');
        menu.style.setProperty('--tc-menu-y', y + 'px');
        trigger.setAttribute('aria-expanded', 'true');
        openCtx = api;
        var f = menuItems(menu)[0]; if (f) f.focus();
        emit(menu, 'tc:menushow', { trigger: trigger });
      },
      hide: function (refocus) {
        if (menu.hidden) return;
        menu.classList.remove('show');
        menu.hidden = true;
        trigger.setAttribute('aria-expanded', 'false');
        if (openCtx === api) openCtx = null;
        if (refocus) trigger.focus();
        emit(menu, 'tc:menuhide', { trigger: trigger });
      }
    };
    trigger.setAttribute('aria-expanded', 'false');
    trigger.addEventListener('contextmenu', function (e) { e.preventDefault(); api.show(e.clientX, e.clientY); });
    trigger.addEventListener('keydown', function (e) {
      if (e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey)) {
        e.preventDefault();
        var r = trigger.getBoundingClientRect();
        api.show(TC.isRtl() ? r.right - 24 : r.left + 24, r.top + r.height / 2);
      }
    });
    /* After an item's own click handlers ran (they bubble to the menu first), close and return focus */
    menu.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('.dropdown-item')) setTimeout(function () { api.hide(true); }, 0);
    });
    trigger.__sbCtx = api;
    return api;
  }
  TC.contextMenu = function (trigger, menu) {
    if (typeof trigger === 'string') trigger = resolveTarget(trigger);
    if (typeof menu === 'string') menu = resolveTarget(menu);
    return ctxMenu(trigger, menu);
  };
  doc.addEventListener('mousedown', function (e) { if (openCtx && !openCtx.menu.contains(e.target)) openCtx.hide(false); });
  window.addEventListener('resize', function () { if (openCtx) openCtx.hide(false); });
  window.addEventListener('scroll', function (e) { if (openCtx && !openCtx.menu.contains(e.target)) openCtx.hide(false); }, true);

  window.addEventListener('keydown', function (e) {
    var t = e.target, k = TC.dirKey(e.key);
    if (!t || !t.closest) return;
    var nav = k === 'ArrowDown' || k === 'ArrowUp' || k === 'Home' || k === 'End';
    /* context menu */
    if (openCtx && openCtx.menu.contains(t)) {
      if (nav) { e.preventDefault(); moveFocus(menuItems(openCtx.menu), k); }
      else if (k === 'Escape' || k === 'Esc' || k === 'Tab') { e.preventDefault(); openCtx.hide(true); }
      else return;
      e.stopPropagation();
      return;
    }
    /* sub-menu toggle */
    var wrap = t.closest('[data-tc-submenu]');
    if (wrap && t === subParts(wrap).t) {
      if (k === 'ArrowRight' || k === 'Enter' || k === ' ') { e.preventDefault(); e.stopPropagation(); openSub(wrap, true); return; }
      if (k === 'ArrowLeft' || k === 'Escape' || k === 'Esc') {
        var outer = wrap.parentNode.closest('[data-tc-submenu]');
        if (outer && subParts(outer).m.contains(wrap)) { e.preventDefault(); e.stopPropagation(); closeSub(outer); subParts(outer).t.focus(); return; }
      }
      if (nav) closeSub(wrap); /* let Bootstrap move within the parent menu */
      return;
    }
    /* inside an open sub-menu */
    var sub = t.closest('.dropdown-menu');
    var subWrap = sub && sub.parentNode && sub.parentNode.hasAttribute && sub.parentNode.hasAttribute('data-tc-submenu') ? sub.parentNode : null;
    if (subWrap) {
      if (nav) { e.preventDefault(); moveFocus(menuItems(sub), k); }
      else if (k === 'ArrowLeft' || k === 'Escape' || k === 'Esc') { e.preventDefault(); closeSub(subWrap); subParts(subWrap).t.focus(); }
      else return;
      e.stopPropagation();
      return;
    }
    /* search field inside a dropdown menu: ArrowDown enters the list, ArrowUp from the first item returns */
    var menu = t.closest('.dropdown-menu');
    if (!menu) return;
    var search = $('[data-tc-menu-search]', menu);
    if (!search) return;
    var items = menuItems(menu);
    if (t === search && k === 'ArrowDown' && items.length) { e.preventDefault(); e.stopPropagation(); items[0].focus(); }
    else if (k === 'ArrowUp' && t === items[0]) { e.preventDefault(); e.stopPropagation(); search.focus(); }
  }, true);
  /* Sub-menu toggles: handled before Bootstrap's document click handler would close the parent menu */
  window.addEventListener('click', function (e) {
    var w = e.target.closest && e.target.closest('[data-tc-submenu]');
    if (!w) return;
    var p = subParts(w);
    if (!p.t || !p.t.contains(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    if (p.m.classList.contains('show')) closeSub(w); else openSub(w, false);
  }, true);

  /* Dropdowns in scroll boxes (.table-responsive, [data-tc-fixed-dropdown]) use Popper's fixed strategy so the
     menu is not clipped. Set before Bootstrap creates the instance (it reads data-bs-popper-config). */
  var FIXED_SEL = '.table-responsive [data-bs-toggle="dropdown"], .tc-scroll-x [data-bs-toggle="dropdown"], [data-tc-fixed-dropdown] [data-bs-toggle="dropdown"], [data-bs-toggle="dropdown"][data-tc-fixed-dropdown]';
  function fixDropdown(b) {
    if (!b.hasAttribute('data-bs-popper-config') && !(window.bootstrap && window.bootstrap.Dropdown.getInstance(b))) {
      b.setAttribute('data-bs-popper-config', '{"strategy":"fixed"}');
    }
  }
  function initFixedDropdowns(ctx) { $$(FIXED_SEL, ctx).forEach(fixDropdown); }
  ['pointerdown', 'keydown', 'focusin'].forEach(function (type) {
    window.addEventListener(type, function (e) {
      var b = e.target.closest && e.target.closest('[data-bs-toggle="dropdown"]');
      if (b && b.matches(FIXED_SEL)) fixDropdown(b);
    }, true);
  });

  /* ========== 13. "On this page" navigation ==========
   nav[data-tc-toc] */
  function initToc(ctx) {
    $$('[data-tc-toc]', ctx).forEach(function (nav) {
      if (!once(nav, 'toc')) return;
      var links = $$('a[href^="#"]', nav), map = {};
      links.forEach(function (a) { var id = a.getAttribute('href').slice(1); if (id) map[id] = a; });
      function mark(id) {
        links.forEach(function (l) {
          var on = l === map[id];
          l.classList.toggle('active', on);
          if (on) l.setAttribute('aria-current', 'location'); else l.removeAttribute('aria-current');
        });
      }
      nav.addEventListener('click', function (e) { var a = e.target.closest('a[href^="#"]'); if (a) mark(a.getAttribute('href').slice(1)); });
      if (!('IntersectionObserver' in window)) return;
      var ids = Object.keys(map), atEnd = false;
      var io = new IntersectionObserver(function (entries) {
        if (atEnd) return;
        entries.forEach(function (en) { if (en.isIntersecting) mark(en.target.id); });
      }, { rootMargin: '-15% 0px -70% 0px' });
      ids.forEach(function (id) { var sec = doc.getElementById(id); if (sec) io.observe(sec); });
      /* Short last sections never reach the detection band: at the bottom of the page, mark the last one */
      window.addEventListener('scroll', function () {
        var end = window.innerHeight + window.pageYOffset >= root.scrollHeight - 2;
        if (end && !atEnd && ids.length) mark(ids[ids.length - 1]);
        atEnd = end;
      }, { passive: true });
    });
  }

  /* ========== 14. Data tables ========== */
  function cellValue(cell) {
    if (!cell) return '';
    return cell.hasAttribute('data-value') ? cell.getAttribute('data-value') : cell.textContent.replace(/\s+/g, ' ').trim();
  }
  function sortKey(v, type) {
    if (type === 'number') { var n = parseFloat(String(v).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? -Infinity : n; }
    if (type === 'date') { var d = Date.parse(v); return isNaN(d) ? -Infinity : d; }
    return String(v).toLowerCase();
  }
  function DataTable(table) {
    var tbody = table.tBodies[0];
    if (!tbody) return null;
    if (!table.id) table.id = 'tc-table-' + (++uid);
    var id = table.id, sel = '#' + id;
    var headRow = table.tHead && table.tHead.rows[0];
    var cols = headRow ? headRow.cells.length : (tbody.rows[0] ? tbody.rows[0].cells.length : 1);
    var pageSize = parseInt(table.getAttribute('data-page-size'), 10) || 0;
    var state = { q: '', filters: {}, preds: {}, col: -1, dir: 'ascending', page: 1 };
    var rows = [], filtered = [];
    var emptyRow = null;
    var collator = window.Intl && Intl.Collator ? new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }) : null;

    function collect() {
      rows = Array.prototype.slice.call(tbody.rows).filter(function (r) { return r !== emptyRow; });
      rows.forEach(function (r, i) { r.__sbIndex = i; r.__sbText = r.textContent.replace(/\s+/g, ' ').toLowerCase(); });
    }
    collect();

    var scope = table.closest('[data-tc-table-wrap]') || table.closest('.card') || table.parentNode;
    function findLinked(attr) {
      var n = $('[' + attr + '="' + sel + '"]');
      if (!n) { var c = $('[' + attr + ']', scope); if (c && !c.getAttribute(attr)) n = c; }
      return n;
    }
    var pager = findLinked('data-tc-table-pager');
    if (!pager && pageSize) {
      pager = el('div');
      pager.setAttribute('data-tc-table-pager', sel);
      var anchor = table.closest('.table-responsive') || table;
      anchor.parentNode.insertBefore(pager, anchor.nextSibling);
    }
    var info = null, pagerNav = null;
    if (pager) {
      info = el('p', 'tc-table-info');
      info.setAttribute('aria-live', 'polite');
      info.setAttribute('aria-atomic', 'true');
      pagerNav = el('nav');
      var cap = table.caption ? table.caption.textContent.trim() : '';
      pagerNav.setAttribute('aria-label', cap ? cap + ' pagination' : 'Table pagination');
      pager.innerHTML = '';
      pager.appendChild(info);
      pager.appendChild(pagerNav);
    }

    /* Sortable headers */
    var headers = headRow ? Array.prototype.slice.call(headRow.cells) : [];
    headers.forEach(function (th, i) {
      if (!th.hasAttribute('data-sort')) return;
      var b = el('button', 'tc-sort');
      b.type = 'button';
      while (th.firstChild) b.appendChild(th.firstChild);
      th.appendChild(b);
      b.addEventListener('click', function () {
        api.sort(i, state.col === i && state.dir === 'ascending' ? 'descending' : 'ascending');
      });
    });

    function matches(r) {
      if (state.q && r.__sbText.indexOf(state.q) < 0) return false;
      for (var c in state.filters) {
        var v = state.filters[c];
        if (!v) continue;
        var cell = r.cells[+c];
        var cv = cellValue(cell).toLowerCase(), raw = cell ? cell.textContent.trim().toLowerCase() : '';
        if (cv !== v && raw !== v) return false;
      }
      for (var k in state.preds) if (!state.preds[k](r)) return false;
      return true;
    }

    function renderPager(total, pages) {
      if (!pager) return;
      var start = total ? (pageSize ? (state.page - 1) * pageSize + 1 : 1) : 0;
      var end = pageSize ? Math.min(total, state.page * pageSize) : total;
      var txt = total ? 'Showing ' + start + '–' + end + ' of ' + total : 'No matching results';
      if (total < rows.length) txt += ' (filtered from ' + rows.length + ')';
      info.textContent = txt;
      var focused = pager.contains(doc.activeElement) ? doc.activeElement.getAttribute('data-page') : null;
      pagerNav.innerHTML = '';
      if (!pageSize || pages < 2) return;
      var ul = el('ul', 'pagination pagination-sm');
      function item(label, page, opts) {
        var li = el('li', 'page-item' + (opts.active ? ' active' : '') + (opts.disabled ? ' disabled' : ''));
        var b;
        if (opts.ellipsis) { b = el('span', 'page-link tc-ellipsis', '…'); b.setAttribute('aria-hidden', 'true'); }
        else {
          b = el('button', 'page-link');
          b.type = 'button';
          b.setAttribute('data-page', opts.key || String(page));
          if (opts.icon) { b.appendChild(icon(opts.icon)); b.setAttribute('aria-label', label); }
          else { b.textContent = label; b.setAttribute('aria-label', 'Page ' + page); }
          if (opts.active) b.setAttribute('aria-current', 'page');
          if (opts.disabled) b.disabled = true;
          b.addEventListener('click', function () { api.page(page); });
        }
        li.appendChild(b);
        ul.appendChild(li);
      }
      item('Previous page', state.page - 1, { key: 'prev', icon: 'fa-solid fa-chevron-left', disabled: state.page === 1 });
      var last = 0;
      for (var p = 1; p <= pages; p++) {
        if (p === 1 || p === pages || Math.abs(p - state.page) <= 1 || (state.page <= 3 && p <= 4) || (state.page >= pages - 2 && p >= pages - 3)) {
          if (last && p - last > 1) item('', 0, { ellipsis: true });
          item(String(p), p, { active: p === state.page });
          last = p;
        }
      }
      item('Next page', state.page + 1, { key: 'next', icon: 'fa-solid fa-chevron-right', disabled: state.page === pages });
      pagerNav.appendChild(ul);
      if (focused) {
        var again = $('[data-page="' + focused + '"]:not([disabled])', pagerNav) || $('[aria-current="page"]', pagerNav);
        if (again) again.focus();
      }
    }

    function syncSelection() {
      var selAll = $('[data-tc-select-all]', table);
      var shown = rows.filter(function (r) { return !r.hidden; }).map(function (r) { return $('[data-tc-select]', r); }).filter(Boolean);
      var checkedShown = shown.filter(function (c) { return c.checked; }).length;
      if (selAll) {
        selAll.checked = shown.length > 0 && checkedShown === shown.length;
        selAll.indeterminate = checkedShown > 0 && checkedShown < shown.length;
      }
      var picked = rows.filter(function (r) { var c = $('[data-tc-select]', r); var on = !!(c && c.checked); r.classList.toggle('is-selected', on); return on; });
      $$('[data-tc-bulk="' + sel + '"]').forEach(function (bar) {
        bar.hidden = picked.length === 0;
        $$('[data-tc-selected-count]', bar).forEach(function (n) { n.textContent = picked.length; });
      });
      return picked;
    }

    function render() {
      var list = rows.filter(matches);
      if (state.col > -1) {
        var type = headers[state.col] ? headers[state.col].getAttribute('data-sort') : 'text';
        var mul = state.dir === 'descending' ? -1 : 1;
        list.sort(function (a, b) {
          var x = sortKey(cellValue(a.cells[state.col]), type), y = sortKey(cellValue(b.cells[state.col]), type), r;
          if (typeof x === 'string' && typeof y === 'string') r = collator ? collator.compare(x, y) : (x < y ? -1 : x > y ? 1 : 0);
          else r = x < y ? -1 : x > y ? 1 : 0;
          return r * mul || a.__sbIndex - b.__sbIndex;
        });
      }
      filtered = list;
      var total = list.length;
      var pages = pageSize ? Math.max(1, Math.ceil(total / pageSize)) : 1;
      state.page = Math.min(Math.max(1, state.page), pages);
      var start = pageSize ? (state.page - 1) * pageSize : 0, end = pageSize ? start + pageSize : total;
      var frag = doc.createDocumentFragment();
      rows.forEach(function (r) { r.__sbMatch = false; });
      list.forEach(function (r, i) { r.__sbMatch = true; r.hidden = i < start || i >= end; frag.appendChild(r); });
      rows.forEach(function (r) { if (!r.__sbMatch) { r.hidden = true; frag.appendChild(r); } });
      rows.forEach(function (r) { delete r.__sbMatch; });
      tbody.appendChild(frag);
      if (!total) {
        if (!emptyRow) {
          emptyRow = el('tr', 'tc-table-empty');
          var td = el('td');
          td.colSpan = cols;
          td.appendChild(icon('fa-solid fa-magnifying-glass'));
          td.appendChild(doc.createTextNode(table.getAttribute('data-empty-text') || 'No records match your search.'));
          emptyRow.appendChild(td);
        }
        tbody.appendChild(emptyRow);
        emptyRow.hidden = false;
      } else if (emptyRow) {
        emptyRow.hidden = true;
      }
      renderPager(total, pages);
      syncSelection();
    }

    var api = {
      table: table,
      refresh: function () { collect(); render(); return api; },
      sort: function (col, dir) {
        state.col = col;
        state.dir = dir === 'descending' || dir === 'desc' ? 'descending' : 'ascending';
        headers.forEach(function (th, i) { if (i === col) th.setAttribute('aria-sort', state.dir); else th.removeAttribute('aria-sort'); });
        render();
        var th = headers[col];
        TC.announce('Sorted by ' + (th ? th.textContent.trim() : 'column ' + (col + 1)) + ', ' + state.dir);
        return api;
      },
      filter: function (q) { state.q = String(q || '').toLowerCase().trim(); state.page = 1; render(); return api; },
      /* Exact (case-insensitive) value filter on column `col` ('' or null clears it); keeps linked controls in sync */
      filterColumn: function (col, value) {
        value = String(value == null ? '' : value);
        state.filters[col] = value.toLowerCase().trim(); state.page = 1;
        syncFilterControls(col, value);
        render(); return api;
      },
      /* Named custom predicate: where('date', function (tr) { return ...; }); where('date', null) removes it */
      where: function (name, fn) {
        if (typeof fn === 'function') state.preds[name] = fn; else delete state.preds[name];
        state.page = 1; render(); return api;
      },
      page: function (n) { state.page = n; render(); return api; },
      selected: function () { return syncSelection(); },
      rows: function () { return rows.slice(); },
      filteredRows: function () { return filtered.slice(); },
      visibleRows: function () { return rows.filter(function (r) { return !r.hidden; }); },
      state: function () { return { query: state.q, filters: JSON.parse(JSON.stringify(state.filters)), sortColumn: state.col, sortDirection: state.dir, page: state.page, pageSize: pageSize, total: filtered.length }; }
    };

    /* Filter controls: select[data-tc-table-filter] and button groups [data-tc-table-tabs] / [data-tc-table-filter]
       (buttons carry data-value; "" = all; the pressed one gets .active + aria-pressed="true") */
    var filterControls = $$('[data-tc-table-filter="' + sel + '"], [data-tc-table-tabs="' + sel + '"]');
    function isField(n) { return /^(SELECT|INPUT)$/.test(n.tagName); }
    function groupButtons(g) { return $$('[data-value]', g).filter(function (b) { return b.tagName === 'BUTTON'; }); }
    function syncFilterControls(col, value) {
      filterControls.forEach(function (f) {
        if (parseInt(f.getAttribute('data-filter-col'), 10) !== col) return;
        if (isField(f)) { if (f.value !== value) f.value = value; return; }
        groupButtons(f).forEach(function (b) {
          var on = b.getAttribute('data-value').toLowerCase().trim() === value.toLowerCase().trim();
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', String(on));
        });
      });
    }

    $$('[data-tc-table-search="' + sel + '"]').forEach(function (input) {
      input.addEventListener('input', function () { api.filter(input.value); });
      if (input.value) state.q = input.value.toLowerCase().trim();
    });
    filterControls.forEach(function (f) {
      var col = parseInt(f.getAttribute('data-filter-col'), 10);
      if (isNaN(col)) return;
      if (isField(f)) {
        f.addEventListener('change', function () { api.filterColumn(col, f.value); });
        if (f.value) state.filters[col] = f.value.toLowerCase().trim();
        return;
      }
      f.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('button[data-value]');
        if (b && f.contains(b)) api.filterColumn(col, b.getAttribute('data-value'));
      });
      var pressed = groupButtons(f).filter(function (b) { return b.classList.contains('active') || b.getAttribute('aria-pressed') === 'true'; })[0];
      if (pressed && pressed.getAttribute('data-value')) state.filters[col] = pressed.getAttribute('data-value').toLowerCase().trim();
      syncFilterControls(col, pressed ? pressed.getAttribute('data-value') : '');
    });
    $$('[data-tc-table-size="' + sel + '"]').forEach(function (s) {
      s.addEventListener('change', function () { pageSize = parseInt(s.value, 10) || 0; state.page = 1; render(); });
    });
    table.addEventListener('change', function (e) {
      var t = e.target;
      if (t.hasAttribute('data-tc-select-all')) {
        rows.forEach(function (r) { if (!r.hidden) { var c = $('[data-tc-select]', r); if (c) c.checked = t.checked; } });
      }
      if (t.hasAttribute('data-tc-select-all') || t.hasAttribute('data-tc-select')) {
        var picked = syncSelection();
        emit(table, 'tc:selection', { count: picked.length, rows: picked });
      }
    });

    render();
    return api;
  }
  TC.table = function (table) {
    if (!table) return null;
    if (!table.__sbTable) table.__sbTable = DataTable(table);
    return table.__sbTable;
  };

  /* ========== 15. Dropzone ========== */
  function parseSize(v) {
    if (!v) return 0;
    var m = /^\s*([\d.]+)\s*(b|kb|mb|gb)?\s*$/i.exec(v);
    if (!m) return 0;
    var mult = { b: 1, kb: 1024, mb: 1048576, gb: 1073741824 }[(m[2] || 'b').toLowerCase()];
    return parseFloat(m[1]) * mult;
  }
  function fmtSize(n) {
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(n < 10240 ? 1 : 0) + ' KB';
    return (n / 1048576).toFixed(1) + ' MB';
  }
  function Dropzone(zone) {
    var input = $('input[type="file"]', zone);
    if (!input) return;
    var list = $('[data-tc-file-list]', zone);
    if (!list) { list = el('ul', 'tc-file-list'); list.setAttribute('data-tc-file-list', ''); zone.appendChild(list); }
    var maxSize = parseSize(zone.getAttribute('data-max-size'));
    var accept = (zone.getAttribute('data-accept') || input.getAttribute('accept') || '').split(',').map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean);
    var maxFiles = parseInt(zone.getAttribute('data-max-files'), 10) || (input.multiple ? Infinity : 1);
    var items = [];

    function typeOk(f) {
      if (!accept.length) return true;
      var name = f.name.toLowerCase(), type = (f.type || '').toLowerCase();
      return accept.some(function (a) {
        if (a.charAt(0) === '.') return name.slice(-a.length) === a;
        if (a.slice(-2) === '/*') return type.indexOf(a.slice(0, -1)) === 0;
        return type === a;
      });
    }
    function valid() { return items.filter(function (it) { return !it.error; }).map(function (it) { return it.file; }); }
    function syncInput() {
      try {
        var dt = new DataTransfer();
        valid().forEach(function (f) { dt.items.add(f); });
        input.files = dt.files;
      } catch (e) { /* older browsers: the list is informational only */ }
      zone.classList.toggle('is-invalid', items.some(function (it) { return it.error; }));
      emit(zone, 'tc:files', { files: valid() });
    }
    function render() {
      list.innerHTML = '';
      items.forEach(function (it, i) {
        var li = el('li', 'tc-file' + (it.error ? ' is-invalid' : ''));
        var tile = el('span', 'tc-icon-tile sm ' + (it.error ? 'danger' : 'primary'));
        tile.appendChild(icon(it.error ? 'fa-solid fa-triangle-exclamation' : (/^image\//.test(it.file.type) ? 'fa-solid fa-file-image' : 'fa-solid fa-file')));
        tile.setAttribute('aria-hidden', 'true');
        var mainEl = el('div', 'tc-file-main');
        mainEl.appendChild(el('span', 'tc-file-name', it.file.name));
        mainEl.appendChild(el('span', 'tc-file-meta', it.error ? it.error : fmtSize(it.file.size)));
        var rm = el('button', 'btn tc-btn-ghost tc-btn-icon btn-sm');
        rm.type = 'button';
        rm.setAttribute('aria-label', 'Remove ' + it.file.name);
        rm.appendChild(icon('fa-solid fa-xmark'));
        rm.addEventListener('click', function () {
          items.splice(i, 1);
          render(); syncInput();
          TC.announce(it.file.name + ' removed');
          var next = $$('.tc-file button', list)[Math.min(i, items.length - 1)];
          (next || input).focus();
        });
        li.appendChild(tile); li.appendChild(mainEl); li.appendChild(rm);
        list.appendChild(li);
      });
    }
    function add(fileList) {
      var added = 0, rejected = 0;
      Array.prototype.forEach.call(fileList || [], function (f) {
        var err = '';
        if (!typeOk(f)) err = 'File type not allowed';
        else if (maxSize && f.size > maxSize) err = 'Larger than ' + fmtSize(maxSize);
        /* Single-file mode: the first acceptable file of a pick/drop replaces whatever was there */
        else if (maxFiles === 1 && !added) items = [];
        else if (valid().length >= maxFiles) err = 'Too many files (max ' + maxFiles + ')';
        if (err) rejected++; else added++;
        items.push({ file: f, error: err });
      });
      render(); syncInput();
      var msg = added + (added === 1 ? ' file' : ' files') + ' added';
      if (rejected) msg += ', ' + rejected + ' rejected';
      TC.announce(msg);
    }
    input.addEventListener('change', function () { if (input.files && input.files.length) add(input.files); });
    var depth = 0;
    zone.addEventListener('dragenter', function (e) { e.preventDefault(); depth++; zone.classList.add('is-dragover'); });
    zone.addEventListener('dragover', function (e) { e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'; });
    zone.addEventListener('dragleave', function () { depth = Math.max(0, depth - 1); if (!depth) zone.classList.remove('is-dragover'); });
    zone.addEventListener('drop', function (e) {
      e.preventDefault();
      depth = 0;
      zone.classList.remove('is-dragover');
      if (e.dataTransfer && e.dataTransfer.files) add(e.dataTransfer.files);
    });
    zone.__sbDropzone = { files: valid, clear: function () { items = []; render(); syncInput(); } };
  }

  /* ========== 16. Form validation ========== */
  function linkFeedback(form) {
    $$('input, select, textarea', form).forEach(function (field) {
      var parent = field.closest('.input-group') ? field.closest('.input-group').parentNode : field.parentNode;
      var fb = parent && $('.invalid-feedback', parent);
      if (!fb || $$('input, select, textarea', parent).length > 1 && !field.closest('.input-group')) return;
      if (!fb.id) fb.id = 'tc-fb-' + (++uid);
      var d = (field.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
      if (d.indexOf(fb.id) < 0) { d.push(fb.id); field.setAttribute('aria-describedby', d.join(' ')); }
    });
  }
  function syncMatches(form) {
    $$('[data-tc-match]', form).forEach(function (f) {
      var other = resolveTarget(f.getAttribute('data-tc-match'));
      f.setCustomValidity(other && f.value && f.value !== other.value ? (f.getAttribute('data-tc-match-message') || 'The values do not match.') : '');
    });
  }
  function initForm(form) {
    form.setAttribute('novalidate', '');
    linkFeedback(form);
    var summary = $('[data-tc-form-summary]', form);
    form.addEventListener('input', function (e) {
      syncMatches(form);
      if (form.classList.contains('was-validated') && e.target.willValidate) e.target.setAttribute('aria-invalid', String(!e.target.checkValidity()));
    });
    form.addEventListener('change', function (e) {
      if (form.classList.contains('was-validated') && e.target.willValidate) e.target.setAttribute('aria-invalid', String(!e.target.checkValidity()));
    });
    form.addEventListener('reset', function () {
      form.classList.remove('was-validated');
      $$('[aria-invalid]', form).forEach(function (f) { f.removeAttribute('aria-invalid'); });
      if (summary) summary.textContent = '';
    });
    form.addEventListener('submit', function (e) {
      syncMatches(form);
      var fields = $$('input, select, textarea', form).filter(function (f) { return f.willValidate; });
      fields.forEach(function (f) { f.setAttribute('aria-invalid', String(!f.checkValidity())); });
      form.classList.add('was-validated');
      var invalid = fields.filter(function (f) { return !f.checkValidity(); });
      if (invalid.length) {
        e.preventDefault();
        e.stopPropagation();
        var msg = invalid.length === 1 ? '1 field needs your attention.' : invalid.length + ' fields need your attention.';
        if (summary) summary.textContent = msg;
        invalid[0].focus();
        TC.announce(msg, 'assertive');
        return;
      }
      if (summary) summary.textContent = '';
      var proceed = emit(form, 'tc:valid', { form: form }, true);
      var action = form.getAttribute('action');
      if (!proceed || !action || action === '#') {
        e.preventDefault();
        if (proceed) TC.toast({ title: form.getAttribute('data-tc-success-title') || 'Saved', message: form.getAttribute('data-tc-success') || 'Your changes have been saved.', variant: 'success' });
      }
    });
  }

  /* ========== 17. Init ========== */
  TC.init = function (ctx) {
    ctx = ctx || doc;
    initBootstrap(ctx);
    initPasswordToggles(ctx);
    initSubmenus(ctx);
    initFixedDropdowns(ctx);
    initToc(ctx);
    $$('[data-tc-context-menu]', ctx).forEach(function (t) { ctxMenu(t, resolveTarget(t.getAttribute('data-tc-context-menu'))); });
    $$('table[data-tc-table]', ctx).forEach(function (t) { TC.table(t); });
    $$('[data-tc-dropzone]', ctx).forEach(function (z) { if (once(z, 'dz')) Dropzone(z); });
    $$('form[data-tc-validate]', ctx).forEach(function (f) { if (once(f, 'fv')) initForm(f); });
    return TC;
  };

  toastStack('br');
  region('polite');
  region('assertive');
  TC.init(doc);
})();
