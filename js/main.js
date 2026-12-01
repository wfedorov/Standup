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
  cards.forEach((el, i) => el.style.setProperty('--d', `${0.15 + (i % 5) * 0.12 + Math.floor(i / 5) * 0.2}s`));   // по колонкам, второй ряд чуть позже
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

// Лучи света в hero. 64 луча в шести слоях; у каждого слоя своё качание, «дыхание» ширины и свечение (как в макете).
// Рисуем на canvas в 1/6 размера и растягиваем CSS-ом: края мягкие без blur, кадр лёгкий — лучи идут плавно.
(() => {
  const box = document.querySelector('.hero__rays');
  if (!box) return;
  const cv = document.createElement('canvas');
  box.appendChild(cv);
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const S = 1 / 6, ALPHA = 0.12, DEG = Math.PI / 180;

  // p — шаг между лучами (°), from — угол первого луча, w0/w1 — ширина луча (°), s — размах качания (°),
  // dur — период дыхания (с, качание в 1,4 раза медленнее), glow — период свечения (с), gd — сдвиг фазы свечения (с)
  const LAYERS = [
    { p: 45,   from: 0.8,   w0: 4,    w1: 10.4, s: 3.5,  dur: 3.33, glow: 3,    gd: 0 },
    { p: 45,   from: 23.3,  w0: 10.4, w1: 4,    s: -3.5, dur: 3.33, glow: 3,    gd: -1.5 },
    { p: 45,   from: 11.5,  w0: 1.5,  w1: 5.1,  s: -4,   dur: 4.33, glow: 4,    gd: -0.67 },
    { p: 45,   from: 34,    w0: 5.1,  w1: 1.5,  s: 4,    dur: 4.33, glow: 4,    gd: -2.67 },
    { p: 22.5, from: 6.15,  w0: 1.5,  w1: 4.8,  s: 3,    dur: 3.67, glow: 3.33, gd: -1 },
    { p: 22.5, from: 17.4,  w0: 4.8,  w1: 1.5,  s: -3,   dur: 3.67, glow: 3.33, gd: -2.33 },
  ];

  // cubic-bezier как в CSS
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const X = (t) => ((ax * t + bx) * t + cx) * t, Y = (t) => ((ay * t + by) * t + cy) * t;
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let lo = 0, hi = 1, t = x;
      for (let i = 0; i < 24; i++) { const v = X(t); if (Math.abs(v - x) < 1e-5) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
      return Y(t);
    };
  }
  const easeIO = bezier(0.42, 0, 0.58, 1);         // ease-in-out
  const easeIntro = bezier(0.3, 0.45, 0.4, 1);     // вспышка при загрузке

  // значение «туда-обратно» (animation-direction: alternate) от a до b
  function alt(t, dur, a, b) {
    const ph = t / dur, c = Math.floor(ph);
    let f = ph - c;
    if (c % 2) f = 1 - f;
    return a + (b - a) * easeIO(f);
  }

  let W = 0, H = 0, ox = 0, oy = 0, R = 0;
  function resize() {
    W = box.offsetWidth; H = box.offsetHeight;
    if (!W || !H) return;
    cv.width = Math.ceil(W * S); cv.height = Math.ceil(H * S);
    ox = W * 0.5243 * S;
    oy = (377 + (H - 904) / 2) * S;                // центр лучей держится по центру заголовка
    R = Math.hypot(Math.max(ox, cv.width - ox), Math.max(oy, cv.height - oy)) * 1.15;
    draw(last);
  }

  let t0 = 0, last = 0;
  function draw(now) {
    last = now;
    if (!cv.width) return;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (!root.classList.contains('is-loaded') && !reduce) return;
    if (!t0) t0 = now;
    const t = reduce ? 0 : (now - t0) / 1000;
    const grow = reduce ? 1 : easeIntro((t - 0.08) / 3);
    const shoot = reduce ? 1800 : 1800 * easeIntro(t / 3.2);
    if (shoot <= 0.5) return;
    for (const L of LAYERS) {
      const w = (reduce ? L.w0 : alt(t, L.dur, L.w0, L.w1)) * grow;
      if (w <= 0.001) continue;
      const sway = reduce ? 0 : alt(t, L.dur * 1.4, -L.s, L.s);
      const op = reduce ? 0.8 : alt(t - L.gd, L.glow, 0.6, 1);
      ctx.fillStyle = 'rgba(255,255,255,' + (ALPHA * op).toFixed(4) + ')';
      ctx.beginPath();
      const hw = w / 2 * DEG;
      for (let a = L.from + sway; a < 360 + L.from + sway - 0.01; a += L.p) {
        const r = a * DEG, a1 = r - hw, a2 = r + hw;
        ctx.moveTo(ox, oy);
        ctx.lineTo(ox + R * Math.sin(a1), oy - R * Math.cos(a1));
        ctx.lineTo(ox + R * Math.sin(a2), oy - R * Math.cos(a2));
        ctx.closePath();
      }
      ctx.fill();
    }
    // лучи «выстреливают» из центра: круг-маска растёт от 0 до 1800 (мягкий край 240)
    const outer = shoot * S, inner = Math.max(0, shoot - 240) * S;
    if (outer < R) {
      const g = ctx.createRadialGradient(ox, oy, inner, ox, oy, outer);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalCompositeOperation = 'destination-in';
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, cv.width, cv.height);
    }
  }

  let running = false, visible = true;
  function frame(now) {
    if (!running) return;
    draw(now);
    requestAnimationFrame(frame);
  }
  function setRunning(on) {
    if (reduce) return;
    if (on && !running) { running = true; requestAnimationFrame(frame); }
    else if (!on) running = false;
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((e) => { visible = e[0].isIntersecting; setRunning(visible); }).observe(box);
  }
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(box); else window.addEventListener('resize', resize);
  resize();
  if (reduce) { root.classList.contains('is-loaded') ? draw(0) : new MutationObserver(() => draw(0)).observe(root, { attributes: true, attributeFilter: ['class'] }); }
  else setRunning(true);
})();
