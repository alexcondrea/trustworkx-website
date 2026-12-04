/* Startseite: weiches Scrollen (Lenis, nur Mausrad/Trackpad am Desktop) und dezente Einblendungen.
   Touch, Tastatur und „Bewegung reduzieren“ bleiben nativ. Ohne JavaScript ist alles sichtbar. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var finePointer = matchMedia('(hover: hover) and (pointer: fine)');

  /* Einblendungen: nur Überschriften und Karten der ersten Abschnitte, jeweils einmal */
  var items = [].slice.call(document.querySelectorAll('[data-reveal]'));
  if (items.length && 'IntersectionObserver' in window && !reduce.matches) {
    root.classList.add('js-reveal');
    window.trustworkxReveal = true;
    var start = performance.now(), firstBatch = 0;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        /* Schon beim Laden sichtbare Elemente (große Bildschirme) kurz nach dem Hero einblenden */
        if (performance.now() - start < 1200) {
          entry.target.style.transitionDelay = (280 + firstBatch * 110) + 'ms';
          firstBatch++;
        }
        entry.target.classList.add('is-revealed');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
    /* Nutzer stellt während des Besuchs auf „Bewegung reduzieren“: alles sofort zeigen */
    reduce.addEventListener('change', function () {
      if (reduce.matches) items.forEach(function (el) { el.classList.add('is-revealed'); });
    });
  } else {
    root.classList.remove('js-reveal');
  }

  /* Weiches Scrollen mit kurzer Dämpfung; Dialoge und Popups scrollen nativ */
  var lenis = null;
  function setup() {
    var want = typeof window.Lenis === 'function' && finePointer.matches && !reduce.matches;
    if (want && !lenis) {
      lenis = new window.Lenis({
        lerp: 0.11,
        wheelMultiplier: 1,
        smoothWheel: true,
        syncTouch: false,
        anchors: false,
        autoRaf: true,
        allowNestedScroll: true,
        prevent: function (node) {
          return !!(node && node.closest && node.closest('dialog, .feature-popover, [data-lenis-prevent]'));
        }
      });
    } else if (!want && lenis) {
      lenis.destroy();
      lenis = null;
    }
  }
  setup();
  reduce.addEventListener('change', setup);
  finePointer.addEventListener('change', setup);
})();
