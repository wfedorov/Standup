(() => {
  'use strict';
  const $ = (s, r = document) => r ? r.querySelector(s) : null;
  const $$ = (s, r = document) => r ? [...r.querySelectorAll(s)] : [];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* На телефоне адресная строка прячется при прокрутке и шлёт resize. Ширина та же, значит пересчитывать нечего */
  const phoneMq = matchMedia('(max-width:768px)'); let widthWas = innerWidth;
  addEventListener('resize', e => { if (phoneMq.matches && innerWidth === widthWas) e.stopImmediatePropagation(); widthWas = innerWidth; }, true);
  addEventListener('resize', () => fitFirst(true));
  const screenH = () => phoneMq.matches ? document.documentElement.clientHeight : innerHeight;
  /* Телефон: между первым экраном и нижней панелью всегда 8px. Меряем по самой панели: у каждого браузера свой отступ снизу */
  const navBar = $('.bar'); let firstH = 0;
  const fitFirst = fresh => {
    const root = document.documentElement;
    if (!phoneMq.matches) { firstH = 0; root.style.removeProperty('--hh'); return; }
    if (!fresh && scrollY > 8) return;
    const h = Math.max(420, Math.floor(navBar.getBoundingClientRect().top) - 16);
    if (fresh || !firstH || h < firstH) { firstH = h; root.style.setProperty('--hh', h + 'px'); }
  };
  fitFirst(true); new ResizeObserver(() => fitFirst()).observe(navBar); addEventListener('load', () => fitFirst());


  /* Куда отправлять заявки. Пока адрес пустой, форма только показывает ответ «Заявка у нас» */
  const FORM_URL = '';

  /* ---------- Даты и фильтр афиши ---------- */
  if ($('.dates')) {
  const dates = $('.dates'), row = $('.dates__row'), shows = $$('.show'), grid = $('.shows'), none = $('.shows__none');
  const iso = d => d.toISOString().slice(0, 10);
  const start = new Date(dates.dataset.from + 'T00:00:00Z');
  const wd = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
  const months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  for (let i = 0; i < +dates.dataset.days; i++) {
    const d = new Date(start); d.setUTCDate(d.getUTCDate() + i);
    const b = document.createElement('button'), w = d.getUTCDay();
    b.type = 'button'; b.dataset.d = iso(d);
    b.className = 'day' + (w % 6 === 0 ? ' we' : '') + (w === 1 ? ' mon' : '');
    b.setAttribute('aria-label', `${d.getUTCDate()} ${months[d.getUTCMonth()]}, ${wd[w]}`);
    b.style.setProperty('--i', i);
    b.innerHTML = `<span><b>${d.getUTCDate()}</b><small>${wd[w]}</small></span>`;
    row.append(b);
  }
  const days = $$('.day');
  /* Сначала дата не выбрана и показаны два ряда ближайших шоу. Клик по дню выбирает день, клик по второму дню собирает период */
  const ROWS = 2, desk = matchMedia('(min-width:769px)');
  let range = null, pages = 1;
  const more = $('.more');
  more?.addEventListener('click', () => { pages++; paint(); });
  const cardHeight = () => {                          // высота карточки при выбранной дате: такой же высоты экран «нет стендапа»
    const s = shows[0], was = s.hidden; s.hidden = false; const h = s.offsetHeight; s.hidden = was; return h;
  };
  const paint = () => {
    const [a, z] = range || [];
    days.forEach(b => {
      const d = b.dataset.d, on = !!range && d >= a && d <= z;
      b.classList.toggle('in', on); b.classList.toggle('a', d === a); b.classList.toggle('z', d === z);
      b.setAttribute('aria-pressed', on);
    });
    const step = (desk.matches ? ROWS : 4) * getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    const most = range ? Infinity : more ? step * pages : step;   /* на странице афиши порциями по два ряда */
    let n = 0;
    shows.forEach((s, i) => { const ok = range ? s.dataset.date >= a && s.dataset.date <= z : i < most; s.hidden = !ok; n += ok; });
    grid.classList.toggle('flt', !!range);
    none.hidden = n > 0;
    if (more) more.hidden = !!range || shows.length <= most;
    requestAnimationFrame(() => pair());
    if (!n) { none.style.height = cardHeight() + 'px'; $('p', none).textContent = a === z ? 'Похоже, в\u00a0этот день нет стендапа' : 'Похоже, в\u00a0эти дни нет стендапа'; }
  };
  /* выбрали дату, когда лента уже прилипла к верху: возвращаем к началу списка, чтобы не оказаться в соседнем блоке */
  /* Телефон: названия в паре карточек одной высоты. Если у соседа две строки, однострочное название делим после первого слова */
  const pair = () => {
    shows.forEach(s => s.classList.remove('two'));
    if (desk.matches) return;
    const vis = shows.filter(s => !s.hidden), lines = s => { const t = $('.show__t', s); return Math.round(t.offsetHeight / parseFloat(getComputedStyle(t).lineHeight)); };
    const n = vis.map(lines);
    for (let i = 0; i < vis.length; i += 2) if (Math.max(n[i], n[i + 1] || 1) > 1) [i, i + 1].forEach(k => { if (n[k] === 1) vis[k].classList.add('two'); });   /* делим только однострочное, длинное переносится само */
  };
  addEventListener('resize', pair); document.fonts?.ready.then(pair);
  const toList = () => { const y = (none.hidden ? grid : none).getBoundingClientRect().top, d = dates.getBoundingClientRect(); if (y < d.bottom - 4) { quietTill = Date.now() + 400; showBar(false); scrollTo({ top: scrollY + y - d.height, behavior: 'instant' }); } };
  row.addEventListener('click', e => {
    const b = e.target.closest('.day'); if (!b) return;
    const d = b.dataset.d;
    b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse');
    if (range && range[0] === range[1]) range = d === range[0] ? null : [range[0], d].sort();   // повторный клик по дню снимает выбор
    else range = [d, d];
    paint(); toList();
  });
  $('button', none).addEventListener('click', () => {
    const k = days.findIndex(b => b.dataset.d === range[1]) + 1, b = days[k];
    if (!b) { range = null; paint(); return; }        // дальше дат нет, показываем всю афишу
    range = [b.dataset.d, b.dataset.d]; paint(); toList();
    const x = b.offsetLeft; if (x < row.scrollLeft + 100 || x > row.scrollLeft + row.clientWidth * .7) row.scrollTo({ left: x - row.clientWidth * .4, behavior: 'smooth' });
  });
  addEventListener('resize', paint);
  const [prev, next] = $$('.dates__next');
  const ends = () => {
    const x = row.scrollLeft, start = x < 4, end = x + row.clientWidth >= row.scrollWidth - 4;
    row.classList.toggle('mid', !start && !end); row.classList.toggle('end', end && !start);
    prev.disabled = start; next.disabled = end;
  };
  const roll = dir => row.scrollTo({ left: row.scrollLeft + dir * row.clientWidth * .6, behavior: 'smooth' });
  prev.addEventListener('click', () => roll(-1)); next.addEventListener('click', () => roll(1)); addEventListener('resize', ends);
  row.addEventListener('scroll', ends, { passive: true });
  paint(); ends();

  }
  /* ---------- Лента комиков: стрелки листают по кругу ---------- */
  $$('.arrs[data-for]').forEach(box => {
    const r = document.getElementById(box.dataset.for), own = [...r.children], n = own.length;
    own.forEach(el => { const c = el.cloneNode(true); c.classList.add('comic--copy'); c.setAttribute('aria-hidden', 'true'); c.tabIndex = -1; r.append(c); });
    const card = () => own[1].offsetLeft - own[0].offsetLeft;
    let at = 0, timer;
    const jump = d => { r.style.scrollSnapType = 'none'; r.scrollTo({ left: r.scrollLeft + d * card(), behavior: 'instant' }); };
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const dir = +b.dataset.dir;
      if (at + dir > n) { jump(-n); at -= n; } else if (at + dir < 0) { jump(n); at += n; }   // незаметно перескакиваем на такую же копию
      at += dir; r.style.scrollSnapType = 'none'; r.scrollTo({ left: at * card(), behavior: 'smooth' });
      clearTimeout(timer); timer = setTimeout(() => { r.style.scrollSnapType = ''; }, 900);
    });
    r.addEventListener('scrollend', () => { at = Math.round(r.scrollLeft / card()); });
  });

  /* ---------- Ленту мерча и даты можно тянуть мышью ---------- */
  $$('.merch__row, .dates__row').forEach(r => {
    let x0, s0, moved;
    r.classList.add('drag');
    r.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button || r.closest('.pin')) return; x0 = e.clientX; s0 = r.scrollLeft; moved = false; });
    addEventListener('pointermove', e => {
      if (x0 === undefined) return;
      if (!moved && Math.abs(e.clientX - x0) > 5) { moved = true; r.classList.add('on'); }
      if (moved) r.scrollLeft = s0 - (e.clientX - x0);
    });
    addEventListener('pointerup', () => { x0 = undefined; setTimeout(() => r.classList.remove('on')); });
    r.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  });

  /* ---------- Видео ---------- */
  const vids = $$('.vid'), wide = matchMedia('(min-width:769px)');
  const turn = dir => { $('.videos').classList.add('go'); vids.forEach(v => { let p = +v.dataset.pos - dir; if (p < -1) p = 1; if (p > 1) p = -1; v.dataset.pos = p; }); };
  $('[data-video]')?.addEventListener('click', e => { const b = e.target.closest('button'); if (b) turn(+b.dataset.dir); });
  vids.forEach(v => v.addEventListener('click', e => { if (wide.matches && v.dataset.pos !== '0') { e.preventDefault(); turn(+v.dataset.pos); } }));

  /* ---------- Вопросы: запасной вариант для браузеров без details[name] ---------- */
  if (!('name' in HTMLDetailsElement.prototype)) $$('.qa').forEach(q => q.addEventListener('toggle', () => { if (q.open) $$('.qa').forEach(o => { if (o !== q) o.open = false; }); }));

  /* ---------- Формы ---------- */
  $$('[data-phone]').forEach(i => i.addEventListener('input', () => {
    let d = i.value.replace(/\D/g, '');
    if (!d) { i.value = ''; return; }
    if (d[0] === '8') d = '7' + d.slice(1); else if (d[0] !== '7') d = '7' + d;
    d = d.slice(0, 11);
    let o = '+7'; if (d.length > 1) o += ' (' + d.slice(1, 4); if (d.length > 4) o += ') ' + d.slice(4, 7); if (d.length > 7) o += '-' + d.slice(7, 9); if (d.length > 9) o += '-' + d.slice(9);
    i.value = o;
  }));
  $$('.form').forEach(f => {
    const ok = el => el.type === 'checkbox' ? el.checked : el.hasAttribute('data-phone') ? el.value.replace(/\D/g, '').length === 11 : el.value.trim() !== '';
    const mark = el => { const good = ok(el); el.closest('label').classList.toggle('err', !good); el.setAttribute('aria-invalid', !good); return good; };
    f.addEventListener('input', e => { if (e.target.closest('.err')) mark(e.target); });
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const bad = $$('[required]', f).filter(el => !mark(el));
      if (bad.length) { bad[0].focus(); return; }
      const btn = $('[type=submit]', f); btn.disabled = true;
      try {
        if (FORM_URL) { const r = await fetch(FORM_URL, { method: 'POST', body: new FormData(f) }); if (!r.ok) throw 0; }
        f.hidden = true; const d = f.parentElement.querySelector('.done'); d.hidden = false; d.focus({ preventScroll: true });
      } catch { btn.disabled = false; btn.firstChild.textContent = 'не отправилось, ещё раз'; }
    });
  });

  /* ---------- Мобильное меню ---------- */
  const nav = $('#mnav'), opens = $$('.burger[aria-controls]'), close = $('.burger--x');
  let opener = opens[0];
  let shut = 0;
  const toggle = on => {
    clearTimeout(shut); nav.classList.remove('out');
    if (on) nav.hidden = false;
    else nav.hidden = true; opens.forEach(b => b.setAttribute('aria-expanded', on)); document.documentElement.classList.toggle('lock', on);
    $$('body > header, main, .contacts, .bar').forEach(el => { el.inert = on; });
    (on ? close : opener).focus({ preventScroll: true });
  };
  opens.forEach(b => b.addEventListener('click', () => { opener = b; toggle(true); }));
  close.addEventListener('click', () => toggle(false));
  nav.addEventListener('click', e => { if (e.target.closest('a[href]')) toggle(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !nav.hidden) toggle(false); });
  wide.addEventListener('change', e => { if (e.matches && !nav.hidden) toggle(false); });

  /* ---------- Шапка: выезжает, когда листают вверх, на первом экране её нет ---------- */
  const bar = $('.top'), first = $('.first');
  let lastY = scrollY, quietTill = 0;
  const showBar = on => { document.documentElement.classList.toggle('hdr', on); bar.inert = !on; };
  if (!first && bar) {   /* внутренние страницы: шапка видна вверху, прячется при прокрутке вниз и возвращается при прокрутке вверх */
    showBar(true);
    addEventListener('scroll', () => {
      const y = scrollY, d = y - lastY;
      if (y < bar.offsetHeight) showBar(true);
      else if (Math.abs(d) < 6) return;
      else showBar(d < 0);
      lastY = y;
    }, { passive: true });
  }
  if (first) addEventListener('scroll', () => {
    const y = scrollY, d = y - lastY;
    if (first.getBoundingClientRect().bottom > 0 || Date.now() < quietTill) showBar(false);
    else if (Math.abs(d) < 6) return;
    else showBar(d < 0);
    lastY = y;
  }, { passive: true });
  /* переход к блоку: адрес не меняем (страница всегда открывается с первого экрана), шапку прячем, чтобы не закрывала заголовок */
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'), to = a && $(a.getAttribute('href')); if (!to) return;
    e.preventDefault(); quietTill = Date.now() + 1400; showBar(false);
    to.id === 'top' ? scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }) : to.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  });

  /* ---------- Комики без наведения: карточка в центре ленты сама кривляется, потом снова серьёзная. Тап переключает вручную ---------- */
  if ($('.comics')) {
  const hands = matchMedia('(hover:none), (max-width:768px)'), tape = $('.comics'), faces5 = $$('.comic', tape);
  let turn5 = 0, joke = 0, inView = false, first5 = true;
  const calm = () => faces5.forEach(c => c.classList.remove('on'));
  const shown = () => { const r = tape.getBoundingClientRect(); return faces5.filter(c => { const b = c.getBoundingClientRect(); return b.width && b.left >= r.left - 8 && b.right <= r.right + 8; }); };
  const act = () => {
    clearTimeout(joke); if (!inView || !hands.matches || reduce) return;
    const list = shown(); calm();
    const wait = first5 ? 400 + 933 : 400; first5 = false;   /* в первый раз ждём, пока лента доедет, чтобы человек увидел начало */
    joke = setTimeout(() => { const c = list[turn5++ % (list.length || 1)]; if (c) c.classList.add('on'); joke = setTimeout(act, 933); }, wait);
  };
  new IntersectionObserver(e => { inView = e[e.length - 1].isIntersecting; if (inView) act(); else { clearTimeout(joke); if (hands.matches) calm(); } }, { threshold: .6 }).observe(tape);
  tape.addEventListener('scroll', () => { if (hands.matches) { clearTimeout(joke); calm(); joke = setTimeout(act, 160); } }, { passive: true });
  faces5.forEach(el => el.addEventListener('click', e => {
    if (e.target.closest('a') || !hands.matches) return;
    const on = !el.classList.contains('on'); clearTimeout(joke); calm(); el.classList.toggle('on', on); joke = setTimeout(act, 5000);
  }));

  }
  /* ---------- Шутки на мобилке: при листании карточки чуть меняют наклон ---------- */
  $$('.cm__j').forEach(row => {
    let rq = 0;
    const tilt = () => { rq = 0; const r = row.getBoundingClientRect(), mid = r.left + r.width / 2;
      $$('.joke', row).forEach(j => { const b = j.getBoundingClientRect(), k = Math.max(-1, Math.min(1, (b.left + b.width / 2 - mid) / r.width)); j.style.setProperty('--tilt', (k * 7).toFixed(2) + 'deg'); }); };
    row.addEventListener('scroll', () => { rq ||= requestAnimationFrame(tilt); }, { passive: true });
  });
  /* ---------- Появление блоков при прокрутке ---------- */
  if (!reduce) {
    $$('.show').forEach((el, i) => el.style.setProperty('--d', `${.1 + (i % 5) * .1}s`));
    $$('.mc').forEach(c => $$('.mi', c).forEach((m, i) => m.style.setProperty('--k', Math.min(i, 8))));   // строки меню лесенкой
    $$('.mp__col').forEach(col => $$('.mc', col).forEach((c, i) => c.style.setProperty('--d', `${(i % 2) * .08}s`)));
    $$('.cl__g .comic').forEach((c, i) => c.style.setProperty('--d', `${(i % 5) * .06}s`));
    $$('.joke').forEach((j, i) => j.style.setProperty('--d', `${.15 + i * .12}s`));
    $$('.wd__c').forEach((c, i) => { c.style.setProperty('--d', `${i * .1}s`); $$('.wd__av img, .wd__d', c).forEach((a, k) => a.style.setProperty('--k', k)); });
    $$('.ktm__tags li').forEach((t, k) => t.style.setProperty('--k', k));
    const items = $$('.cph__t, .cph__s, .ktm__p, .impro__t, .impro__s, .impro__r, .abh__t, .hist > .h2, .hc, .sec__d, .wd > .h2, .wd__c, .ctp__t, .doc__nav, .doc__h, .doc__s, .cm__ph, .cm__i, .joke, .cs .row, .cs__r, .cl__t, .cl__g .comic, .afisha > .h2, .afisha__sale, .dates, .show, .food, .row, .comics, .about__s, .about__h, .about__t, .merch > .h2, .merch__card, .videos, .ask, .deal, .faq > .h2, .qa, .mp__t, .mp__h, .mc');
    const io = new IntersectionObserver(es => requestAnimationFrame(() => requestAnimationFrame(() => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }))), { rootMargin: '64px 0px 0px' });   /* два кадра: стартовое состояние успевает отрисоваться, и блоки на первом экране тоже анимируются */
    items.forEach(el => { el.classList.add('reveal'); io.observe(el); });
  }

  /* ---------- Фото в блоке «О клубе»: стоят на местах, пока до блока не долистали, потом едут и плывут за курсором ---------- */
  if ($('.about')) {
  const about = $('.about'), photos = $$('.about__p'), at = photos.map(() => [0, 0, 0]);   // сдвиг x, y и наклон
  if (!reduce) {
    const mouse = [28, -22, 26, -32, 20, -28, 24, -26];        // сдвиг за курсором, минус: навстречу
    const speed = [200, -90, 170, -110, 150, -200, 130, -150];   // сдвиг за экран прокрутки, px макета: у каждого фото своя скорость
    let mx = 0, my = 0, raf = 0, seen = false;
    const step = () => {
      raf = 0; let far = false;
      const r = about.getBoundingClientRect(), u = wide.matches ? Math.min(1.4, Math.max(.66, innerWidth / 1920)) : .2;
      /* дошли до блока: он целиком на экране или его верх почти у верха окна */
      const vh = screenH(), from = Math.max(vh * .12, vh - r.height), past = from - r.top, here = past >= 0;
      const go = Math.min(1, Math.max(0, past / vh));
      photos.forEach((p, i) => {
        const a = at[i], k = .07 + (i % 3) * .015, tx = here ? mx * mouse[i] : 0, ty = here ? my * mouse[i] * .8 - go * speed[i] * u : 0;
        a[0] += (tx - a[0]) * k; a[1] += (ty - a[1]) * k; a[2] = a[0] * .09;
        p.style.translate = `${a[0].toFixed(2)}px ${a[1].toFixed(2)}px`; p.style.rotate = `${a[2].toFixed(2)}deg`;
        if (Math.abs(tx - a[0]) + Math.abs(ty - a[1]) > .1) far = true;
      });
      if (far) raf = requestAnimationFrame(step);
    };
    const ask = () => { if (seen) raf ||= requestAnimationFrame(step); };
    new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; if (!seen) raf ||= requestAnimationFrame(step); }).observe(about);
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) addEventListener('pointermove', e => {
      mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; ask();
    }, { passive: true });
  }

  }
  /* ---------- На телефоне в слове «Воронежа» меняются лица ---------- */
  if ($('.first')) {
  const faces = $$('.face'); let face = 0;
  if (!reduce) setInterval(() => {
    if (wide.matches || document.hidden) return;
    faces[face].classList.remove('on'); face = (face + 1) % faces.length; faces[face].classList.add('on');
  }, 2500);

  }
  /* ---------- «Ха-ха» веером по клику. На кнопках и полях молчим ---------- */
  if (!reduce) {
    const words = ['ха-ха', 'хо-хо', 'хе-хе', 'хи-хи'], rnd = (a, b) => a + Math.random() * (b - a);
    const quiet = el => el.closest('button, input, textarea, label, summary, .merch__row') || document.documentElement.classList.contains('preloading');
    let alive = 0, tap = null, lastScroll = 0;
    const burst = (x, y) => {
      if (alive > 16) return;
      const pool = [...words].sort(() => Math.random() - .5);
      [-72, 0, 72].forEach((base, i) => {
        const deg = base + rnd(-5, 5), a = deg * Math.PI / 180, d = rnd(52, 58), el = document.createElement('span');
        el.className = 'laugh-w'; el.textContent = pool[i]; el.style.fontSize = Math.round(rnd(15, 23)) + 'px';
        document.body.append(el); alive++;
        const pos = (r, sc, rot) => `translate(${x + Math.sin(a) * r}px,${y - Math.cos(a) * r}px) translate(-50%,-50%) rotate(${rot}deg) scale(${sc})`;
        el.animate([
          { transform: pos(8, .5, 0), opacity: 0, easing: 'cubic-bezier(.2,.8,.3,1)' },
          { transform: pos(d, 1, deg * .3), opacity: 1, offset: .35 },
          { transform: pos(d + 3, 1, deg * .3), opacity: 1, offset: .65, easing: 'ease-in' },
          { transform: pos(d + 9, .9, deg * .3), opacity: 0 }
        ], { duration: rnd(800, 920), fill: 'forwards' }).onfinish = () => { el.remove(); alive--; };
      });
    };
    addEventListener('scroll', () => { lastScroll = Date.now(); }, { passive: true });
    document.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse') { tap = Date.now() - lastScroll < 150 ? null : { x: e.clientX, y: e.clientY, at: Date.now() }; return; }
      if (!e.button && !quiet(e.target)) burst(e.clientX, e.clientY);
    });
    document.addEventListener('pointerup', e => {
      const p = tap; tap = null;
      if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 10 && Date.now() - p.at < 600 && !quiet(e.target)) burst(e.clientX, e.clientY);
    });
    document.addEventListener('pointercancel', () => { tap = null; });
  }

  /* ---------- Мерч на ПК: карточка слева стоит, прокрутка листает фото справа. На телефоне обычная лента ---------- */
  if ($('.merch')) {
  const merch = $('.merch'), win = $('.merch__ph'), track = $('.merch__t');
  if (!reduce && merch) {
    let x = 0, raf = 0, dist = 0, hold = 0;
    const size = () => {
      merch.classList.toggle('pin', wide.matches); merch.style.height = track.style.transform = ''; x = 0;
      if (wide.matches) {
        dist = Math.max(0, track.offsetWidth - win.clientWidth); hold = innerHeight * .14;   // пауза до и после листания
        merch.style.height = innerHeight + dist * 1.15 + hold * 2 + 'px';
      }
      ask();
    };
    const step = () => {
      raf = 0; if (!wide.matches) return;
      const goX = dist ? Math.min(1, Math.max(0, (-merch.getBoundingClientRect().top - hold) / (dist * 1.15))) * dist : 0;
      x += (goX - x) * .16; if (Math.abs(goX - x) < .3) x = goX;
      track.style.transform = `translate3d(${-x}px,0,0)`;
      if (x !== goX) raf = requestAnimationFrame(step);
    };
    const ask = () => { raf ||= requestAnimationFrame(step); };
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', size); addEventListener('load', size); size();
  }

  }
  /* ---------- Лучи первого экрана и волны на баннерах ---------- */
  if ($('.waves, .laugh, .first__bg')) {
  const PT = window.PATTERNS;
  if (PT) {
    const html = document.documentElement, TAU = Math.PI * 2, RAD = Math.PI / 180;
    const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - (1 - t) ** 3;
    /* туда-обратно между a и b за dur секунд */
    const alt = (t, dur, a, b) => a + (b - a) * (.5 - .5 * Math.cos(Math.PI * t / dur));

    /* Лучи: форма из нового макета, движение из прежней вёрстки. Шесть слоёв, у каждого своё качание, ширина и свечение */
    const CX = 944, CY = 378;
    const rays = PT.rays.map(pts => {
      const pol = []; let sx = 0, sy = 0;
      for (let i = 0; i < pts.length; i += 2) { const a = Math.atan2(pts[i + 1] - CY, pts[i] - CX); sx += Math.cos(a); sy += Math.sin(a); }
      const mid = Math.atan2(sy, sx);
      for (let i = 0; i < pts.length; i += 2) {
        const x = pts[i], y = pts[i + 1]; let da = Math.atan2(y - CY, x - CX) - mid; da -= TAU * Math.round(da / TAU);
        const edge = x < 1 || y < 1 || x > 1887 || y > 903;      // край картинки: тянем луч дальше, чтобы при качании не было обреза
        pol.push(da, edge ? 2600 : Math.hypot(x - CX, y - CY));
      }
      return { mid, pol };
    }).sort((a, b) => a.mid - b.mid);
    const LAYERS = [
      { w0: .72, w1: 1.25, s: 3.5, dur: 3.33, glow: 3, gd: 0 }, { w0: 1.25, w1: .72, s: -3.5, dur: 3.33, glow: 3, gd: 1.5 },
      { w0: .6, w1: 1.3, s: -4, dur: 4.33, glow: 4, gd: .67 }, { w0: 1.3, w1: .6, s: 4, dur: 4.33, glow: 4, gd: 2.67 },
      { w0: .65, w1: 1.25, s: 3, dur: 3.67, glow: 3.33, gd: 1 }, { w0: 1.25, w1: .65, s: -3, dur: 3.67, glow: 3.33, gd: 2.33 }
    ];
    const drawRays = (c, W, H, t) => {
      const h1 = $('.h1').getBoundingClientRect(), box = $('.first').getBoundingClientRect(), pad = parseFloat(getComputedStyle($('.h1')).paddingTop);
      const k = Math.max(W / 1888, H / 1130), ox = W / 2, oy = h1.top - box.top + pad + (h1.height - pad) / 2;
      const grow = reduce ? 1 : ease((t - .08) / 3), shoot = reduce ? 9e3 : 1900 * ease(t / 3.2);
      if (shoot < 1) return;
      rays.forEach((r, n) => {
        const L = LAYERS[n % 6], w = (reduce ? 1 : alt(t, L.dur, L.w0, L.w1)) * grow, sway = reduce ? 0 : alt(t, L.dur * 1.4, -L.s, L.s) * RAD;
        c.fillStyle = `rgba(255,255,255,${(.13 * (reduce ? .8 : alt(t + L.gd, L.glow, .55, 1))).toFixed(4)})`;
        c.beginPath();
        for (let i = 0; i < r.pol.length; i += 2) { const a = r.mid + sway + r.pol[i] * w, d = r.pol[i + 1] * k; c.lineTo(ox + Math.cos(a) * d, oy + Math.sin(a) * d); }
        c.fill();
      });
      /* вспышка: свет расходится из центра с мягким краем */
      if (shoot < 1890) {
        const g = c.createRadialGradient(ox, oy, Math.max(0, shoot - 240) * k, ox, oy, shoot * k);
        g.addColorStop(0, '#000'); g.addColorStop(1, 'transparent');
        c.globalCompositeOperation = 'destination-in'; c.fillStyle = g; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over';
      }
    };

    const U = () => Math.min(1.4, Math.max(.66, innerWidth / 1920));   /* один пиксель макета: узор одного размера на любых баннерах */
    /* Волны: точки узора сдвигаются бегущей волной */
    const fill = (c, shapes, fn) => {
      c.beginPath();
      for (const s of shapes) { for (let i = 0; i < s.length; i += 2) { const q = fn(s[i], s[i + 1]); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } c.closePath(); }
      c.fill('evenodd');
    };
    const drawWaves = (c, W, H, t) => {                           // круги расходятся от центра, как звук
      const u = U(), mob = !wide.matches, s = mob ? H * 1.12 / 400 : 1.64 * u, X = 1567, Y = 200;
      const ox = mob ? W * .95 : W - 1888 * u + (-510 + X * 1.54) * u, oy = mob ? H * .5 : H * .47;
      c.fillStyle = 'rgba(255,255,255,.055)';
      fill(c, PT.waves, (x, y) => {
        const dx = x - X, dy = y - Y, d = Math.hypot(dx, dy) || 1, a = Math.min(1, d / 60), m = 1 + a * (12 * Math.sin(d * .021 - t * 1.7) + 5 * Math.sin(d * .009 - t * 1.1 + dy * .006)) / d;
        return [ox + dx * m * s, oy + dy * m * s];
      });
    };
    const drawLaugh = (c, W, H, t) => {                           // полосы бегут, как флаг на ветру
      const u = U(), mob = !wide.matches, s = mob ? Math.max(H * 1.25 / 488, 1.3) : 1.828 * u;
      const ox = mob ? W * .5 + 700 * s : W + (-1202 + 3451 - 1888) * u, oy = H / 2 + 244 * s;
      c.fillStyle = 'rgba(255,255,255,.06)';
      fill(c, PT.laugh, (x, y) => [ox - (x + 5 * Math.sin(y * .012 + t * .8)) * s, oy - (y + 11 * Math.sin(x * .0085 + t * 1.3) + 5 * Math.sin(x * .019 - t * .9 + y * .01)) * s]);
    };

    const live = (box, draw, isRays) => {
      const cv = document.createElement('canvas'), c = cv.getContext('2d'); if (!c) return false;
      cv.className = 'pt'; box.prepend(cv);
      let W = 0, H = 0, raf = 0, seen = false, t0 = 0, last = 0;
      const size = () => {
        /* рисуем мельче и растягиваем: края получаются мягкими без тяжёлого blur. Меньше число, сильнее размытие */
        const q = isRays ? .5 : .13; W = box.offsetWidth; H = box.offsetHeight; if (!W || !H) return;
        cv.width = Math.round(W * q); cv.height = Math.round(H * q); c.setTransform(q, 0, 0, q, 0, 0); paint(last);
      };
      const paint = t => { last = t; c.clearRect(0, 0, W, H); if (W && H) draw(c, W, H, t); };
      const frame = now => {
        raf = 0; if (!seen) return;
        if (isRays && html.classList.contains('preloading')) t0 = 0; else { t0 ||= now - last * 1000; paint((now - t0) / 1000); }
        raf = requestAnimationFrame(frame);
      };
      new ResizeObserver(size).observe(box);
      new IntersectionObserver(e => {                              // вне экрана ничего не рисуем
        seen = e[e.length - 1].isIntersecting; t0 = 0;
        if (seen && !reduce) raf ||= requestAnimationFrame(frame);
      }).observe(box);
      return true;
    };
    html.classList.add('js');
    if ($('.first__bg') && $('.h1')) live($('.first__bg'), drawRays, true);
    $$('.waves').forEach(b => live(b, drawWaves)); $$('.laugh').forEach(b => live(b, drawLaugh));
  }

  }
  /* ---------- Футер: рисовки вырезаются из жёлтого листа и падают на фото ---------- */
  const foot = $('.foot'), group = $('.group'), wrap = $('.contacts');
  if (window.DOODLES && foot && group) {
    const cv = document.createElement('canvas'), c = cv.getContext('2d');
    /* рисовка, вырез: x, y центра в футере, размер, наклон; куда падает: x, y от низа футера, размер, доворот. Пиксели макета 1888 */
    const WIDE = [
      ['page', 655, 418, 136, -12, 462, 92, 128, 14], ['bomb', 1012, 412, 158, 0, 1046, 92, 150, 10], ['cry', 752, 116, 136, 0, 742, 104, 112, -14],
      ['mic', 446, 92, 132, 0, 292, 108, 124, 24], ['curtain', 1136, 108, 136, 13, 1792, 196, 124, -8], ['ticket', 116, 252, 136, -4, 112, 96, 128, 12],
      ['glasses', 900, 246, 134, 8, 908, 306, 116, -10], ['haha', 1146, 290, 146, 0, 1262, 336, 132, 12], ['beer', 566, 246, 130, -6, 168, 318, 122, 10],
      ['tomato', 286, 258, 124, 0, 1112, 306, 108, -20], ['stool', 946, 78, 118, 8, 1772, 366, 124, -14], ['drum', 812, 384, 128, -6, 590, 384, 118, 12],
      ['mouth', 430, 264, 108, 8, 1530, 340, 112, -12], ['chicken', 612, 84, 122, -10, 1262, 72, 116, 20]
    ];
    /* телефон: x от правого края, y от верха или, с минусом, от низа футера. Пиксели макета 344 */
    const NARROW = [
      ['cry', 62, 52, 62, 10, 70, 22, 34, -14], ['mic', 128, 46, 48, 0, 118, 20, 32, 20], ['haha', 48, -132, 62, 0, 218, 17, 30, 12],
      ['ticket', 42, -74, 52, -8, 24, 24, 34, 10], ['bomb', 88, -34, 52, 6, 162, 20, 32, 10], ['beer', 36, -32, 46, -8, 262, 18, 28, 16]
    ];
    /* невысокий телефон: футер плотнее, рисовок меньше, чтобы не задевали текст */
    const SHORT = [
      ['cry', 62, 48, 62, 10, 70, 22, 34, -14], ['mic', 128, 42, 48, 0, 118, 20, 32, 20], ['haha', 36, -128, 54, 0, 218, 17, 30, 12],
      ['bomb', 36, -27, 46, 6, 162, 20, 32, 10], ['beer', 82, -25, 42, -8, 24, 24, 32, 16]
    ];
    const img = $('.group__i'), SIZE = 1 / 1.2;         // размер рисовок
    let fell = false, fit = 1, gap = 16, peek = 0, W = 0, H = 0, FH = 0, pieces = [], raf = 0, prev = 0, sheet = null, mob = false;
    const EYES = .628;                                  // на какой высоте фото глаза, доля от верха
    const DEG = Math.PI / 180, paths = {}; for (const k in DOODLES) paths[k] = new Path2D(DOODLES[k][0]);

    const place = (k, x, y, size, rot) => { const d = DOODLES[k], z = size / d[3]; c.translate(x, y); c.rotate(rot); c.scale(z, z); c.translate(-d[1], -d[2]); };
    const draw = () => {
      if (!W) return;
      c.clearRect(0, 0, W, H);
      c.fillStyle = '#FCBC17'; c.fill(sheet);
      c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000';
      for (const p of pieces) if (p.s > 0) { c.save(); place(p.k, p.hx, p.hy, p.hs, p.hr); c.fill(paths[p.k], 'evenodd'); c.restore(); }
      c.globalCompositeOperation = 'source-over';
      for (const p of pieces) if (p.s > 0) {
        /* кусочек чуть приподнимается, падает и коротко пружинит */
        const t = Math.max(0, (p.s - .1) / .9), up = Math.sin(Math.min(1, t / .3) * Math.PI) * .12, f = Math.max(0, (t - .12) / .88);
        const y = f < .72 ? (f / .72) ** 2 : 1 - Math.sin((f - .72) / .28 * Math.PI) * .045, x = f * f * (3 - 2 * f);
        c.save();
        place(p.k, p.hx + (p.fx - p.hx) * x, p.hy + (p.fy - p.hy) * y, (p.hs + (p.fs - p.hs) * x) * (1 + up), p.hr + (p.fr - p.hr) * x + Math.sin(f * Math.PI) * p.spin);
        c.fillStyle = '#FCBC17'; c.fill(paths[p.k], 'evenodd');
        c.restore();
      }
    };
    const build = () => {
      /* фото под футером не выше свободного места в окне: футер и фото всегда видны вместе */
      const nav = wide.matches ? 0 : navBar.offsetHeight, side = foot.offsetLeft, full = group.offsetWidth * 861 / 1920, over = foot.offsetTop + foot.offsetHeight - group.offsetTop;
      let vis = Math.max(60, Math.min(full - over, screenH() - nav - foot.offsetHeight - side));
      fit = vis / (full - over);
      if (!wide.matches) vis = Math.min(vis, group.offsetWidth * 842 / 1920 * fit * .5 + 24);   // над головами на телефоне только полоска под рисовки
      group.style.height = over + vis + 'px'; group.style.aspectRatio = 'auto';
      img.style.width = fit * 100 + '%'; group.classList.toggle('fit', fit < .995);
      const a = foot.getBoundingClientRect(), g = group.getBoundingClientRect(), o = wrap.getBoundingClientRect(), q = Math.min(devicePixelRatio || 1, 2);
      mob = !wide.matches; gap = a.left - o.left;
      wrap.style.setProperty('--stop', innerHeight - gap - (a.bottom - o.top) + 'px');
      if (mob) wrap.style.transform = img.style.transform = '';
      peek = Math.max(0, g.height - full * fit * (1 - EYES) - over - gap * .5);
      W = o.width; FH = a.height; H = g.bottom - a.top;
      cv.style.top = a.top - o.top + 'px'; cv.style.width = W + 'px'; cv.style.height = H + 'px';
      cv.width = Math.round(W * q); cv.height = Math.round(H * q); c.setTransform(q, 0, 0, q, 0, 0);
      const L = a.left - o.left, w = a.width, u = mob ? Math.min(1.2, w / 344) : w / 1888;
      /* лист с такими же сглаженными углами, как у карточек */
      const R = parseFloat(getComputedStyle(foot).borderTopLeftRadius), n = CSS.supports('corner-shape', 'squircle') ? 2 / 2 ** 1.7 : 1;
      sheet = new Path2D();
      [[L + w - R, R, 1, -1], [L + w - R, FH - R, 1, 1], [L + R, FH - R, -1, 1], [L + R, R, -1, -1]].forEach(([x, y, sx, sy], k) => {
        for (let i = 0; i <= 12; i++) { const t = (k % 2 ? i : 12 - i) / 12 * Math.PI / 2; sheet.lineTo(x + sx * R * Math.abs(Math.cos(t)) ** n, y + sy * R * Math.abs(Math.sin(t)) ** n); }
      });
      sheet.closePath();
      const was = pieces;
      /* на планшете колонки футера ближе к центру: сжимаем вырезы влево, микрофону места нет */
      const tab = !mob && innerWidth <= 1270, kx = tab ? .86 : 1;
      pieces = (mob ? (matchMedia('(max-height:800px)').matches ? SHORT : NARROW) : tab ? WIDE.filter(p => p[0] !== 'mic') : WIDE).map((p, i) => ({
        k: p[0], wait: i * .08, at: .06 + i * (mob ? .13 : .052), s: was[i] && was[i].k === p[0] ? was[i].s : 0, spin: (i % 2 ? 1 : -1) * .5,
        hx: mob ? L + w - p[1] * u : L + p[1] * kx * u, hy: mob ? (p[2] < 0 ? FH + p[2] * u : p[2] * u)  : (tab && p[2] > 240 && p[2] < 265 && p[1] < 600 ? 206 : p[2]) * FH / 435, hs: p[3] * u * SIZE, hr: p[4] * DEG,
        fx: W / 2 + ((mob ? p[5] / 360 * W : L + p[5] * u) - W / 2) * (mob ? 1 : fit), fy: FH + (mob ? p[6] * u : p[6] / 455 * (H - FH)), fs: p[7] * u * SIZE * Math.max(.55, fit), fr: (p[4] + p[8]) * DEG
      }));
      draw();
    };
    /* под футером такой же отступ, как по бокам: в этой щели торчат глаза. 0: щель, 1: фото открыто целиком */
    const page = () => { const end = document.documentElement.scrollHeight - innerHeight, way = group.offsetTop + group.offsetHeight - foot.offsetTop - foot.offsetHeight - gap; return { end, way, hold: parseFloat(getComputedStyle(wrap.parentElement, '::after').height) || 0 }; };
    const opened = () => { const { end, way } = page(); return Math.min(1, Math.max(0, 1 - (end - scrollY) / way)); };

    /* Пасхалка с усилием. Разгон гасится об футер: страница будто закончилась. Листаешь дальше, лист поддаётся туго, приподнимается и дрожит.
       Остановился на полпути, он падает обратно. Дожал, открывается сам */
    let anim = 0, opening = false, idle = 0, touching = false, armed = false, wasY = scrollY, metAt = 0, wheelAt = 0;
    const TIGHT = .42, MOST = 48;                        // доля прокрутки, которая проходит, и потолок за один щелчок колеса
    const stopAnim = () => { cancelAnimationFrame(anim); anim = 0; opening = false; };
    const jump = y => scrollTo({ top: y, behavior: 'instant' });
    const glide = (to, ms, ease, open) => {
      stopAnim(); opening = !!open; const from = scrollY, t0 = performance.now();
      const tick = now => { const k = Math.min(1, (now - t0) / ms); quietTill = Date.now() + 400; jump(from + (to - from) * ease(k)); anim = k < 1 ? requestAnimationFrame(tick) : 0; if (!anim) opening = false; };
      anim = requestAnimationFrame(tick);
    };
    const span = () => { const { end, way, hold } = page(); return { from: Math.round(end - way - hold), till: end - way, end, hold }; };
    const pull = () => {
      if (mob) return;                                   // на телефоне обычная прокрутка: палец и инерцию не трогаем
      const { from, end, hold } = span(), down = scrollY > wasY; let y = scrollY;
      if (reduce) return;
      if (y < from - 2) { armed = false; metAt = 0; }
      else if (!metAt) metAt = performance.now();
      if (!armed && down && !touching && performance.now() - metAt > 700) armed = true;   // колесо над полосой прокрутки и всё, что не присылает событий
      if (!armed && down && !touching && y > from) { quietTill = Date.now() + 400; jump(from); y = from; }
      wasY = y;
      const p = (y - from) / hold;
      if (p <= 0) { wrap.style.transform = ''; return; }
      const o = opened(), q = Math.min(1, p), lift = (mob ? 44 : 64) * (1 - Math.exp(-2.4 * q)) * (1 - o), tremble = o > 0 ? 0 : Math.sin(y * .09) * 2.2 * q * q;
      wrap.style.transform = `translate(${tremble.toFixed(2)}px,${(-lift).toFixed(2)}px)`;
      clearTimeout(idle);
      if (anim || touching) return;
      if (p >= 1 && o < .95 && down) glide(end, 1000, k => 1 - (1 - k) ** 3, true);
      else if (p < 1) idle = setTimeout(letGo, 380);
    };
    const letGo = () => {
      if (mob) return;
      const { from, till } = span();
      if (!anim && !touching && scrollY > from + 2 && scrollY < till) glide(from, 520, k => k < .7 ? (k / .7) ** 2 : 1 - Math.sin((k - .7) / .3 * Math.PI) * .03);
    };
    addEventListener('scroll', pull, { passive: true });
    /* слушаем всё окно: неважно, где стоит курсор */
    addEventListener('wheel', e => {
      if (reduce || mob || e.ctrlKey) return;
      const now = performance.now(), pause = now - wheelAt; wheelAt = now;
      if (e.deltaY < 0) { stopAnim(); return; }
      const { from, till } = span(), y = scrollY;
      if (opening) { e.preventDefault(); return; }
      if (y < from - 2 || y >= till) return;
      e.preventDefault(); stopAnim();
      if (!armed) { if (pause > 140 || now - metAt > 700) armed = true; else return; }   // разгон, с которым прилетели, не считается
      jump(y + Math.min(MOST, e.deltaY * (e.deltaMode ? 40 : 1) * TIGHT));
    }, { passive: false, capture: true });
    addEventListener('touchstart', () => { if (mob) return; touching = true; stopAnim(); clearTimeout(idle); if (scrollY >= span().from - 4) armed = true; }, { passive: true });
    ['touchend', 'touchcancel'].forEach(n => addEventListener(n, () => { if (mob) return; touching = false; clearTimeout(idle); idle = setTimeout(letGo, 420); }, { passive: true }));
    ['keydown', 'pointerdown'].forEach(n => addEventListener(n, e => { if (e.pointerType === 'touch') return; stopAnim(); armed = true; }));
    const step = now => {
      raf = 0; const dt = Math.min(.05, Math.max(.008, (now - prev) / 1000)), o = opened(); prev = now;
      let busy = false;
      /* телефон: фото показалось, рисовки падают один раз. Заново, только когда футер ушёл с экрана */
      if (mob) { if (o > .4) fell = true; else if (fell && foot.getBoundingClientRect().top > innerHeight) { fell = false; pieces.forEach((p, i) => { p.s = 0; p.wait = i * .08; }); draw(); } }
      if (!reduce && !mob) img.style.transform = `translateY(${(-(1 - o) * peek).toFixed(1)}px)`;     // фото выезжает из-под листа
      for (const p of pieces) {
        const on = mob ? fell : o > p.at, old = p.s;
        if (mob && on && p.wait > 0) { p.wait -= dt; busy = true; continue; }
        p.s = reduce ? +on : Math.min(1, Math.max(0, p.s + (on ? dt / 1.05 : -dt / .5)));
        if (p.s !== old) busy = true;
      }
      if (busy) { draw(); raf = requestAnimationFrame(step); }
    };
    const ask = () => { if (!raf && (fell && mob || group.getBoundingClientRect().top < innerHeight)) { prev = performance.now(); raf = requestAnimationFrame(step); } };
    cv.className = 'cut'; cv.setAttribute('aria-hidden', 'true'); wrap.append(cv); wrap.classList.add('cut-on');
    new ResizeObserver(() => { build(); ask(); }).observe(wrap); addEventListener('resize', () => { build(); ask(); });
    addEventListener('scroll', ask, { passive: true }); build(); ask();
  }

  /* ---------- Лица в заголовке стоят на целых пикселях, иначе в конце появления дёргаются ---------- */
  if ($('.faces')) {
  const facesBox = $('.faces');
  const snap = () => {
    facesBox.style.left = facesBox.style.top = facesBox.style.width = facesBox.style.height = '';
    if (!wide.matches) return;   /* телефон: размер и положение овала заданы в em, по высоте прописных букв */
    const b = facesBox.getBoundingClientRect(), y = b.top + scrollY;
    facesBox.style.left = Math.round(b.left) - b.left + 'px';
    facesBox.style.top = parseFloat(getComputedStyle(facesBox).top) + Math.round(y) - y + 'px';
  };
  snap(); document.fonts?.ready.then(snap); addEventListener('resize', snap);

  }
  /* ---------- Комики на странице «Комики»: на телефоне смешное фото открывается касанием ---------- */
  const cgrid = $('.cl__g');
  if (cgrid && matchMedia('(hover:none)').matches) cgrid.addEventListener('click', e => {
    const c = e.target.closest('.comic'); if (!c || e.target.closest('a')) return;
    const was = c.classList.contains('on'); $$('.comic.on', cgrid).forEach(x => x.classList.remove('on')); c.classList.toggle('on', !was);
  });

  /* ---------- Страница комика: лента ближайших концертов листается стрелками ---------- */
  const csr = $('.cs__r');
  if (csr) $$('[data-cs]').forEach(b => b.addEventListener('click', () => { const c = $('.show', csr); csr.scrollBy({ left: +b.dataset.cs * (c ? c.offsetWidth + 16 : 300), behavior: reduce ? 'auto' : 'smooth' }); }));

  /* ---------- Документы: в содержании подсвечиваем раздел, который сейчас читают; на телефоне содержание свёрнуто ---------- */
  const toc = $('.doc__toc');
  if (toc) {
    if (matchMedia('(max-width:768px)').matches) toc.open = false;
    const links = $$('a', toc), secs = links.map(a => $(a.getAttribute('href')));
    const mark = () => { let k = 0; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .35) k = i; }); links.forEach((a, i) => a.classList.toggle('on', i === k)); };
    addEventListener('scroll', mark, { passive: true }); mark();
    toc.addEventListener('click', e => { if (e.target.closest('a') && matchMedia('(max-width:768px)').matches) toc.open = false; });
  }

  /* ---------- Переход на главную с внутренних страниц — без прелоадера ---------- */
  if (!$('.first')) document.addEventListener('click', e => { if (e.target.closest('a[href="index.html"]')) try { sessionStorage.setItem('nopre', '1'); } catch {} });

  /* ---------- Окно мероприятия: описание → схема зала → «прервать бронирование?» ---------- */
  const ev = $('.ev');
  if (ev) {
    const box = $('.ev__box', ev), esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const chip = ([n, f]) => `<li><img src="assets/av-${f}.webp" width="48" height="48" alt="" loading="lazy">${esc(n).replace(' ', ' ')}</li>`;
    const view = v => { box.dataset.view = v; box.classList.remove('asking'); box.scrollTop = 0; $('.ev__c', box).scrollTop = 0; };
    const open = d => {
      $('.ev__p img', ev).src = d.img; $('.ev__p img', ev).alt = 'Афиша: ' + d.n;
      $$('.ev__t', box)[0].textContent = d.n;
      $('.ev__dt', ev).innerHTML = `<span class="dt"><span>${d.d} <i>${d.w}</i></span><b></b><span>${d.t}</span></span>`;
      $('.ev__a', ev).textContent = d.a;
      $('.ev__host', ev).innerHTML = chip(d.h);
      $('.ev__us', ev).innerHTML = d.u.map(chip).join('');
      $('.ev__g--u', ev).hidden = !d.u.length;
      const book = d.p === 'бронь'; ev.toggleAttribute('data-book', book);
      if (!book) $('.ev__buy span', ev).textContent = `купить от ${d.p} ₽`;
      cur = d; resetForm(); view('info'); ev.showModal(); document.documentElement.classList.add('lock');
    };
    const shut = () => ev.close();
    /* бронь: счётчик билетов, проверка полей, экран успеха */
    const form = $('.ev__form', ev), qv = $('.cnt__v', form), [minus, plus] = $$('.cnt__b', form), MAX = 10;
    let qty = 1, cur = null;
    const word = n => n % 10 === 1 && n % 100 !== 11 ? 'билет' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'билета' : 'билетов';
    const setQty = n => { qty = Math.min(MAX, Math.max(1, n)); qv.textContent = qty; minus.disabled = qty === 1; plus.disabled = qty === MAX; $('.ev__send span', form).textContent = `забронировать ${qty}\u00a0${word(qty)}`; };
    [minus, plus].forEach(b => b.addEventListener('click', () => setQty(qty + +b.dataset.d)));
    const good = el => el.type === 'checkbox' ? el.checked : el.type === 'email' ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim()) : el.hasAttribute('data-phone') ? el.value.replace(/\D/g, '').length === 11 : el.value.trim().length > 1;
    const mark = el => { const ok = good(el); el.closest('label').classList.toggle('err', !ok); el.setAttribute('aria-invalid', !ok); return ok; };
    form.addEventListener('input', e => { if (e.target.closest('.err')) mark(e.target); });
    form.addEventListener('change', e => { if (e.target.type === 'checkbox') mark(e.target); });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const bad = $$('[required]', form).filter(el => !mark(el));
      if (bad.length) { bad[0].focus(); return; }
      const btn = $('.ev__send', form); btn.disabled = true;
      try {
        const data = new FormData(form); data.set('qty', qty); data.set('show', `${cur.n}, ${cur.d} ${cur.t}`);
        if (FORM_URL) { const r = await fetch(FORM_URL, { method: 'POST', body: data }); if (!r.ok) throw 0; }
        $('.ev__okt', ev).textContent = `Ждём вас ${cur.d}.${String(new Date().getFullYear()).slice(2)} на\u00a0мероприятие «${cur.n}» в\u00a0${cur.t} по\u00a0адресу проспект Революции,\u00a039!`;
        view('ok'); $('.ev__ok', ev).focus();
      } catch { $('.ev__send span', form).textContent = 'не отправилось, ещё раз'; }
      btn.disabled = false;
    });
    const resetForm = () => { form.reset(); $$('.err', form).forEach(l => l.classList.remove('err')); setQty(1); };
    $('.ev__book', ev).addEventListener('click', () => view('book'));
    $('.ev__x2', ev).addEventListener('click', shut);
    $('.ev__home', ev).addEventListener('click', e => { if (!$('.first')) return; e.preventDefault(); shut(); scrollTo({ top: 0, behavior: 'smooth' }); });   // на главной просто закрываем окно
    const leave = () => { if (['buy', 'book'].includes(box.dataset.view) && !box.classList.contains('asking')) box.classList.add('asking'); else shut(); };   // со схемы зала уходим только через вопрос
    document.addEventListener('click', e => {
      const a = e.target.closest('[data-ev]'); if (!a) return;
      e.preventDefault(); open(JSON.parse(a.dataset.ev));
    });
    document.addEventListener('keydown', e => { const a = e.target.closest?.('[data-ev]'); if (a && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(JSON.parse(a.dataset.ev)); } });
    $('.ev__buy', ev).addEventListener('click', () => view('buy'));
    $('.ev__back', ev).addEventListener('click', () => view('info'));
    $$('.ev__x, .ev__close', ev).forEach(b => b.addEventListener('click', leave));
    $('.ev__go', ev).addEventListener('click', () => box.classList.remove('asking'));
    $('.ev__out', ev).addEventListener('click', shut);
    ev.addEventListener('cancel', e => { e.preventDefault(); leave(); });   // Esc
    ev.addEventListener('click', e => { if (e.target === ev) leave(); });   // клик мимо окна
    ev.addEventListener('close', () => { document.documentElement.classList.remove('lock'); box.classList.remove('asking'); });
  }

  /* ---------- Видео «Как до нас дойти»: миниатюра крутится без звука, по клику открывается целиком ---------- */
  const way = $('.way'), wayd = $('.wayd');
  if (way && wayd) {
    const mini = $('video', way), full = $('video', wayd);
    if (!reduce) new IntersectionObserver(e => { if (e[0].isIntersecting) { mini.currentTime = 0; mini.play().catch(() => {}); } else mini.pause();   /* каждый раз с начала */ }).observe(way);
    way.addEventListener('click', () => { wayd.showModal(); full.currentTime = 0; full.muted = true; full.play().catch(() => {}); });
    $('.wayd__x', wayd).addEventListener('click', () => wayd.close());
    wayd.addEventListener('click', e => { if (e.target === wayd) wayd.close(); });   // клик мимо видео закрывает
    wayd.addEventListener('close', () => full.pause());
  }
})();
