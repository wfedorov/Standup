/* Мобильная версия: масштаб первого экрана.
   tt растёт с шириной (≥1), но не больше, чем позволяет высота экрана: плашка 264 + 516·tt всегда укладывается в экран (100svh − 16),
   поэтому на невысоких телефонах она заканчивается ровно у нижнего края, а заголовок, картинки и билеты уменьшаются.
   tk — масштаб билетов (по ширине, и так же уменьшается при нехватке высоты). */
let __svhProbe;
function phoneScale() {
  const root = document.documentElement;
  const w = root.clientWidth;
  if (!__svhProbe) {
    __svhProbe = document.createElement('div');
    __svhProbe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:100svh;visibility:hidden;pointer-events:none';
    root.appendChild(__svhProbe);
  }
  const vh = __svhProbe.offsetHeight || innerHeight;
  const ttw = Math.max(1, w / 360), tkw = Math.max(.75, w / 360);
  const tth = (vh - 16 - 264) / 516;
  const tt = Math.max(.5, Math.min(ttw, tth));
  const tkv = tkw * tt / ttw;                       // вертикальный шаг рядов билетов: сжимается вместе с высотой экрана
  const tk = Math.min(tkw, Math.max(tkv, (w - 8) / 366));   // размер билетов: не меньше, чем нужно, чтобы доставать до боков плашки (с запасом 4 px)
  return { tt, tk, tkv };
}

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
  const phone = matchMedia('(max-width: 767px)').matches;
  let start = 0;                 // 30 ноября выбрано по умолчанию, как в макете
  let end = phone ? 0 : 3;       // на ПК диапазон 30 ноября — 3 декабря, на телефоне один день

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

  // Касание (телефон): смех только по настоящему тапу. Палец, который начал прокрутку, смеха не вызывает:
  // тап считаем по pointerup, если палец почти не сдвинулся, касание короткое и страница только что не ехала (инерция).
  var tap = null, lastScroll = 0;
  addEventListener('scroll', function () { lastScroll = Date.now(); }, { passive: true });
  function inert(el) { return el.closest && el.closest('button, [role="button"], input, select, textarea, label'); }
  document.addEventListener('pointerup', function (e) {
    var t = tap; tap = null;
    if (!t || e.pointerId !== t.id) return;
    if (Math.hypot(e.clientX - t.x, e.clientY - t.y) > 10 || Date.now() - t.at > 600) return;
    if (document.documentElement.classList.contains('preloading') || inert(e.target)) return;
    burst(e.clientX, e.clientY);
  });
  document.addEventListener('pointercancel', function () { tap = null; });   // браузер забрал жест под прокрутку

  document.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      tap = Date.now() - lastScroll < 150 ? null : { id: e.pointerId, x: e.clientX, y: e.clientY, at: Date.now() };
      return;
    }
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
    const phone = W < 500;                          // мобильная плашка 344 px: лучи из центра заголовка
    ox = W * (phone ? 0.5 : 0.5243) * S;
    // на телефоне плашка выше макета (780 + рост билетов) на лишнюю высоту экрана: центр лучей сдвигается на её половину
    const tt = phone ? phoneScale().tt : 1;
    const base = 780 + 516 * (tt - 1);
    oy = (phone ? 136 + 262 * tt + Math.max(0, H - base) / 2 : 377 + (H - 904) / 2) * S;   // центр лучей держится по центру заголовка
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

// Мобильная версия: в строке «Воронежа» один аватар, комики меняются по таймеру
(() => {
  const list = [...document.querySelectorAll('.hero__avatars .avatar')];
  if (list.length < 2) return;
  const mq = matchMedia('(max-width: 767px)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EVERY = 2500;   // мс на одного комика: успеваешь рассмотреть лицо, и смена не раздражает
  let i = 0, timer = null;
  const show = (n) => list.forEach((el, k) => el.classList.toggle('is-on', k === n));
  function sync() {
    clearInterval(timer);
    if (!mq.matches) { list.forEach((el) => el.classList.remove('is-on')); return; }
    show(i);
    if (!reduce) timer = setInterval(() => { i = (i + 1) % list.length; show(i); }, EVERY);
  }
  (mq.addEventListener ? mq.addEventListener('change', sync) : mq.addListener(sync));
  sync();
})();

/* Мобильная версия: --tk = ширина экрана / 360, по ней растут билеты на первом экране */
(() => {
  const root = document.documentElement;
  const mq = matchMedia('(max-width: 767px)');
  const set = () => {
    if (!mq.matches) { root.style.removeProperty('--tk'); root.style.removeProperty('--tkv'); root.style.removeProperty('--tt'); return; }
    const k = phoneScale();
    root.style.setProperty('--tk', k.tk.toFixed(4));
    root.style.setProperty('--tkv', k.tkv.toFixed(4));
    root.style.setProperty('--tt', k.tt.toFixed(4));
  };
  set();
  addEventListener('resize', set);
  mq.addEventListener?.('change', set);
})();

/* Мобильная версия: «жидкое стекло» бургера на WebGL.
   Подложку (жёлтая плашка + лучи + зерно) собираем в маленький 2D-canvas и кладём в текстуру;
   шейдер по краю кнопки преломляет её с лёгкой дисперсией, добавляет блик, рамку и тень.
   Без WebGL остаётся обычная полупрозрачная кнопка из CSS. */
(() => {
  const btn = document.querySelector('.burger');
  const hero = document.querySelector('.hero__container');
  const rays = document.querySelector('.hero__rays canvas');
  const GLASS = false;                               // по новому макету бургер без заливки (рамка 1px): стекло отключено, включить — true
  if (!GLASS || !btn || !hero) return;
  const mq = matchMedia('(max-width: 767px)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PAD = 16;                                   // запас подложки вокруг кнопки, px (на него смотрит преломление)

  const VS = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
  const FS = `precision highp float;
varying vec2 v;
uniform sampler2D tex;
uniform vec2 size;      // кнопка, px
uniform vec2 texSize;   // подложка, px
uniform float dpr, pad, press, time;
float sdBox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r; }
vec3 bg(vec2 p){ return texture2D(tex, (p + pad) / texSize).rgb; }
void main(){
  vec2 p = vec2(v.x * size.x, (1. - v.y) * size.y);   // px внутри кнопки, y вниз
  vec2 c = size * .5, h = c;
  float R = 8.;
  vec2 q = p - c;
  float sd = sdBox(q, h - 1., R - 1.);                 // граница на 1 px внутрь: сюда ложится рамка
  float e = .6;
  vec2 n = normalize(vec2(
    sdBox(q + vec2(e, 0.), h - 1., R - 1.) - sdBox(q - vec2(e, 0.), h - 1., R - 1.),
    sdBox(q + vec2(0., e), h - 1., R - 1.) - sdBox(q - vec2(0., e), h - 1., R - 1.)) + 1e-5);
  float depth = max(-sd, 0.);
  float T = 9.;
  float t = clamp(1. - depth / T, 0., 1.);
  float bend = (5. + 2. * press) * t * t;
  // мягкая «жидкая» рябь внутри: фон чуть плывёт, зерно течёт
  vec2 w = vec2(sin(p.y * .21 + time * .7 + sin(p.x * .15 + time * .4) * 1.6),
                cos(p.x * .19 - time * .6 + sin(p.y * .13 - time * .3) * 1.6)) * (4.2 + .8 * press);
  vec3 col;
  col.r = bg(p + w + n * bend * 1.1).r;
  col.g = bg(p + w + n * bend).g;
  col.b = bg(p + w + n * bend * .9).b;
  // без белой дымки: стекло чуть темнее и насыщеннее фона
  col *= .965 - .02 * t;
  // рамка 1 px бледно-жёлтая, под ней узкое тёплое свечение
  vec2 L = normalize(vec2(-.55, -.85));
  float side = .85 + .15 * max(dot(n, L), 0.);
  float ring = smoothstep(1.3, .5, depth) * .95 * side;
  float glow = smoothstep(3.2, .6, depth) * .28 * side;
  col = mix(col, vec3(1., .86, .24), glow);
  col = mix(col, vec3(1., 1., .52), ring);
  float a = clamp(.5 - sd, 0., 1.);                    // сглаженный контур
  col = clamp(col, 0., 1.);
  gl_FragColor = vec4(col * a, a);
}`;

  let gl = null, prog = null, texture = null, cv = null, off = null, octx = null, noise = null;
  let loc = {}, raf = 0, visible = true, press = 0, pressTarget = 0, ok = false;

  function compile(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function init() {
    if (ok) return true;
    try {
      cv = document.createElement('canvas');
      cv.className = 'burger__glass';
      cv.setAttribute('aria-hidden', 'true');
      gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
      if (!gl) return false;
      prog = gl.createProgram();
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(prog, 'a');
      gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      ['tex', 'size', 'texSize', 'dpr', 'pad', 'press', 'time'].forEach((k) => { loc[k] = gl.getUniformLocation(prog, k); });
      texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(loc.tex, 0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      off = document.createElement('canvas'); octx = off.getContext('2d');
      noise = new Image(); noise.src = 'assets/img/noise.png';
      cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stop(); });
      btn.insertBefore(cv, btn.firstChild);
      ok = true;
    } catch (err) { ok = false; cv = null; return false; }
    return true;
  }

  const yellow = () => (getComputedStyle(document.documentElement).getPropertyValue('--yellow').trim() || '#fcbc17');
  let yel = null;

  function frame(now) {
    raf = 0;
    if (!ok || !mq.matches) return;
    const r = btn.getBoundingClientRect(), hr = hero.getBoundingClientRect();
    const w = Math.round(r.width), h = Math.round(r.height);
    if (!w || !h) { schedule(); return; }
    const d = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.round(w * d), ch = Math.round(h * d);                     // канвас = вся кнопка с рамкой
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; gl.viewport(0, 0, cw, ch); }

    // подложка: жёлтый фон → лучи → зерно, как в hero
    const tw = w + 2 * PAD, th = h + 2 * PAD;
    const ow = Math.round(tw * d), oh = Math.round(th * d);
    if (off.width !== ow || off.height !== oh) { off.width = ow; off.height = oh; }
    yel = yel || yellow();
    octx.globalCompositeOperation = 'source-over';
    octx.fillStyle = yel; octx.fillRect(0, 0, ow, oh);
    const sx = r.left - PAD - hr.left, sy = r.top - PAD - hr.top;          // левый верхний угол подложки в координатах hero
    if (rays && rays.width) {
      const k = rays.width / hr.width;
      octx.drawImage(rays, sx * k, sy * k, tw * k, th * k, 0, 0, ow, oh);
    }
    if (noise && noise.complete && noise.naturalWidth) {
      octx.globalCompositeOperation = 'overlay';
      octx.drawImage(noise, -sx * d, -sy * d, 1888 * d, 1024 * d);
      octx.globalCompositeOperation = 'source-over';
    }
    gl.bindTexture(gl.TEXTURE_2D, texture);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, off); }
    catch (err) { noise = null; off = document.createElement('canvas'); octx = off.getContext('2d'); schedule(); return; }          // зерно с чужого origin «пачкает» canvas: рисуем без него

    press += (pressTarget - press) * .25;
    gl.uniform2f(loc.size, w, h);
    gl.uniform2f(loc.texSize, tw, th);
    gl.uniform1f(loc.dpr, d); gl.uniform1f(loc.pad, PAD); gl.uniform1f(loc.press, press); gl.uniform1f(loc.time, now / 1000);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (!reduce || Math.abs(pressTarget - press) > .01) schedule();
  }
  function schedule() { if (!raf && visible && ok && mq.matches) raf = requestAnimationFrame(frame); }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }

  function sync() {
    if (mq.matches) {
      if (init()) { btn.classList.add('has-gl'); schedule(); }
    } else { stop(); btn.classList.remove('has-gl'); }
  }
  btn.addEventListener('pointerdown', () => { pressTarget = 1; schedule(); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => btn.addEventListener(n, () => { pressTarget = 0; schedule(); }));
  if ('IntersectionObserver' in window) new IntersectionObserver((e) => { visible = e[0].isIntersecting; visible ? schedule() : stop(); }).observe(btn);
  addEventListener('resize', schedule);
  (mq.addEventListener ? mq.addEventListener('change', sync) : mq.addListener(sync));
  sync();
})();

