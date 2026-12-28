/*!
 * Template Name: Subar – Bootstrap 5 Admin Dashboard Template
 * Author: TogoTheme
 * Author URI: https://themeforest.net/user/togotheme/portfolio
 * Support: NAFIULPUST@GMAIL.COM
 * Description: Subar – Bootstrap 5 Admin Dashboard Template
 * Version: 1.0
 *
 * File:     tc-dashboard-crm.js
 * Purpose:  CRM dashboard (dashboard-crm.html). Charts via TC.charts; demo-only interactions.
 * Requires: assets/js/tc-main.js (window.TC). Classic script, vanilla ES5.
 *
 * INDEX
 *   01. Setup and helpers
 *   02. Won and lost revenue bars
 *   03. Lead sources doughnut
 */
(function () {
  'use strict';

  /* ========== 01. Setup and helpers ========== */
  var TC = window.TC;
  if (!TC) return;

  var action = document.querySelector('[data-tc-demo-report]');
  if (action) {
    action.addEventListener('click', function () {
      TC.toast({ title: 'Demo only', message: 'This would open the new deal form.', variant: 'success' });
    });
  }

  if (!TC.charts) return;
  var k = function (v) { return '$' + v + 'k'; };

  /* ========== 02. Won and lost revenue bars ========== */
  var wonlost = document.getElementById('wonlost-chart');
  if (wonlost) {
    TC.charts.create(wonlost, function (p) {
      return {
        type: 'bar',
        data: {
          labels: ['May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'],
          datasets: [
            { label: 'Won', data: [62, 71, 68, 84, 97, 118], backgroundColor: p.primary, borderRadius: 4, maxBarThickness: 22 },
            { label: 'Lost', data: [24, 18, 31, 22, 34, 27], backgroundColor: TC.charts.alpha(p.danger, 0.75), borderRadius: 4, maxBarThickness: 22 }
          ]
        },
        options: {
          interaction: { mode: 'index', intersect: false },
          plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (ctx) { return ' ' + ctx.dataset.label + ': ' + k(ctx.parsed.y); } } } },
          scales: { x: { grid: { display: false } }, y: { beginAtZero: true, ticks: { callback: k, maxTicksLimit: 6 } } }
        }
      };
    });
  }

  /* ========== 03. Lead sources doughnut ========== */
  var sources = document.getElementById('sources-chart');
  if (sources) {
    TC.charts.create(sources, function (p) {
      return {
        type: 'doughnut',
        data: { labels: ['Website', 'Referrals', 'Events', 'Outbound'], datasets: [{ data: [38, 26, 19, 17], backgroundColor: [p.primary, p.accent, p.info, p.muted] }] },
        options: { cutout: '72%', plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (ctx) { return ' ' + ctx.label + ': ' + ctx.parsed + '%'; } } } } }
      };
    });
  }
})();
