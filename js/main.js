// При обновлении всегда начинаем с первого экрана (браузер иначе восстанавливает прокрутку)
(() => {
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) {}
  const top = () => window.scrollTo(0, 0);
  top();
  window.addEventListener('load', top);
  window.addEventListener('pageshow', top);   // возврат «назад» из кэша тоже
  window.addEventListener('pagehide', top);   // сбросить до ухода, чтобы браузер запомнил верх
})();

// Афиша: выбор даты или диапазона дат и прокрутка ленты
(() => {
  const root = document.querySelector('[data-dates]');
  if (!root) return;

  const track = root.querySelector('[data-dates-track]');
  const days = [...root.querySelectorAll('.day')];
  let start = 0;   // 30 ноября выбрано по умолчанию, как в макете
  let end = 3;     // диапазон 30 ноября — 3 декабря

  function render() {
    days.forEach((el, i) => {
      const inRange = i >= start && i <= end;
      el.classList.toggle('is-range', inRange);
      el.classList.toggle('is-start', i === start);
      el.classList.toggle('is-end', i === end);
      el.setAttribute('aria-pressed', String(inRange));
    });
    root.dispatchEvent(new CustomEvent('afisha:datechange', {
      bubbles: true,
      detail: { start: days[start].dataset.index, end: days[end].dataset.index },
    }));
  }

  days.forEach((el, i) => {
    el.addEventListener('click', () => {
      const single = start === end;
      if (single) {
        // второй клик задаёт конец диапазона
        if (i < start) { end = start; start = i; } else { end = i; }
      } else {
        // новый выбор начинается с одной даты
        start = end = i;
      }
      render();
    });
  });

  const next = root.querySelector('[data-dates-next]');
  if (next) {
    next.addEventListener('click', () => {
      track.scrollBy({ left: track.clientWidth * 0.5, behavior: 'smooth' });
    });
  }

  render();
})();

// Адаптивность для ПК: макет нарисован на 1920.
// 1280–1919 — пропорционально сжимаем всю страницу (zoom), шире 1920 — оставляем 1:1,
// hero центрируется, афиша добавляет колонки.
(() => {
  const MIN = 1280, BASE = 1920;
  const root = document.documentElement;
  function fit() {
    const k = Math.min(1, Math.max(MIN, root.clientWidth) / BASE);
    root.style.setProperty('--k', k.toFixed(4));
    root.style.setProperty('--vh', (root.clientHeight / k).toFixed(1) + 'px');   // высота окна в единицах макета
  }
  fit();
  window.addEventListener('resize', fit);
})();

// Анимация афиши: заголовок, лента дат и карточки появляются каждый раз, когда блок попадает в экран
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const head = document.querySelector('.afisha__head');
  const dates = document.querySelector('.dates');
  const cards = [...document.querySelectorAll('.event')];
  const items = [head, dates, ...cards].filter(Boolean);

  document.querySelectorAll('.day').forEach((d, i) => d.style.setProperty('--i', i));
  cards.forEach((el, i) => el.style.setProperty('--d', `${0.15 + i * 0.12}s`));
  items.forEach((el) => el.classList.add('reveal'));

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting && e.intersectionRatio > 0.01) e.target.classList.add('is-in');  // хватает и узкой полоски
      else if (!e.isIntersecting) e.target.classList.remove('is-in');                      // вышел из экрана — сыграем снова
    });
  }, { threshold: [0, 0.01] });
  items.forEach((el) => io.observe(el));

  // «пульс» цифры при выборе даты
  document.querySelectorAll('.day').forEach((d) => d.addEventListener('click', () => {
    d.classList.remove('pulse'); void d.offsetWidth; d.classList.add('pulse');
  }));
})();

// (5) «Ха-ха» веером над микрофоном при клике (веер вверх, как искры на kolibri.studio)
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var WORDS = ['ха-ха', 'хо-хо', 'хе-хе', 'хи-хи'];
  var FAN = [-72, 0, 72];            // градусы от «вверх»
  var alive = 0;
  var rnd = function (a, b) { return a + Math.random() * (b - a); };

  function burst(x, y) {
    if (alive > 16) return;
    var pool = WORDS.slice().sort(function () { return Math.random() - 0.5; });   // каждый раз три разных из четырёх
    for (var i = 0; i < FAN.length; i++) {
      var deg = FAN[i] + rnd(-5, 5), a = deg * Math.PI / 180;
      var d = rnd(52, 58);
      var el = document.createElement('span');
      el.className = 'laugh';
      el.textContent = pool[i];
      el.style.fontSize = Math.round(rnd(15, 23)) + 'px';
      document.documentElement.appendChild(el);
      alive++;
      var at = function (r, sc, rot) {
        return 'translate(' + (x + Math.sin(a) * r) + 'px,' + (y - Math.cos(a) * r) + 'px) translate(-50%,-50%) rotate(' + rot + 'deg) scale(' + sc + ')';
      };
      var tilt = deg * 0.3;
      var anim = el.animate([
        { transform: at(8, 0.5, 0),            opacity: 0, easing: 'cubic-bezier(.2,.8,.3,1)' },
        { transform: at(d, 1, tilt),           opacity: 1, offset: 0.35, easing: 'linear' },
        { transform: at(d + 3, 1, tilt),       opacity: 1, offset: 0.65, easing: 'ease-in' },
        { transform: at(d + 9, 0.9, tilt),     opacity: 0 }
      ], { duration: Math.round(rnd(800, 920)), easing: 'linear', fill: 'forwards' });
      anim.onfinish = (function (node) { return function () { node.remove(); alive--; }; })(el);
    }
  }

  document.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (document.documentElement.classList.contains('preloading')) return;   // на прелоадере смеха нет
    // смех только там, где клик не остаётся на странице: пустые места и ссылки (сайт многостраничный, ссылки ведут на другие страницы).
    // Не показываем на кнопках (даты, стрелки слайдера и т. п.) и полях ввода — там клик меняет состояние на месте.
    if (e.target.closest && e.target.closest('button, [role="button"], input, select, textarea, label')) return;
    burst(e.clientX, e.clientY);
  });
})();
