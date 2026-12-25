/* MyDay - Statistics view */
(function (global) {
  'use strict';
  var S = global.MyDay.Store, U = global.MyDay.ui;
  var el = U.el, icon = U.icon;

  var WEEK = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
  var WEEK_SHORT = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'];

  function shift(iso, n) {
    var d = U.parseISODate(iso) || new Date();
    d.setDate(d.getDate() + n);
    return global.MyDay.todayISO(d);
  }

  function last7() {
    var today = global.MyDay.todayISO(), out = [];
    for (var i = 6; i >= 0; i--) out.push(shift(today, -i));
    return out;
  }

  function tasksDoneOn(dateISO) {
    return S.list('tasks').filter(function (t) {
      return t.done && t.doneAt && String(t.doneAt).slice(0, 10) === dateISO;
    }).length;
  }

  function minutesOn(dateISO) {
    return S.list('sessions').filter(function (s) { return s.date === dateISO; })
      .reduce(function (a, s) { return a + (Number(s.minutes) || 0); }, 0);
  }

  function barChart(values, labels, unit, color) {
    var max = Math.max.apply(null, values.concat([1]));
    return el('div', { class: 'chart' }, values.map(function (v, i) {
      var h = Math.round((v / max) * 100);
      return el('div', { class: 'chart-col' }, [
        el('span', { class: 'chart-val', text: v ? String(v) : '' }),
        el('div', { class: 'chart-track' }, [
          el('div', { class: 'chart-fill', style: 'height:' + Math.max(2, h) + '%;background:' + (color || 'var(--turq)') })
        ]),
        el('span', { class: 'chart-lbl', text: labels[i] })
      ]);
    }));
  }

  function render() {
    var days = last7();
    var labels = days.map(function (d) {
      var dd = U.parseISODate(d);
      return WEEK_SHORT[(dd.getDay() + 1) % 7];
    });
    var tasksSeries = days.map(tasksDoneOn);
    var focusSeries = days.map(minutesOn);
    var tasksAll = S.list('tasks');
    var doneAll = tasksAll.filter(function (t) { return t.done; }).length;
    var doneWeek = tasksSeries.reduce(function (a, b) { return a + b; }, 0);
    var focusToday = minutesOn(global.MyDay.todayISO());
    var focusWeek = focusSeries.reduce(function (a, b) { return a + b; }, 0);

    var subjects = S.list('subjects');
    var lectures = S.list('topics');
    var habits = S.list('habits');
    var habitCells = habits.length ? habits.map(function (h) {
      var hits = days.filter(function (d) { return h.log && h.log[d]; }).length;
      return { name: h.name, hits: hits };
    }) : [];
    var habitRate = habitCells.length
      ? Math.round(habitCells.reduce(function (a, h) { return a + h.hits; }, 0) / (habitCells.length * 7) * 100)
      : 0;

    return el('div', {}, [
      el('h1', { text: 'الإحصائيات' }),
      el('div', { class: 'stat-grid mt' }, [
        el('div', { class: 'stat' }, [el('div', { class: 'n', text: String(doneWeek) }), el('div', { class: 'l', text: 'مهام خلصت / 7 أيام' })]),
        el('div', { class: 'stat' }, [el('div', { class: 'n', style: 'color:var(--green)', text: String(focusToday) }), el('div', { class: 'l', text: 'دقايق تركيز النهاردة' })]),
        el('div', { class: 'stat' }, [el('div', { class: 'n', style: 'color:var(--amber)', text: habitRate + '%' }), el('div', { class: 'l', text: 'التزام العادات' })])
      ]),
      el('div', { class: 'card mt' }, [
        el('div', { class: 'row between' }, [
          el('h2', {}, [el('span', { html: icon('check') }), el('span', { text: ' مهام خلصتها' })]),
          el('span', { class: 'small muted', text: 'الإجمالي ' + doneAll })
        ]),
        barChart(tasksSeries, labels, 'مهمة')
      ]),
      el('div', { class: 'card' }, [
        el('div', { class: 'row between' }, [
          el('h2', {}, [el('span', { html: icon('focus') }), el('span', { text: ' دقايق التركيز' })]),
          el('span', { class: 'small muted', text: 'الأسبوع ' + focusWeek + ' دقيقة' })
        ]),
        barChart(focusSeries, labels, 'دقيقة', 'var(--blue)')
      ]),
      el('div', { class: 'card' }, [
        el('h2', {}, [el('span', { html: icon('study') }), el('span', { text: ' تقدم المواد' })]),
        subjects.length ? el('div', { class: 'mt-s' }, subjects.map(function (s) {
          var ls = lectures.filter(function (l) { return l.subjectId === s.id; });
          var dn = ls.filter(function (l) { return l.status === 'done'; }).length;
          return el('div', { class: 'stat-row' }, [
            el('div', { class: 'row between small' }, [
              el('span', { text: s.name }),
              el('span', { class: 'muted', text: dn + '/' + ls.length })
            ]),
            el('div', { class: 'mt-s' }, [U.progressBar(dn, ls.length || 1)])
          ]);
        })) : el('p', { class: 'small muted mt-s', text: 'ضيف مواد من خطة المذاكرة عشان تشوف تقدمك' })
      ]),
      el('div', { class: 'card' }, [
        el('h2', {}, [el('span', { html: icon('habits') }), el('span', { text: ' العادات آخر 7 أيام' })]),
        habitCells.length ? el('div', { class: 'mt-s' }, habitCells.map(function (h) {
          return el('div', { class: 'kv' }, [
            el('span', { class: 'k', text: h.name }),
            el('span', { class: 'v', text: h.hits + ' / 7' })
          ]);
        })) : el('p', { class: 'small muted mt-s', text: 'مفيش عادات لسه' })
      ])
    ]);
  }

  global.MyDay.views = global.MyDay.views || {};
  global.MyDay.views.stats = { render: render };
})(window);
