/* Новое поколение — приложение для родителей и танцоров.
   Работает как обычная веб-страница; в Telegram или MAX открывается так же.
   Выбор команды и дата оплаты абонемента хранятся только на этом телефоне (localStorage). */
(function () {
  'use strict';
  var NG = window.NG;
  var view = document.getElementById('view');
  var KEY = 'ng-app-v1';
  var store = load();
  var ageFilter = null;

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* приватный режим */ } }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function team() { return NG.teams.find(function (t) { return t.id === store.team; }); }
  function toast(t) { var n = document.getElementById('toast'); n.textContent = t; n.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { n.classList.remove('on'); }, 2600); }
  function waLink(text) { return 'https://wa.me/' + NG.wa + '?text=' + encodeURIComponent(text); }
  function btn(text, cls, onClick) { var b = el('button', 'btn' + (cls ? ' ' + cls : ''), text); b.type = 'button'; b.addEventListener('click', onClick); return b; }
  function linkBtn(text, href, cls) { var a = el('a', 'btn' + (cls ? ' ' + cls : ''), text); a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; }
  var MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  function dateRu(d) { return d.getDate() + ' ' + MONTHS[d.getMonth()]; }
  function isoLocal(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  /* Ближайшее занятие по слотам команды */
  function nextClass(t, now) {
    now = now || new Date();
    var best = null;
    t.slots.forEach(function (s) {
      if (!s.t) return;
      var hm = s.t.split(':');
      s.d.forEach(function (wd) {
        for (var add = 0; add < 8; add++) {
          var d = new Date(now); d.setDate(now.getDate() + add); d.setHours(+hm[0], +hm[1], 0, 0);
          var jsd = d.getDay() === 0 ? 7 : d.getDay();
          if (jsd === wd && d > now) { if (!best || d < best) best = d; break; }
        }
      });
    });
    return best;
  }
  function whenText(d) {
    var now = new Date(), t0 = new Date(now); t0.setHours(0, 0, 0, 0);
    var diff = Math.round((new Date(d).setHours(0, 0, 0, 0) - t0) / 864e5);
    var hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    if (diff === 0) return 'Сегодня в ' + hm;
    if (diff === 1) return 'Завтра в ' + hm;
    return NG.dayFull[d.getDay() === 0 ? 7 : d.getDay()] + ', ' + hm;
  }

  /* Цена абонемента по типу команды — из услуг студии во ВКонтакте */
  function passPrice(t) {
    if (t.id === 'olhoreo') return '3 100 ₽';
    if (t.styles.indexOf('брейк-данс') > -1) return '3 600 ₽';
    if (t.ages.length && t.ages.every(function (a) { return a[1] <= 6; })) return '3 200–3 300 ₽';
    return '3 500 ₽';
  }

  /* ——— Экран «Команда» ——— */
  function renderPicker() {
    view.appendChild(el('h1', 'h', 'Выберите команду'));
    view.appendChild(el('p', 'sub', 'Покажем ближайшее занятие, расписание на неделю и напомним об оплате абонемента.'));
    view.appendChild(el('p', 'lbl', 'Возраст танцора'));
    var ages = el('div', 'ages');
    for (var a = 3; a <= 18; a++) (function (a) {
      var b = el('button', 'age', String(a)); b.type = 'button'; b.setAttribute('aria-pressed', String(ageFilter === a));
      b.setAttribute('aria-label', a + ' лет');
      b.addEventListener('click', function () { ageFilter = ageFilter === a ? null : a; show('team'); });
      ages.appendChild(b);
    })(a);
    view.appendChild(ages);
    NG.teams.filter(function (t) { return ageFilter == null || NG.fitsAge(t, ageFilter); }).forEach(function (t) {
      var p = NG.place(t.place);
      var b = el('button', 'pick'); b.type = 'button'; b.style.setProperty('--c', p.color);
      b.appendChild(el('span', 'pick-bar'));
      var mid = el('span'); mid.appendChild(el('span', 'pick-name', t.name));
      mid.appendChild(el('span', 'pick-meta', p.short + ' · ' + NG.ageText(t)));
      b.appendChild(mid); b.appendChild(el('span', 'pick-go', 'Это мы'));
      b.addEventListener('click', function () { store.team = t.id; save(); show('team'); toast('Команда «' + t.name + '» сохранена'); });
      view.appendChild(b);
    });
  }

  function renderTeam() {
    var t = team();
    if (!t) return renderPicker();
    var p = NG.place(t.place);
    var hero = el('section', 'hero-team'); hero.style.setProperty('--c', p.color); hero.style.setProperty('--k', p.ink);
    hero.appendChild(el('p', 'lbl', 'Моя команда · ' + NG.ageText(t)));
    hero.appendChild(el('h1', null, t.name));
    hero.appendChild(el('p', null, p.name + ', ' + p.addr));
    var n = nextClass(t);
    var next = el('p', 'next');
    if (n) {
      next.textContent = whenText(n);
      var sm = el('small', null, 'ближайшее занятие');
      if (t.src === '2025') sm.textContent += ', время из прошлого сезона, уточните';
      next.appendChild(sm);
    } else {
      next.textContent = 'Время уточняется';
      next.appendChild(el('small', null, 'Администратор пришлёт расписание команды'));
    }
    hero.appendChild(next);
    view.appendChild(hero);

    var wk = el('section', 'card');
    wk.appendChild(el('p', 'lbl', 'Неделя'));
    var week = el('div', 'week'), on = {};
    t.slots.forEach(function (s) { s.d.forEach(function (d) { on[d] = s.t || '•'; }); });
    var todayWd = new Date().getDay() || 7;
    for (var d = 1; d <= 7; d++) {
      var c = el('div', 'day' + (on[d] ? ' on' : '') + (d === todayWd ? ' today' : ''));
      c.appendChild(el('b', null, NG.dayNames[d])); c.appendChild(document.createTextNode(on[d] || '—'));
      c.setAttribute('aria-label', NG.dayFull[d] + (on[d] ? ', занятие ' + on[d] : ', нет занятий'));
      week.appendChild(c);
    }
    wk.appendChild(week);
    var st = el('div', 'styles'); t.styles.forEach(function (s) { st.appendChild(el('span', null, s)); }); wk.appendChild(st);
    if (t.extra) wk.appendChild(el('p', 'note', t.extra));
    view.appendChild(wk);

    var act = el('section', 'card');
    act.appendChild(el('p', 'lbl', 'Написать администратору'));
    var bs = el('div', 'btns');
    bs.appendChild(linkBtn('Предупредить, что не придём', waLink('Здравствуйте! Мы из команды «' + t.name + '» (' + p.short + '). Сегодня не сможем прийти на занятие.')));
    if (!n) bs.appendChild(linkBtn('Узнать время занятий', waLink('Здравствуйте! Подскажите, пожалуйста, расписание команды «' + t.name + '» (' + p.short + ').'), 'btn-line'));
    bs.appendChild(linkBtn('Задать вопрос', waLink('Здравствуйте! Вопрос по команде «' + t.name + '»: '), 'btn-line'));
    act.appendChild(bs);
    view.appendChild(act);

    var ch = el('button', 'link', 'Сменить команду'); ch.type = 'button';
    ch.addEventListener('click', function () { delete store.team; save(); show('team'); });
    view.appendChild(ch);
  }

  /* ——— Экран «Абонемент» ——— */
  function renderPass() {
    var t = team();
    view.appendChild(el('h1', 'h', 'Абонемент'));
    if (!t) {
      view.appendChild(el('p', 'sub', 'Сначала выберите команду, тогда покажем цену и срок абонемента.'));
      view.appendChild(btn('Выбрать команду', '', function () { show('team'); }));
      return;
    }
    var price = passPrice(t);
    var card = el('section', 'card');
    if (store.paid) {
      var paid = new Date(store.paid + 'T00:00:00'), until = new Date(paid); until.setMonth(until.getMonth() + 1);
      var now = new Date(); now.setHours(0, 0, 0, 0);
      var left = Math.round((until - now) / 864e5), total = Math.round((until - paid) / 864e5);
      if (left <= 3) {
        view.appendChild(el('p', 'warn', left < 0 ? 'Абонемент закончился ' + dateRu(until) + '. Пора продлить.' : left === 0 ? 'Абонемент заканчивается сегодня.' : 'Абонемент закончится через ' + left + ' дн., ' + dateRu(until) + '.'));
      }
      var ring = el('div', 'ring'); ring.style.setProperty('--p', Math.max(0, Math.min(100, Math.round(left / total * 100))));
      if (left <= 3) ring.style.setProperty('--rc', 'var(--pink)');
      var inn = el('div', 'ring-in'), box = el('div');
      box.appendChild(el('p', 'ring-n', String(Math.max(0, left))));
      box.appendChild(el('p', 'ring-l', 'дней осталось'));
      inn.appendChild(box); ring.appendChild(inn); card.appendChild(ring);
      var r1 = el('div', 'row'); r1.appendChild(el('span', 'lbl', 'Оплачен')); r1.appendChild(el('span', null, dateRu(paid))); card.appendChild(r1);
      var r2 = el('div', 'row'); r2.appendChild(el('span', 'lbl', 'Действует до')); r2.appendChild(el('span', null, dateRu(until))); card.appendChild(r2);
    } else {
      card.appendChild(el('p', 'lbl', 'Когда оплатили последний абонемент'));
      card.appendChild(el('p', 'note', 'Отметьте дату, и приложение покажет, сколько дней осталось, и напомнит продлить.'));
    }
    var f = el('label', 'fld'); f.appendChild(document.createTextNode(store.paid ? 'Изменить дату оплаты' : 'Дата оплаты'));
    var inp = el('input'); inp.type = 'date'; inp.max = isoLocal(new Date()); if (store.paid) inp.value = store.paid;
    inp.addEventListener('change', function () { if (inp.value) { store.paid = inp.value; save(); show('pass'); toast('Дата оплаты сохранена'); } });
    f.appendChild(inp); card.appendChild(f);
    view.appendChild(card);

    var pc = el('section', 'card');
    var row = el('div', 'row'); row.appendChild(el('span', 'lbl', 'Абонемент на месяц, «' + t.name + '»')); pc.appendChild(row);
    pc.appendChild(el('p', 'price-big', price));
    var bs = el('div', 'btns');
    bs.appendChild(linkBtn('Продлить абонемент', waLink('Здравствуйте! Хотим продлить абонемент в команду «' + t.name + '» (' + NG.place(t.place).short + '). Подскажите, как оплатить.')));
    pc.appendChild(bs);
    pc.appendChild(el('p', 'note', 'Цены из услуг студии во ВКонтакте. Оплату принимает администратор.'));
    view.appendChild(pc);

    renderPromo();
  }

  function renderPromo() {
    var today = isoLocal(new Date());
    if (today > NG.promo.until) return;
    var pr = el('section', 'promo');
    pr.appendChild(el('p', 'lbl', 'До 31 декабря'));
    pr.appendChild(el('h3', null, 'Приведи друга, получи −300 ₽'));
    pr.appendChild(el('p', null, NG.promo.text));
    var share = 'Пойдём вместе на танцы в «Новое поколение»? Первое занятие бесплатно. Запись: ' + NG.phone + ', ' + NG.vk;
    pr.appendChild(btn('Позвать друга', '', function () {
      if (navigator.share) navigator.share({ text: share }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(share).then(function () { toast('Приглашение скопировано'); });
    }));
    view.appendChild(pr);
  }

  /* ——— Экран «Афиша» ——— */
  function renderEvents() {
    var ev = NG.event, today = isoLocal(new Date());
    view.appendChild(el('h1', 'h', 'Афиша'));
    if (today > ev.date) {
      view.appendChild(el('p', 'sub', 'Ближайшие мастер-классы и выступления студия публикует во ВКонтакте.'));
      view.appendChild(linkBtn('Открыть ВКонтакте', NG.vk, 'btn-line'));
      return;
    }
    var tier = NG.tierIndex(), shown = tier < 0 ? ev.tiers.length - 1 : tier;
    var box = el('section', 'ev');
    box.appendChild(el('p', 'lbl', ev.dateText + ' · ' + ev.place));
    box.appendChild(el('h2', null, ev.title));
    box.appendChild(el('p', 'note', tier < 0 ? 'Последний этап цен, места уточняйте.' : 'Цена при оплате ' + ev.tiers[tier].label + '.'));
    ev.classes.concat([{ time: 'Пакет', title: ev.pack.title, who: 'выгоднее, чем по отдельности', prices: ev.pack.prices }]).forEach(function (c) {
      var mk = el('div', 'mk');
      mk.appendChild(el('span', 't', c.time));
      var l = el('div'); l.appendChild(el('b', null, c.title)); l.appendChild(el('p', 'w', c.who)); mk.appendChild(l);
      var pr = el('p', 'p', NG.rub(c.prices[shown]));
      if (shown < c.prices.length - 1) pr.appendChild(el('small', null, 'потом ' + NG.rub(c.prices[shown + 1])));
      mk.appendChild(pr);
      box.appendChild(mk);
    });
    box.appendChild(linkBtn('Записаться на интенсив', waLink('Здравствуйте! Хочу записаться на интенсив ' + ev.dateText + ' в ТЦ «Олимп». Подскажите, как оплатить.')));
    view.appendChild(box);
    renderPromo();
  }

  /* ——— Экран «Пробное» ——— */
  function renderTrial() {
    view.appendChild(el('h1', 'h', 'Пробное занятие'));
    view.appendChild(el('p', 'sub', 'Бесплатно в любой команде. Для брата, сестры или друга.'));
    var card = el('section', 'card');
    var fName = el('label', 'fld'); fName.appendChild(document.createTextNode('Как к вам обращаться'));
    var name = el('input'); name.autocomplete = 'given-name'; name.maxLength = 40; name.placeholder = 'Имя'; fName.appendChild(name);
    var fAge = el('label', 'fld'); fAge.appendChild(document.createTextNode('Возраст танцора'));
    var age = el('input'); age.type = 'number'; age.inputMode = 'numeric'; age.min = 3; age.max = 18; age.placeholder = 'лет'; fAge.appendChild(age);
    var fPl = el('label', 'fld'); fPl.appendChild(document.createTextNode('Площадка'));
    var pl = el('select'); var any = el('option', null, 'Любая, подскажите'); any.value = ''; pl.appendChild(any);
    NG.places.forEach(function (p) { var o = el('option', null, p.name); o.value = p.id; pl.appendChild(o); });
    fPl.appendChild(pl);
    var msg = el('p', 'msg');
    var go = linkBtn('Отправить в WhatsApp', '#');
    function upd() {
      var a = parseInt(age.value, 10), p = NG.place(pl.value);
      var fit = (a ? NG.teams.filter(function (t) { return (!p || t.place === p.id) && NG.fitsAge(t, a); }) : []).map(function (t) { return t.name; });
      var text = NG.bookingText({ age: a ? a + ' лет' : '', place: p ? p.name : '', name: name.value.trim() });
      if (fit.length) text += '\nПодходят команды: ' + fit.join(', ') + '.';
      msg.textContent = text; go.href = waLink(text);
    }
    [name, age, pl].forEach(function (x) { x.addEventListener('input', upd); x.addEventListener('change', upd); });
    card.appendChild(fName); card.appendChild(fAge); card.appendChild(fPl); card.appendChild(msg);
    var bs = el('div', 'btns'); bs.appendChild(go);
    var tel = el('a', 'btn btn-line', 'Позвонить'); tel.href = 'tel:' + NG.phoneRaw; bs.appendChild(tel);
    card.appendChild(bs);
    card.appendChild(el('p', 'note', 'Демо-версия: сообщение откроется в WhatsApp, отправите его вы сами. После подключения бота заявка будет уходить администратору напрямую.'));
    view.appendChild(card);
    upd();
  }

  var titles = { team: 'Моя команда', pass: 'Абонемент', events: 'Афиша', trial: 'Пробное занятие' };
  var renders = { team: renderTeam, pass: renderPass, events: renderEvents, trial: renderTrial };
  function show(tab, focus) {
    view.textContent = '';
    renders[tab]();
    document.getElementById('barTitle').textContent = titles[tab];
    document.querySelectorAll('.tabs button').forEach(function (b) {
      if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    if (focus) { view.focus(); window.scrollTo(0, 0); }
    if (location.hash.slice(1) !== tab) history.replaceState(null, '', '#' + tab);
  }
  document.querySelectorAll('.tabs button').forEach(function (b) {
    b.addEventListener('click', function () { show(b.dataset.tab, true); });
  });
  show(renders[location.hash.slice(1)] ? location.hash.slice(1) : 'team');
})();
