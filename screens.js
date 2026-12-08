/* Логика прототипа. Компоненты (octano-kit.js) не менялись: тут только связка экранов. */
(function () {
  'use strict';

  var BASE_PRICE = 550;                 // изначальная цена блюда «Поке с тунцом»
  var fmt = OctanoKit.formatPrice;
  var $ = function (id) { return document.getElementById(id); };

  var device = $('device'), screen1 = $('screen1'), scroll2 = $('scroll2');
  var priceBtn = $('priceBtn'), priceSum = $('priceSum');
  var basketBtn = $('basketBtn'), basketSum = $('basketSum');
  var toppings = $('toppings'), stepper1 = $('stepper1');
  var facts = $('facts'), infoIcon = $('infoIcon'), infoClose = $('infoClose');
  var backBtn = document.querySelector('.fixed--back');

  var toppingEls = Array.prototype.slice.call(toppings.querySelectorAll('.o-topping'));
  var cards = Array.prototype.slice.call(document.querySelectorAll('#screen2 .o-product-card'));
  var card1 = cards[0];
  var stepperTpl = stepper1.cloneNode(true); stepperTpl.removeAttribute('id');   // шаблон степпера из разметки (компонент кита)

  var unitPrice = BASE_PRICE;                  // цена на price button: блюдо + выбранные топпинги (живая)
  var committedUnit = BASE_PRICE;              // цена первой карточки, как она лежит в корзине
  var committedToppings = [];                  // топпинги, с которыми блюдо лежит в корзине
  var qtys = new Map();                        // карточка → количество (только добавленные)
  var onS1 = true;                             // какой экран сейчас виден
  var moving = false;

  /* ---- масштаб, чтобы экран 393×852 помещался в окно ---- */
  function fit() {
    var k = Math.min(1, (window.innerHeight - 24) / 852, (window.innerWidth - 12) / 393);
    device.style.setProperty('--fit', k > 0 ? k : 1);
  }
  window.addEventListener('resize', fit);
  fit();

  /* ---- топпинги → price button (пересчёт от изначальной цены, ниже неё не бывает) ---- */
  function selectedIdx() {
    var r = [];
    toppingEls.forEach(function (t, i) { if (t.classList.contains('is-selected')) r.push(i); });
    return r;
  }
  document.addEventListener('o:topping', function () {
    var sum = 0;
    selectedIdx().forEach(function (i) { sum += Number(toppingEls[i].getAttribute('data-price') || 0); });
    unitPrice = BASE_PRICE + sum;
    priceSum.textContent = fmt(unitPrice);
  });
  function setToppings(idx) {                  // выставить выбранные топпинги (через клики по компоненту)
    toppingEls.forEach(function (t, i) {
      if (t.classList.contains('is-selected') !== (idx.indexOf(i) !== -1)) t.click();
    });
  }

  /* ---- information icon ⇄ arrow right (close) ---- */
  function syncInfo() {
    var open = facts.classList.contains('is-open');
    infoIcon.classList.toggle('is-gone', open);
    infoClose.classList.toggle('is-gone', !open);
  }
  new MutationObserver(syncInfo).observe(facts, { attributes: true, attributeFilter: ['class'] });
  syncInfo();

  /* ---- корзина: сумма по всем добавленным карточкам ---- */
  function cardPrice(card) { return card === card1 ? committedUnit : Number(card.getAttribute('data-price')); }

  function updateBasket() {
    var total = 0;
    qtys.forEach(function (q, card) { total += q * cardPrice(card); });
    basketSum.textContent = fmt(total);
    var empty = total === 0;
    basketBtn.classList.toggle('is-gone', empty);
    scroll2.classList.toggle('no-basket', empty);  // корзины нет — низ списка подтягивается к карточкам (16px над таб-баром)
  }

  function swapAction(card, el) {
    var body = card.querySelector('.o-product-card__body');
    body.replaceChild(el, body.querySelector('.o-card-price, [data-o-stepper]'));
  }
  function showStepper(card, value) {
    var st = stepperTpl.cloneNode(true);
    swapAction(card, st);
    OctanoKit.setStepper(st, value);
    qtys.set(card, value);
  }
  function showDefault(card) {
    var def = document.createElement('button');
    def.className = 'o-card-price';
    def.type = 'button';
    def.textContent = fmt(card === card1 ? BASE_PRICE : Number(card.getAttribute('data-price')));
    swapAction(card, def);
    qtys.delete(card);
  }

  /* карточка первой позиции начинается в Default: пока ничего не добавлено, корзины нет */
  showDefault(card1);
  updateBasket();

  /* ---- переходы между экранами: move out (down), ease in-out, 300 мс ---- */
  var afterMove = null;
  function slideOut() {                        // экран 1 уезжает вниз → виден экран 2
    if (moving || !onS1) return;
    moving = true; onS1 = false;
    screen1.classList.add('is-leaving');
  }
  function slideIn() {                         // экран 1 выезжает обратно
    if (moving || onS1) return;
    moving = true; onS1 = true;
    screen1.classList.remove('is-gone');
    void screen1.offsetHeight;
    screen1.classList.remove('is-leaving');
  }
  screen1.addEventListener('transitionend', function (e) {
    if (e.target !== screen1 || e.propertyName !== 'transform') return;
    moving = false;
    if (!onS1) {
      screen1.classList.add('is-gone');
      if (afterMove) { afterMove(); afterMove = null; }
    }
  });

  /* price button: pressed 20 мс → блюдо в корзине → переход на экран 2 */
  priceBtn.addEventListener('click', function () {
    if (moving || !onS1) return;
    priceBtn.classList.add('is-pressed');
    setTimeout(function () {
      priceBtn.classList.remove('is-pressed');
      committedUnit = unitPrice;
      committedToppings = selectedIdx();
      if (qtys.has(card1)) { OctanoKit.setStepper(card1.querySelector('[data-o-stepper]'), qtys.get(card1)); }
      else showStepper(card1, 1);
      updateBasket();
      slideOut();
    }, 20);
  });

  /* arrow back: на экран 2 можно перейти всегда, ничего не добавляя */
  backBtn.addEventListener('click', function () {
    if (moving || !onS1) return;
    afterMove = function () {                  // после ухода экрана 1 приводим топпинги в соответствие с корзиной
      setToppings(qtys.has(card1) ? committedToppings : []);
    };
    slideOut();
  });

  /* ---- экран 2 ---- */
  // цена на карточке → карточка добавлена (stepper = 1)
  $('screen2').addEventListener('click', function (e) {
    var b = e.target.closest('.o-card-price');
    if (b) {
      var card = b.closest('.o-product-card');
      if (card === card1) { committedUnit = unitPrice; committedToppings = selectedIdx(); }
      showStepper(card, 1);
      updateBasket();
      return;
    }
    // нажатие на первую карточку (не на степпер) → открывается её экран с теми топпингами, с которыми она в корзине
    if (card1.contains(e.target) && !e.target.closest('[data-o-stepper]')) slideIn();
  });

  // stepper на любой карточке
  document.addEventListener('o:stepper', function (e) {
    var card = e.detail.el.closest('.o-product-card');
    if (!card) return;
    if (e.detail.value > 0) { qtys.set(card, e.detail.value); updateBasket(); return; }
    showDefault(card);                         // минус на единице → Default с изначальной ценой
    if (card === card1) {                      // первая карточка снова «чистое» блюдо
      committedToppings = [];
      setToppings([]);
      committedUnit = unitPrice;               // = 550 после сброса топпингов
    }
    updateBasket();
  });
})();
