/* Новое поколение — логика сайта. Данные в js/data.js. */
(function () {
  'use strict';
  var NG = window.NG;
  document.documentElement.classList.add('js');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var el = function (tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  var today = new Date().toISOString().slice(0, 10);

  /* Название приземляется по буквам */
  var title = $('.hero-title');
  var i = 0;
  title.querySelectorAll('[data-jump]').forEach(function (w) {
    var word = w.textContent; w.textContent = '';
    word.split('').forEach(function (c) {
      var s = el('span', 'ch', c); s.style.setProperty('--i', i++); s.setAttribute('aria-hidden', 'true'); w.appendChild(s);
    });
  });
  requestAnimationFrame(function () { title.classList.add('go'); });

  /* Подбор команды */
  var state = { age: null, place: null };
  var agesBox = $('#ages'), chipsBox = $('#placeChips'), list = $('#teamList'), count = $('#finderCount');

  function ageBtn(label, val) {
    var b = el('button', 'age' + (val == null ? ' any' : ''), label);
    b.type = 'button';
    b.setAttribute('aria-pressed', String(state.age === val));
    if (val != null) b.setAttribute('aria-label', val + ' лет');
    b.addEventListener('click', function () { state.age = val; syncControls(); renderTeams(); });
    b.dataset.val = val == null ? '' : val;
    return b;
  }
  agesBox.appendChild(ageBtn('Любой', null));
  for (var a = 3; a <= 18; a++) agesBox.appendChild(ageBtn(String(a), a));

  function chip(label, id, place) {
    var b = el('button', 'chip'); b.type = 'button';
    if (place) { b.style.setProperty('--c', place.color); b.style.setProperty('--k', place.ink); b.appendChild(el('i')); }
    b.appendChild(document.createTextNode(label));
    b.dataset.val = id || '';
    b.addEventListener('click', function () { state.place = id; syncControls(); renderTeams(); });
    return b;
  }
  chipsBox.appendChild(chip('Все площадки', null));
  NG.places.forEach(function (p) { chipsBox.appendChild(chip(p.short, p.id, p)); });

  function syncControls() {
    agesBox.querySelectorAll('.age').forEach(function (b) {
      b.setAttribute('aria-pressed', String(String(state.age == null ? '' : state.age) === b.dataset.val));
    });
    chipsBox.querySelectorAll('.chip').forEach(function (b) {
      b.setAttribute('aria-pressed', String((state.place || '') === b.dataset.val));
    });
  }

  function teamCard(t) {
    var p = NG.place(t.place);
    var li = el('li', 'team'); li.style.setProperty('--c', p.color);
    li.appendChild(el('span', 'team-bar'));
    var main = el('div', 'team-main');
    var top = el('div', 'team-top');
    top.appendChild(el('h3', 'team-name', t.name));
    top.appendChild(el('span', 'team-age', NG.ageText(t)));
    main.appendChild(top);
    var meta = el('div', 'team-meta');
    var where = el('span'); where.appendChild(el('b', null, p.short)); meta.appendChild(where);
    var when = el('span', null, NG.slotText(t));
    if (t.slots.length && t.src === '2025') { when.appendChild(document.createTextNode(' · ')); when.appendChild(el('span', 'old', 'прошлый сезон')); }
    meta.appendChild(when);
    main.appendChild(meta);
    var st = el('div', 'team-styles');
    t.styles.forEach(function (s) { st.appendChild(el('span', null, s)); });
    main.appendChild(st);
    if (t.extra) main.appendChild(el('p', 'team-extra', t.extra));
    li.appendChild(main);
    var b = el('button', 'btn btn-yellow', 'Записаться'); b.type = 'button';
    b.setAttribute('aria-label', 'Записаться в команду ' + t.name);
    b.addEventListener('click', function () { openBook({ team: t.id, age: state.age }); });
    li.appendChild(b);
    return li;
  }

  function plural(n, one, few, many) {
    var m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
    return many;
  }

  function renderTeams() {
    var order = NG.places.map(function (p) { return p.id; });
    var res = NG.teams.filter(function (t) {
      if (state.place && t.place !== state.place) return false;
      if (state.age != null && !NG.fitsAge(t, state.age)) return false;
      return true;
    }).sort(function (x, y) { return order.indexOf(x.place) - order.indexOf(y.place); });
    list.textContent = '';
    if (!res.length) {
      var e = el('li', 'team-empty');
      e.appendChild(el('p', null, 'Здесь под этот возраст команды нет.'));
      e.appendChild(el('p', null, 'Попробуйте другую площадку или напишите администратору: в студии бывают новые наборы, которых нет в постах.'));
      var b = el('button', 'btn btn-yellow', 'Спросить администратора'); b.type = 'button'; b.style.marginTop = '14px';
      b.addEventListener('click', function () { openBook({ age: state.age }); });
      e.appendChild(b);
      list.appendChild(e);
      count.textContent = 'Подходящих команд не нашлось';
      return;
    }
    res.forEach(function (t) { list.appendChild(teamCard(t)); });
    count.textContent = res.length + ' ' + plural(res.length, 'команда', 'команды', 'команд') +
      (state.age != null ? ' для ' + state.age + ' лет' : '') +
      (state.place ? ', ' + NG.place(state.place).name : '');
  }
  renderTeams();

  /* Стена направлений */
  var wall = $('#stylesWall');
  NG.styles.forEach(function (s, k) {
    if (k) wall.appendChild(el('span', 'sep', ' / '));
    wall.appendChild(el('span', null, s));
  });
  // чередуем цвета только у названий, а не у разделителей
  wall.querySelectorAll('span:not(.sep)').forEach(function (s, k) {
    s.style.color = ['#fff', 'var(--yellow)', '#000', '#fff'][k % 4];
  });

  /* Цены */
  var pl = $('#priceList');
  var free = el('li', 'free');
  var fn = el('span', 'price-name', 'Пробное занятие'); fn.appendChild(el('small', null, 'в любой команде'));
  free.appendChild(fn); free.appendChild(el('span', 'price-val', 'бесплатно')); pl.appendChild(free);
  NG.prices.forEach(function (p) {
    var li = el('li');
    var n = el('span', 'price-name', p.name); n.appendChild(el('small', null, p.note));
    li.appendChild(n); li.appendChild(el('span', 'price-val', p.price)); pl.appendChild(li);
  });
  if (today <= NG.promo.until) { $('#promo').hidden = false; $('#promoUntil').textContent = 'До 31 декабря'; }

  /* Афиша: цена по дате оплаты */
  var ev = NG.event;
  if (today <= ev.date) {
    $('#event').hidden = false;
    $('#eventDate').textContent = ev.dateText;
    $('#eventPlace').textContent = ev.place;
    var tier = NG.tierIndex();
    var shown = tier < 0 ? ev.tiers.length - 1 : tier;
    var evList = $('#eventList');
    ev.classes.concat([{ time: 'Пакет', title: ev.pack.title, who: 'Выгоднее, чем по отдельности', prices: ev.pack.prices, pack: true }]).forEach(function (c) {
      var li = el('li', c.pack ? 'pack' : '');
      li.appendChild(el('span', 'event-time', c.time));
      var mid = el('div');
      mid.appendChild(el('p', 'event-title', c.title));
      mid.appendChild(el('p', 'event-who', c.about ? c.who + '. ' + c.about : c.who));
      li.appendChild(mid);
      var pr = el('p', 'event-price', NG.rub(c.prices[shown]));
      if (shown < c.prices.length - 1) pr.appendChild(el('small', null, 'потом ' + NG.rub(c.prices[shown + 1])));
      li.appendChild(pr);
      evList.appendChild(li);
    });
    $('#eventTier').textContent = tier < 0
      ? 'Цены последнего этапа. Наличие мест уточняйте у администратора.'
      : 'Цена ' + ev.tiers[tier].label + '. Количество мест ограничено.';
  } else {
    document.querySelectorAll('[data-event-link]').forEach(function (a) { a.hidden = true; });
  }

  /* Площадки */
  var placeList = $('#placeList');
  NG.places.forEach(function (p) {
    var ts = NG.teams.filter(function (t) { return t.place === p.id; });
    var li = el('li', 'place'); li.style.setProperty('--c', p.color);
    li.appendChild(el('h3', null, p.name));
    li.appendChild(el('p', null, p.addr));
    li.appendChild(el('p', 'place-teams', ts.length + ' ' + plural(ts.length, 'команда', 'команды', 'команд') + ': ' + ts.map(function (t) { return t.name; }).join(', ')));
    var b = el('button', null, 'Показать команды'); b.type = 'button';
    b.addEventListener('click', function () {
      state.place = p.id; state.age = null; syncControls(); renderTeams();
      $('#teams').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
    li.appendChild(b);
    placeList.appendChild(li);
  });

  /* Запись: в демо сообщение открывается в мессенджере, отправляет его сам человек */
  var dlg = $('#book'), form = $('#bookForm'), sel = $('#bookTeam'), txt = $('#bookText');
  var mode = 'trial';

  function fillTeams() {
    sel.textContent = '';
    if (mode === 'event') {
      [['pack', ev.pack.title]].concat(ev.classes.map(function (c) { return [c.title, 'Мастер-класс «' + c.title + '»']; }))
        .forEach(function (o) { var op = el('option', null, o[1]); op.value = o[0]; sel.appendChild(op); });
      return;
    }
    var none = el('option', null, 'Пока не знаю, подскажите'); none.value = ''; sel.appendChild(none);
    NG.places.forEach(function (p) {
      var g = document.createElement('optgroup'); g.label = p.name;
      NG.teams.filter(function (t) { return t.place === p.id; }).forEach(function (t) {
        var op = el('option', null, t.name + (t.ages.length ? ', ' + NG.ageText(t) : '')); op.value = t.id; g.appendChild(op);
      });
      sel.appendChild(g);
    });
  }

  function message() {
    var name = form.name.value.trim(), age = form.age.value.trim();
    if (mode === 'event') {
      var what = sel.value === 'pack' ? 'все три мастер-класса' : 'мастер-класс «' + sel.value + '»';
      return 'Здравствуйте! Хочу записаться на интенсив ' + ev.dateText + ' в ТЦ «Олимп»: ' + what + '.' +
        (age ? '\nВозраст танцора: ' + age : '') + (name ? '\nМеня зовут ' + name + '.' : '');
    }
    var t = sel.value ? NG.teams.find(function (x) { return x.id === sel.value; }) : null;
    return NG.bookingText({
      team: t ? t.name : '', place: t ? NG.place(t.place).name : '',
      age: age ? age + ' лет' : '', name: name
    });
  }
  function update() {
    var m = message();
    txt.textContent = m;
    $('#bookWa').href = 'https://wa.me/' + NG.wa + '?text=' + encodeURIComponent(m);
  }

  function openBook(opt) {
    opt = opt || {};
    mode = opt.event ? 'event' : 'trial';
    $('#book-h').textContent = mode === 'event' ? 'Запись на интенсив' : 'Запись на пробное';
    $('#bookSub').textContent = mode === 'event'
      ? ev.dateText + ', ' + ev.place + '. Администратор пришлёт реквизиты для оплаты.'
      : 'Бесплатно. Администратор ответит и подтвердит время.';
    fillTeams();
    if (opt.team) sel.value = opt.team;
    if (opt.age != null) form.age.value = opt.age;
    update();
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    setTimeout(function () { form.name.focus(); }, 30);
  }

  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  $('#bookClose').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  $('#bookVk').addEventListener('click', function () {
    var b = this, m = message();
    var done = function () { b.textContent = 'Текст скопирован, вставьте его в сообщение'; window.open(NG.vkWrite, '_blank', 'noopener'); };
    if (navigator.clipboard) navigator.clipboard.writeText(m).then(done, done); else done();
  });

  document.querySelectorAll('[data-book]').forEach(function (b) {
    b.addEventListener('click', function () { openBook({ event: b.dataset.book === 'event', age: state.age }); });
  });

  /* Кнопка записи снизу появляется, когда первый экран ушёл */
  var sticky = $('#stickyCta');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { sticky.hidden = en[0].isIntersecting; }, { threshold: .15 }).observe($('.hero'));
  }
})();
