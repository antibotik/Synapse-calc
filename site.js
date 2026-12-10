/* ============================================================
   Synapse — общий JS-каркас сайта
   Вставляет единые шапку, навигацию, футер и тосты.
   ============================================================ */
(function () {
  'use strict';

  var LOGO =
    '<svg class="site-brand__mark" viewBox="0 0 40 40" aria-hidden="true">' +
      '<defs><linearGradient id="siteOrbitGrad" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0%" stop-color="#7C74FF"/><stop offset="55%" stop-color="#4F46E5"/><stop offset="100%" stop-color="#0D9488"/>' +
      '</linearGradient></defs>' +
      '<ellipse cx="20" cy="20" rx="17" ry="7.2" fill="none" stroke="url(#siteOrbitGrad)" stroke-width="2.4" transform="rotate(-28 20 20)"/>' +
      '<ellipse cx="20" cy="20" rx="17" ry="7.2" fill="none" stroke="url(#siteOrbitGrad)" stroke-width="1.1" opacity=".5" transform="rotate(62 20 20)"/>' +
      '<circle cx="20" cy="20" r="7.5" fill="#11131C" stroke="rgba(255,255,255,.14)"/>' +
      '<text x="20" y="24.4" text-anchor="middle" font-size="11" font-weight="700" fill="#F3F4F6" font-family="Segoe UI, system-ui, sans-serif">S</text>' +
    '</svg>';

  var PAGES = [
    { key: 'home',       href: 'index.html',             label: 'Главная' },
    { key: 'calculator', href: 'synapse-calculator.html', label: 'Калькулятор' },
    { key: 'snowman',    href: 'snowman.html',            label: 'Снеговик' },
    { key: 'riddles',    href: 'riddles.html',            label: 'Загадки' }
  ];

  var TITLES = {
    home: 'Инструменты',
    calculator: 'Калькулятор скупки',
    snowman: 'Помощник Снеговика',
    riddles: 'Загадки Снеговика'
  };

  var DISCORD_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.3 4.6A18 18 0 0 0 16 3.3l-.5 1a13 13 0 0 1 4 1.4 16 16 0 0 0-11-.4l-.5-1A18 18 0 0 0 3.7 4.6C1.3 8.1.6 11.6.9 15a18 18 0 0 0 5.5 2.8l1.2-1.9c-.7-.3-1.3-.6-1.9-1l.5-.4a13 13 0 0 0 11.6 0l.5.4c-.6.4-1.2.7-1.9 1l1.2 1.9A18 18 0 0 0 23.1 15c.4-4-.7-7.4-2.8-10.4ZM8.6 13.2c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Zm6.8 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Z"/></svg>';

  function festiveHTML() {
    var colors = ['#fbbf24','#38bdf8','#10b981','#f472b6','#a78bfa','#f87171'];
    var points = [[40,7],[130,15],[220,21],[310,25],[400,26],[490,24],[580,20],[670,15],[760,10],[850,7],[940,8],[1030,12],[1120,18],[1170,23]];
    var baubles = points.map(function (p, i) {
      return '<g class="site-festive__bauble" style="--d:' + (i * 0.17).toFixed(2) + 's;color:' + colors[i % colors.length] + '">' +
          '<line x1="' + p[0] + '" y1="0" x2="' + p[0] + '" y2="' + (p[1] - 6) + '" stroke="rgba(226,232,240,.3)" stroke-width="1"/>' +
          '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="5" fill="' + colors[i % colors.length] + '"/>' +
          '<circle cx="' + (p[0] - 1.6) + '" cy="' + (p[1] - 1.6) + '" r="1.3" fill="rgba(255,255,255,.9)"/>' +
        '</g>';
    }).join('');
    return '<div class="site-festive" aria-hidden="true">' +
      '<svg viewBox="0 0 1200 34" preserveAspectRatio="none">' +
        '<path d="M0 2 C 200 30, 400 30, 600 14 C 800 -2, 1000 28, 1200 8" fill="none" stroke="rgba(226,232,240,.32)" stroke-width="1.4"/>' +
        baubles +
      '</svg></div>';
  }

  function headerHTML(active) {
    var nav = PAGES.map(function (p) {
      return '<a class="site-nav__link' + (p.key === active ? ' is-active' : '') + '"' +
        ' href="' + p.href + '"' + (p.key === active ? ' aria-current="page"' : '') + '>' +
        '<span class="site-nav__dot"></span>' + p.label + '</a>';
    }).join('');
    return '<header class="site-header">' +
        '<div class="site-brand">' + LOGO +
          '<span class="site-brand__name">Synapse</span>' +
          '<span class="site-brand__divider"></span>' +
          '<span class="site-brand__page">' + (TITLES[active] || '') + '</span>' +
        '</div>' +
        '<button class="site-discord" id="siteDiscord" type="button" title="Нажми, чтобы скопировать тег Discord">' +
          DISCORD_ICON + '<span>antibotik</span>' +
        '</button>' +
        '<nav class="site-nav" aria-label="Основная навигация">' + nav + '</nav>' +
      '</header>';
  }

  function footerHTML() {
    return '<footer class="site-footer">' +
        '<span class="site-footer__left">Synapse · инструменты для STALCRAFT: X</span>' +
        '<span class="site-footer__right">' +
          '<span class="site-clock" id="siteClock">--:--</span>' +
          '<span>GitHub Pages</span>' +
        '</span>' +
      '</footer>';
  }

  var toastHost = null;
  function toast(message, type) {
    if (!toastHost) {
      toastHost = document.querySelector('.site-toasts');
      if (!toastHost) {
        toastHost = document.createElement('div');
        toastHost.className = 'site-toasts';
        document.body.appendChild(toastHost);
      }
    }
    var el = document.createElement('div');
    el.className = 'site-toast' + (type ? ' is-' + type : '');
    el.textContent = message;
    toastHost.appendChild(el);
    setTimeout(function () {
      el.classList.add('is-out');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
    }, 2800);
  }

  function clockTick() {
    var el = document.getElementById('siteClock');
    if (el) {
      var d = new Date();
      el.textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    }
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }

  function init() {
    var active = document.body.getAttribute('data-site-page') || 'home';
    var headerSlot = document.getElementById('siteHeader');
    if (headerSlot) headerSlot.innerHTML = festiveHTML() + headerHTML(active);
    var footerSlot = document.getElementById('siteFooter');
    if (footerSlot) footerSlot.outerHTML = footerHTML();

    var discord = document.getElementById('siteDiscord');
    if (discord) {
      discord.addEventListener('click', function () {
        copyText('antibotik').then(function (ok) {
          toast(ok ? 'Тег Discord antibotik скопирован' : 'Тег Discord: antibotik', ok ? 'success' : '');
        });
      });
    }

    clockTick();
    setInterval(clockTick, 30000);
  }

  window.SynapseUI = { toast: toast, pages: PAGES, init: init };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
