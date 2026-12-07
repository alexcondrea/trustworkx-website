/* Anbindung der Startseite an Plattform und Checkout.
   Gleiche Dateien auf Staging und Live: nur die Live-Domain spricht mit der Produktiv-App. */
(function () {
  'use strict';
  var LIVE = location.hostname === 'www.trustworkx.de';
  var API_BASE = LIVE ? 'https://app.trustworkx.de' : 'https://staging.trustworkx.de';

  if (!LIVE) {
    /* Staging nicht indexieren */
    var robots = document.createElement('meta');
    robots.name = 'robots'; robots.content = 'noindex, nofollow';
    document.head.appendChild(robots);
    document.querySelectorAll('a[href^="https://app.trustworkx.de"]').forEach(function (a) {
      a.href = a.href.replace('https://app.trustworkx.de', 'https://staging.trustworkx.de');
    });
  }

  /* Paketkarten: weitere Leistungen auf- und zuklappen */
  document.querySelectorAll('.features-toggle').forEach(function (btn) {
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    var label = btn.querySelector('.features-toggle-label');
    if (!panel) return;
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      panel.hidden = !open;
      label.textContent = open ? 'Weniger anzeigen' : 'Alle Leistungen anzeigen';
      equalizeCards();
    });
  });

  /* Zugeklappt sind alle Paketkarten gleich hoch („Alle Leistungen anzeigen“ auf einer Linie);
     aufgeklappt wächst nur die angeklickte Karte. */
  var priceCards = [].slice.call(document.querySelectorAll('#preise .price-card'));
  function equalizeCards() {
    if (!priceCards.length) return;
    priceCards.forEach(function (c) { c.style.minHeight = ''; });
    var max = 0;
    priceCards.forEach(function (c) {
      var more = c.querySelector('.features-more');
      var extra = more && !more.hidden ? more.getBoundingClientRect().height + parseFloat(getComputedStyle(more).marginTop || 0) : 0;
      max = Math.max(max, c.getBoundingClientRect().height - extra);
    });
    priceCards.forEach(function (c) { c.style.minHeight = Math.ceil(max) + 'px'; });
  }
  equalizeCards();
  window.addEventListener('load', equalizeCards);
  window.addEventListener('resize', equalizeCards);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(equalizeCards);

  /* Pakete auf dem Handy: nebeneinander zum Wischen, Paketnamen darüber springen zum Paket.
     Beim Laden steht das empfohlene Paket in der Mitte. Desktop bleibt unverändert. */
  var grid = document.querySelector('.pricing-grid');
  var planButtons = [].slice.call(document.querySelectorAll('[data-plan-target]'));
  if (grid && planButtons.length) {
    var planCards = [].slice.call(grid.querySelectorAll('.price-card'));
    var narrow = matchMedia('(max-width: 680px)');
    var calm = matchMedia('(prefers-reduced-motion: reduce)');
    var cardFor = function (name) {
      return planCards.filter(function (c) { var h = c.querySelector('h3'); return h && h.textContent.trim() === name; })[0];
    };
    var centerOn = function (card, smooth) {
      if (!card) return;
      grid.scrollTo({ left: card.offsetLeft - (grid.clientWidth - card.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'auto' });
    };
    var markCurrent = function () {
      var mid = grid.scrollLeft + grid.clientWidth / 2, best = null, dist = Infinity;
      planCards.forEach(function (c) { var d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < dist) { dist = d; best = c; } });
      planButtons.forEach(function (btn) {
        var on = best && cardFor(btn.dataset.planTarget) === best;
        if (on) btn.setAttribute('aria-current', 'true'); else btn.removeAttribute('aria-current');
      });
    };
    planButtons.forEach(function (btn) {
      btn.addEventListener('click', function () { centerOn(cardFor(btn.dataset.planTarget), !calm.matches); });
    });
    var ticking = false;
    grid.addEventListener('scroll', function () {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () { ticking = false; markCurrent(); });
    }, { passive: true });
    var startPosition = function () {
      if (!narrow.matches) return;
      centerOn(grid.querySelector('.price-card.recommended') || planCards[0], false);
      markCurrent();
    };
    startPosition();
    window.addEventListener('load', startPosition);
    narrow.addEventListener('change', startPosition);
  }

  /* Header-Glaswellen (nur Desktop): Kreuzungspunkt (50 % / 61 % der Grafik) hinter das Signet legen */
  var waves = document.querySelector('.hero-waves-box');
  var signet = document.querySelector('.connection img');
  function placeWaves() {
    if (!waves || !signet || !waves.offsetParent) return;
    var layer = waves.closest('.hero-waves');
    var box = layer.getBoundingClientRect();
    var s = signet.getBoundingClientRect();
    var h = waves.getBoundingClientRect().height;
    var cross = 0.61;
    layer.style.setProperty('--waves-top', (s.top + s.height / 2 - box.top - h * cross) + 'px');
    waves.closest('.hero-waves').classList.add('is-placed');
  }
  window.addEventListener('resize', placeWaves);
  window.addEventListener('load', placeWaves);
  placeWaves();

  var billing = document.getElementById('billing-toggle');
  function isAnnual() { return !!billing && billing.getAttribute('aria-checked') === 'true'; }

  function updateCtaLinks() {
    document.querySelectorAll('.plan-cta').forEach(function (a) {
      a.href = 'checkout.html?plan=' + encodeURIComponent(a.dataset.plan) +
        '&interval=' + (isAnnual() ? 'year' : 'month');
    });
  }
  if (billing) {
    new MutationObserver(updateCtaLinks).observe(billing, { attributes: true, attributeFilter: ['aria-checked'] });
  }
  window.addEventListener('pageshow', updateCtaLinks);
  updateCtaLinks();

  function renderPrices() {
    var annual = isAnnual();
    document.querySelectorAll('.price-card').forEach(function (card) {
      var strong = card.querySelector('.amount strong');
      var note = card.querySelector('.annual');
      if (!strong || !note) return;
      strong.textContent = (annual ? strong.dataset.year : strong.dataset.month) + ' €';
      note.replaceChildren(
        document.createTextNode(annual ? 'Bei monatlicher Buchung' : 'Bei jährlicher Buchung'),
        document.createElement('br'));
      var b = document.createElement('b');
      b.textContent = annual ? note.dataset.month + ' € / Monat' : note.dataset.year + ' € / Jahr';
      note.append(b);
    });
  }

  function fmt(cents) {
    return (cents / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  fetch(API_BASE + '/api/products')
    .then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); return res.json(); })
    .then(function (data) {
      var byName = {};
      (data.products || []).forEach(function (p) { byName[String(p.name).toUpperCase()] = p; });
      document.querySelectorAll('.price-card').forEach(function (card) {
        var h3 = card.querySelector('h3');
        var product = h3 && byName[h3.textContent.trim().toUpperCase()];
        if (!product) return;
        var strong = card.querySelector('.amount strong');
        var note = card.querySelector('.annual');
        (product.prices || []).forEach(function (price) {
          var key = price.interval === 'month' ? 'month' : price.interval === 'year' ? 'year' : null;
          if (!key || typeof price.amountCents !== 'number') return;
          strong.dataset[key] = fmt(price.amountCents);
          note.dataset[key] = fmt(price.amountCents);
        });
      });
      renderPrices();
    })
    .catch(function () { /* API nicht erreichbar: feste Ersatzpreise bleiben stehen */ });
})();
