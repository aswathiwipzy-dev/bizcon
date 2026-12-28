/*!
 * Template Name: Subar – Bootstrap 5 Admin Dashboard Template
 * Author: TogoTheme
 * Author URI: https://themeforest.net/user/togotheme/portfolio
 * Support: NAFIULPUST@GMAIL.COM
 * Description: Subar – Bootstrap 5 Admin Dashboard Template
 * Version: 1.0
 *
 * File:     tc-charts.js
 * Purpose:  Chart.js helper (TC.charts). Loaded automatically after Chart.js on pages with libs="chart".
 *
 *   TC.charts.create(canvas, config)  -> Chart instance (or null when Chart.js / the canvas is missing)
 *       canvas: element or selector. Put it in a sized box: <div class="tc-chart-box"><canvas role="img" aria-label="..."></canvas></div>
 *       config: a normal Chart.js config object, OR a function (palette) => config that is called again on
 *               every theme change (use it when colours are computed). In plain objects any string colour
 *               written as "--tc-primary" or "var(--tc-primary)" is resolved from the current theme.
 *       Applied for you: theme fonts, text/grid/border colours, token-styled tooltips, responsive sizing
 *       (maintainAspectRatio:false), animation:false under prefers-reduced-motion, rebuild on theme change.
 *       Under <html dir="rtl"> charts are mirrored: the x axis runs right to left, y axes swap sides and the
 *       legend / tooltip read right to left (set options.rtl = false to opt a chart out). Rebuilt on dir change.
 *   TC.charts.palette()   -> { primary, accent, info, success, warning, danger, muted, text, heading, grid, surface }
 *                               resolved "rgb(...)" strings for the current theme
 *   TC.charts.series()    -> [primary, accent, info, success, warning, danger] (categorical order)
 *   TC.charts.alpha(color, a) -> "rgba(...)" (color may be a token name, var() or any CSS colour)
 *   TC.charts.all()       -> live chart instances created through the helper
 *
 * INDEX
 *   01. Setup and helpers
 *   02. Color
 *   03. Themed
 *   03b. Mirror for RTL
 *   04. Apply globals
 *   05. Create
 *   06. Rebuild
 */
(function () {
  'use strict';

  /* ========== 01. Setup and helpers ========== */
  var TC = window.TC = window.TC || {};
  var charts = [];

  /* ========== 02. Color ========== */
  function color(v, a) {
    if (TC.color) return TC.color(v, a);
    return v;
  }
  function palette() {
    return {
      primary: color('--tc-primary'),
      accent: color('--tc-accent'),
      info: color('--tc-info'),
      success: color('--tc-success'),
      warning: color('--tc-warning'),
      danger: color('--tc-danger'),
      muted: color('--tc-muted'),
      text: color('--tc-body'),
      heading: color('--tc-heading'),
      grid: color('--tc-border'),
      surface: color('--tc-surface')
    };
  }
  function isPlainObject(o) { return o && typeof o === 'object' && Object.prototype.toString.call(o) === '[object Object]'; }
  function clone(v) {
    if (Array.isArray(v)) return v.map(clone);
    if (isPlainObject(v)) { var o = {}; for (var k in v) if (Object.prototype.hasOwnProperty.call(v, k)) o[k] = clone(v[k]); return o; }
    return v;
  }
  /* Resolve "--tc-x" / "var(--tc-x)" strings anywhere in the config (labels never start that way). */
  function resolveTokens(v) {
    if (typeof v === 'string') return /^(--tc-|var\(--)/.test(v) ? color(v) : v;
    if (Array.isArray(v)) return v.map(resolveTokens);
    if (isPlainObject(v)) { for (var k in v) if (Object.prototype.hasOwnProperty.call(v, k) && k !== 'data') v[k] = resolveTokens(v[k]); return v; }
    return v;
  }
  function resolveDatasets(cfg) {
    if (cfg.data && cfg.data.datasets) cfg.data.datasets = cfg.data.datasets.map(function (ds) {
      var data = ds.data; ds.data = null;
      ds = resolveTokens(ds); ds.data = data; return ds;
    });
  }
  function setDefault(obj, key, val) { if (obj[key] === undefined) obj[key] = val; return obj[key]; }

  /* ========== 03. Themed ========== */
  function themed(cfg) {
    var p = palette();
    var font = TC.cssVar ? TC.cssVar('--tc-font-ui') : 'Inter, system-ui, sans-serif';
    resolveDatasets(cfg);
    var opt = setDefault(cfg, 'options', {});
    if (opt.plugins) opt.plugins = resolveTokens(opt.plugins);
    if (opt.scales) opt.scales = resolveTokens(opt.scales);
    setDefault(opt, 'responsive', true);
    setDefault(opt, 'maintainAspectRatio', false);
    if (TC.reducedMotion && TC.reducedMotion()) opt.animation = false;
    var plugins = setDefault(opt, 'plugins', {});
    var legend = setDefault(plugins, 'legend', {});
    var labels = setDefault(legend, 'labels', {});
    setDefault(labels, 'color', p.text);
    setDefault(labels, 'usePointStyle', true);
    setDefault(labels, 'boxWidth', 8);
    setDefault(labels, 'boxHeight', 8);
    setDefault(labels, 'padding', 16);
    var tip = setDefault(plugins, 'tooltip', {});
    setDefault(tip, 'backgroundColor', p.surface);
    setDefault(tip, 'titleColor', p.heading);
    setDefault(tip, 'bodyColor', p.text);
    setDefault(tip, 'footerColor', p.muted);
    setDefault(tip, 'borderColor', p.grid);
    setDefault(tip, 'borderWidth', 1);
    setDefault(tip, 'padding', 10);
    setDefault(tip, 'cornerRadius', 8);
    setDefault(tip, 'boxPadding', 4);
    setDefault(tip, 'usePointStyle', true);
    setDefault(tip, 'titleFont', { family: font, weight: '600', size: 12 });
    setDefault(tip, 'bodyFont', { family: font, size: 12 });
    var type = cfg.type || 'line';
    var radial = type === 'doughnut' || type === 'pie' || type === 'polarArea' || type === 'radar';
    if (!radial) {
      var scales = setDefault(opt, 'scales', {});
      if (!scales.x) scales.x = {};
      if (!scales.y) scales.y = {};
    }
    if (opt.scales) Object.keys(opt.scales).forEach(function (id) {
      var s = opt.scales[id];
      var grid = setDefault(s, 'grid', {});
      setDefault(grid, 'color', p.grid);
      setDefault(grid, 'tickColor', 'transparent');
      if (!radial && id.charAt(0) === 'x') setDefault(grid, 'display', false);
      var border = setDefault(s, 'border', {});
      setDefault(border, 'display', false);
      var ticks = setDefault(s, 'ticks', {});
      setDefault(ticks, 'color', p.muted);
      setDefault(ticks, 'font', { family: font, size: 11 });
      if (s.pointLabels || type === 'radar') {
        var pl = setDefault(s, 'pointLabels', {});
        setDefault(pl, 'color', p.text);
        setDefault(pl, 'font', { family: font, size: 11 });
        var al = setDefault(s, 'angleLines', {});
        setDefault(al, 'color', p.grid);
        setDefault(ticks, 'backdropColor', 'transparent');
      }
    });
    if (type === 'doughnut' || type === 'pie') {
      (cfg.data && cfg.data.datasets || []).forEach(function (ds) {
        setDefault(ds, 'borderColor', p.surface);
        setDefault(ds, 'borderWidth', 2);
        setDefault(ds, 'hoverOffset', 4);
      });
    }
    return cfg;
  }

  /* ========== 03b. Mirror for RTL ========== */
  var RADIAL = { doughnut: 1, pie: 1, polarArea: 1, radar: 1 };
  var X_TYPES = { category: 1, linear: 1, logarithmic: 1, time: 1, timeseries: 1 };
  function isRtl() { return (document.documentElement.getAttribute('dir') || '').toLowerCase() === 'rtl'; }
  function mirror(cfg) {
    var opt = setDefault(cfg, 'options', {});
    if (opt.rtl === false) return cfg;
    var plugins = setDefault(opt, 'plugins', {});
    ['legend', 'tooltip'].forEach(function (k) {
      if (plugins[k] === false) return;
      var o = setDefault(plugins, k, {});
      setDefault(o, 'rtl', true);
      setDefault(o, 'textDirection', 'rtl');
    });
    if (RADIAL[cfg.type] || !opt.scales) return cfg;
    Object.keys(opt.scales).forEach(function (id) {
      var sc = opt.scales[id];
      if (!isPlainObject(sc)) return;
      var axis = sc.axis || id.charAt(0);
      if (axis === 'x') {
        if (sc.type === undefined || X_TYPES[sc.type]) setDefault(sc, 'reverse', true);
      } else if (axis === 'y') {
        sc.position = sc.position === 'right' ? 'left' : 'right';
      }
    });
    return cfg;
  }

  /* ========== 04. Apply globals ========== */
  function applyGlobals() {
    if (!window.Chart) return;
    var font = TC.cssVar ? TC.cssVar('--tc-font-ui') : '';
    if (font) window.Chart.defaults.font.family = font;
    window.Chart.defaults.color = color('--tc-muted');
    window.Chart.defaults.borderColor = color('--tc-border');
  }

  /* ========== 05. Create ========== */
  function create(canvas, config) {
    if (typeof canvas === 'string') canvas = document.querySelector(canvas);
    if (!canvas || !window.Chart) return null;
    var factory = typeof config === 'function' ? config : function () { return clone(config); };
    applyGlobals();
    var existing = window.Chart.getChart ? window.Chart.getChart(canvas) : null;
    if (existing) existing.destroy();
    charts = charts.filter(function (e) { return e.canvas !== canvas; });
    var cfg = themed(factory(palette()));
    if (isRtl()) mirror(cfg);
    var chart = new window.Chart(canvas, cfg);
    var entry = { canvas: canvas, factory: factory, chart: chart };
    charts.push(entry);
    chart.__sbEntry = entry;
    return chart;
  }

  /* ========== 06. Rebuild ========== */
  function rebuild() {
    applyGlobals();
    charts.forEach(function (e) {
      if (!e.canvas.isConnected) return;
      var hidden = e.chart && e.chart.getDatasetMeta ? e.chart.data.datasets.map(function (d, i) { return !e.chart.isDatasetVisible(i); }) : [];
      if (e.chart) e.chart.destroy();
      var cfg = themed(e.factory(palette()));
      if (isRtl()) mirror(cfg);
      var anim = cfg.options.animation;
      cfg.options.animation = false;
      e.chart = new window.Chart(e.canvas, cfg);
      e.chart.__sbEntry = e;
      hidden.forEach(function (h, i) { if (h && e.chart.data.datasets[i]) e.chart.setDatasetVisibility(i, false); });
      if (hidden.some(Boolean)) e.chart.update('none');
      e.chart.options.animation = anim === undefined ? { duration: 400 } : anim;
    });
    charts = charts.filter(function (e) { return e.canvas.isConnected; });
  }

  if (TC.onThemeChange) TC.onThemeChange(rebuild);
  document.addEventListener('tc:accentchange', function () { rebuild(); });
  document.addEventListener('tc:dirchange', function () { rebuild(); });

  TC.charts = {
    create: create,
    palette: palette,
    series: function () { var p = palette(); return [p.primary, p.accent, p.info, p.success, p.warning, p.danger]; },
    alpha: function (c, a) { return color(c, a); },
    all: function () { return charts.map(function (e) { return e.chart; }); },
    refresh: rebuild
  };
})();
