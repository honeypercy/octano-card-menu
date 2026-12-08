/* ==========================================================================
   Octano UI kit — поведение компонентов (иконки теперь в CSS)
   Подключение: <link rel="stylesheet" href="octano-kit.css"> и <script src="octano-kit.js"></script>
   Всё работает через data-атрибуты, писать JS для компонентов не нужно (см. README.md).
   ========================================================================== */
(function () {
  'use strict';

  /* 2100 -> «2 100 ₽» */
  function formatPrice(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0') + '\u00A0₽';
  }

  /* ---------- паттерн: лента с горизонтальной прокруткой (.o-hscroll) ---------- */
  var dragMoved = false;
  function arrowsFor(sc) {
    return sc.id ? Array.prototype.slice.call(document.querySelectorAll('[data-scroll-next="#' + sc.id + '"]')) : [];
  }
  function updateArrows(sc) {
    var atEnd = sc.scrollLeft >= sc.scrollWidth - sc.clientWidth - 1;
    arrowsFor(sc).forEach(function (a) { a.classList.toggle('is-hidden', atEnd); });
  }
  function initScroller(sc) {
    if (sc.__oInit) return;
    sc.__oInit = true;
    sc.addEventListener('scroll', function () { updateArrows(sc); }, { passive: true });
    updateArrows(sc);
    var drag = null;
    sc.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse') return;
      drag = { x: e.clientX, left: sc.scrollLeft };
      dragMoved = false;
    });
    window.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var k = sc.getBoundingClientRect().width / sc.offsetWidth || 1;   /* учёт масштаба экрана */
      var dx = (e.clientX - drag.x) / k;
      if (Math.abs(dx) > 4) { dragMoved = true; sc.classList.add('is-dragging'); }
      if (dragMoved) sc.scrollLeft = drag.left - dx;
    });
    window.addEventListener('pointerup', function () {
      if (!drag) return;
      drag = null;
      sc.classList.remove('is-dragging');
      setTimeout(function () { dragMoved = false; }, 50);
    });
  }

  /* ---------- stepper ---------- */
  function setStepper(el, value) {
    var min = Number(el.getAttribute('data-min') || 0);
    var max = Number(el.getAttribute('data-max') || 10);
    value = Math.max(min, Math.min(max, value));
    el.setAttribute('data-value', value);
    var btns = el.querySelectorAll('[data-step]');
    el.querySelector('.o-stepper__value').textContent = value;
    btns[0].disabled = value <= min;
    btns[1].disabled = value >= max;
    return value;
  }

  /* ---------- клики (делегирование) ---------- */
  function onActivate(e) {
    var t = e.target;

    /* topping: Default <-> selected */
    var top = t.closest('[data-o-topping]');
    if (top) {
      if (dragMoved) { e.preventDefault(); e.stopPropagation(); return; }
      var on = !top.classList.contains('is-selected');
      top.classList.toggle('is-selected', on);
      top.setAttribute('aria-pressed', String(on));
      top.dispatchEvent(new CustomEvent('o:topping', { bubbles: true, detail: { el: top, selected: on, price: Number(top.getAttribute('data-price') || 0) } }));
      return;
    }

    /* arrow right: data-scroll-next="#id" прокручивает ленту */
    var next = t.closest('[data-scroll-next]');
    if (next) {
      var sc = document.querySelector(next.getAttribute('data-scroll-next'));
      if (sc) sc.scrollBy({ left: 216, behavior: 'smooth' });
      return;
    }

    /* показать / скрыть блок: data-toggle="#id" -> класс is-open (например, information icon) */
    var tg = t.closest('[data-toggle]');
    if (tg) {
      var box = document.querySelector(tg.getAttribute('data-toggle'));
      if (box) tg.setAttribute('aria-expanded', String(box.classList.toggle('is-open')));
      return;
    }

    /* «Читать полностью» / «Скрыть»: data-readmore="#id" data-more="..." data-less="..." */
    var rm = t.closest('[data-readmore]');
    if (rm) {
      var txt = document.querySelector(rm.getAttribute('data-readmore'));
      if (txt) {
        var open = txt.classList.contains('is-clamped');
        txt.classList.toggle('is-clamped', !open);
        rm.textContent = open ? (rm.getAttribute('data-less') || 'Скрыть') : (rm.getAttribute('data-more') || 'Читать полностью');
        rm.setAttribute('aria-expanded', String(open));
      }
      return;
    }

    /* stepper: data-step="-1" / "1" */
    var st = t.closest('[data-step]');
    if (st) {
      var el = st.closest('[data-o-stepper]');
      var v = setStepper(el, Number(el.getAttribute('data-value') || 0) + Number(st.getAttribute('data-step')));
      el.dispatchEvent(new CustomEvent('o:stepper', { bubbles: true, detail: { el: el, value: v } }));
    }
  }
  document.addEventListener('click', onActivate);
  /* иконка с role="button" (information icon) работает и с клавиатуры */
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.getAttribute && e.target.getAttribute('role') === 'button') {
      e.preventDefault();
      onActivate(e);
    }
  });

  function init(root) {
    root = root || document;
    Array.prototype.forEach.call(root.querySelectorAll('.o-hscroll'), initScroller);
    Array.prototype.forEach.call(root.querySelectorAll('[data-o-stepper]'), function (el) {
      setStepper(el, Number(el.getAttribute('data-value') || 0));
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(); });
  else init();
  window.addEventListener('load', function () { init(); });

  window.OctanoKit = { formatPrice: formatPrice, init: init, setStepper: setStepper };
})();
