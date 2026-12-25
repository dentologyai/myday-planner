/* MyDay - Focus timer (Pomodoro) */
(function (global) {
  'use strict';
  var S = global.MyDay.Store, U = global.MyDay.ui, P = global.MyDay.picker;
  var el = U.el, icon = U.icon;

  var ticker = null;

  function cfg() { return S.settings().pomodoro; }

  function timer() {
    var meta = S.state.meta;
    if (!meta.timer) {
      meta.timer = { mode: 'study', remaining: cfg().study * 60, running: false, endsAt: 0, subjectId: '', done: 0 };
    }
    var t = meta.timer;
    if (t.running && t.endsAt) t.remaining = Math.max(0, Math.round((t.endsAt - Date.now()) / 1000));
    return t;
  }

  function saveTimer() { S.save(true); }

  function modeMinutes(mode) {
    var c = cfg();
    if (mode === 'break') return c.break * 60;
    if (mode === 'long') return c.longBreak * 60;
    return c.study * 60;
  }

  function start() {
    var t = timer();
    if (t.remaining <= 0) t.remaining = modeMinutes(t.mode);
    t.running = true;
    t.endsAt = Date.now() + t.remaining * 1000;
    saveTimer();
    global.MyDay.render();
  }

  function pause() {
    var t = timer();
    t.remaining = Math.max(0, Math.round((t.endsAt - Date.now()) / 1000));
    t.running = false;
    t.endsAt = 0;
    saveTimer();
    global.MyDay.render();
  }

  function reset() {
    var t = timer();
    t.running = false; t.endsAt = 0; t.remaining = modeMinutes(t.mode);
    saveTimer();
    global.MyDay.render();
  }

  function switchMode(mode) {
    var t = timer();
    t.mode = mode; t.running = false; t.endsAt = 0; t.remaining = modeMinutes(mode);
    saveTimer();
    global.MyDay.render();
  }

  function finish() {
    var t = timer();
    var wasStudy = t.mode === 'study';
    if (wasStudy) {
      S.add('sessions', {
        date: global.MyDay.todayISO(),
        minutes: cfg().study,
        subjectId: t.subjectId || '',
        ts: new Date().toISOString()
      });
      t.done = (t.done || 0) + 1;
      U.toast('جلسة تركيز خلصت — ' + cfg().study + ' دقيقة', 'ok');
    } else {
      U.toast('الراحة خلصت، نرجع نذاكر', 'ok');
    }
    if (S.settings().notifications && 'Notification' in global && Notification.permission === 'granted') {
      try { new Notification('MyDay', { body: wasStudy ? 'خلصت جلسة تركيز' : 'خلصت الراحة' }); } catch (e) {}
    }
    var rounds = cfg().rounds || 4;
    var next = wasStudy ? ((t.done % rounds === 0) ? 'long' : 'break') : 'study';
    t.mode = next;
    t.running = false;
    t.endsAt = 0;
    t.remaining = modeMinutes(next);
    saveTimer();
    global.MyDay.render();
  }

  function todaySessions() {
    var today = global.MyDay.todayISO();
    return S.list('sessions').filter(function (s) { return s.date === today; });
  }

  function render() {
    var t = timer();
    var total = modeMinutes(t.mode);
    var left = Math.max(0, t.remaining);
    var pct = total ? (1 - left / total) : 0;
    var mm = Math.floor(left / 60), ss = left % 60;
    var subjects = S.list('subjects');
    var sessions = todaySessions();
    var minutesToday = sessions.reduce(function (a, s) { return a + (Number(s.minutes) || 0); }, 0);
    var CIRC = 2 * Math.PI * 52;

    var ring = el('div', { class: 'ring' });
    ring.innerHTML =
      '<svg viewBox="0 0 120 120" class="ring-svg">' +
      '<circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,.10)" stroke-width="9"/>' +
      '<circle id="timer-arc" cx="60" cy="60" r="52" fill="none" stroke="#2fd4c4" stroke-width="9" stroke-linecap="round" ' +
      'stroke-dasharray="' + CIRC.toFixed(1) + '" stroke-dashoffset="' + (CIRC * (1 - pct)).toFixed(1) + '" transform="rotate(-90 60 60)"/>' +
      '</svg>' +
      '<div class="ring-label"><b id="timer-time">' + U.pad(mm) + ':' + U.pad(ss) + '</b>' +
      '<span class="small muted">' + (t.mode === 'study' ? 'تركيز' : (t.mode === 'long' ? 'راحة طويلة' : 'راحة')) + '</span></div>';

    var currentSubject = subjects.filter(function (x) { return x.id === t.subjectId; })[0];
    var subjectBtn = P.fieldButton(currentSubject ? currentSubject.name : '', 'بدون مادة', function () {
      P.pickList({
        title: 'الجلسة لمادة', value: t.subjectId || '',
        options: [{ value: '', label: 'بدون مادة' }].concat(subjects.map(function (x) { return { value: x.id, label: x.name }; })),
        onPick: function (v) {
          var tt = timer();
          tt.subjectId = v;
          saveTimer();
          var nm = (subjects.filter(function (x) { return x.id === v; })[0] || {}).name || '';
          subjectBtn.setValue(nm, nm || 'بدون مادة');
        }
      });
    });

    var root = el('div', {}, [
      el('div', { class: 'row between' }, [
        el('h1', { text: 'التركيز' }),
        el('span', { class: 'pill', text: minutesToday + ' دقيقة النهاردة' })
      ]),
      el('div', { class: 'card mt center' }, [
        ring,
        el('div', { class: 'row gap wrap', style: 'justify-content:center' }, [
          el('button', { class: 'btn primary', onclick: function () { t.running ? pause() : start(); } },
            [el('span', { html: icon(t.running ? 'pause' : 'play') }), el('span', { text: t.running ? 'إيقاف مؤقت' : 'ابدأ' })]),
          el('button', { class: 'btn ghost', onclick: reset }, [el('span', { html: icon('reset') }), el('span', { text: 'إعادة' })]),
          el('button', { class: 'btn ghost', onclick: finish }, [el('span', { html: icon('check') }), el('span', { text: 'تخطي' })])
        ]),
        el('div', { class: 'seg mt', style: 'justify-content:center' }, [
          el('button', { class: t.mode === 'study' ? 'on' : '', text: 'تركيز', onclick: function () { switchMode('study'); } }),
          el('button', { class: t.mode === 'break' ? 'on' : '', text: 'راحة', onclick: function () { switchMode('break'); } }),
          el('button', { class: t.mode === 'long' ? 'on' : '', text: 'راحة طويلة', onclick: function () { switchMode('long'); } })
        ]),
        el('div', { class: 'field mt' }, [el('label', { text: 'الجلسة لمادة' }), subjectBtn])
      ]),
      el('div', { class: 'card' }, [
        el('div', { class: 'row between' }, [
          el('h2', {}, [el('span', { html: icon('focus') }), el('span', { text: ' جلسات النهاردة' })]),
          el('b', { text: sessions.length + ' جلسة' })
        ]),
        sessions.length ? el('div', { class: 'mt-s' }, sessions.slice().reverse().map(function (s) {
          var sub = subjects.filter(function (x) { return x.id === s.subjectId; })[0];
          return el('div', { class: 'kv' }, [
            el('span', { class: 'k', text: sub ? sub.name : 'بدون مادة' }),
            el('span', { class: 'v', text: s.minutes + ' دقيقة' })
          ]);
        })) : el('p', { class: 'small muted mt-s', text: 'لسه مفيش جلسات النهاردة. اضغط ابدأ وخلّص أول جلسة.' })
      ])
    ]);

    clearInterval(ticker);
    if (t.running) {
      ticker = setInterval(function () {
        var tt = timer();
        if (tt.remaining <= 0) { clearInterval(ticker); finish(); return; }
        var timeNode = document.getElementById('timer-time');
        if (!timeNode) { clearInterval(ticker); return; }
        timeNode.textContent = U.pad(Math.floor(tt.remaining / 60)) + ':' + U.pad(tt.remaining % 60);
        var arc = document.getElementById('timer-arc');
        if (arc) {
          var frac = tt.remaining / modeMinutes(tt.mode);
          arc.setAttribute('stroke-dashoffset', (CIRC * frac).toFixed(1));
        }
      }, 1000);
    }
    return root;
  }

  global.MyDay.views = global.MyDay.views || {};
  global.MyDay.views.focus = { render: render, finish: finish };
})(window);
