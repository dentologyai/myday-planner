/* MyDay - Calendar view (month grid of tasks + lectures) */
(function (global) {
  'use strict';
  var S = global.MyDay.Store, U = global.MyDay.ui;
  var el = U.el, icon = U.icon;

  var WEEK = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
  var view = null; /* {y, m} */
  var selected = null; /* iso date */

  function iso(y, m, d) {
    return y + '-' + U.pad(m + 1) + '-' + U.pad(d);
  }

  function itemsOn(dateISO) {
    var tasks = S.list('tasks').filter(function (t) { return t.date === dateISO; });
    var lectures = S.list('topics').filter(function (l) { return l.date === dateISO; });
    return { tasks: tasks, lectures: lectures };
  }

  function monthGrid(y, m) {
    var first = new Date(y, m, 1);
    var startCol = (first.getDay() - (S.settings().weekStart || 6) + 7) % 7;
    var daysInMonth = new Date(y, m + 1, 0).getDate();
    var cells = [];
    for (var i = 0; i < startCol; i++) cells.push(null);
    for (var d = 1; d <= daysInMonth; d++) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }

  function dayDetail(dateISO) {
    var it = itemsOn(dateISO);
    var subj = S.list('subjects');
    return el('div', { class: 'card mt' }, [
      el('div', { class: 'row between' }, [
        el('h2', {}, [el('span', { html: icon('calendar') }), el('span', { text: ' ' + U.fmtDate(dateISO) })]),
        el('button', {
          class: 'btn ghost small', onclick: function () {
            global.MyDay.views.tasks.openTaskForm(null, { date: dateISO });
          }
        }, [el('span', { html: icon('plus') }), el('span', { text: 'مهمة' })])
      ]),
      !it.tasks.length && !it.lectures.length ? el('p', { class: 'small muted mt-s', text: 'مفيش حاجة اليوم ده' }) : null,
      el('div', { class: 'mt-s' }, it.tasks.map(function (t) {
        var p = U.PRIORITY[t.priority] || U.PRIORITY.medium;
        return el('div', { class: 'task' + (t.done ? ' done' : '') }, [
          el('button', {
            class: 'tick', 'aria-label': 'تم',
            onclick: function () { global.MyDay.views.tasks.toggleTask(t.id); }
          }, [el('span', { html: icon('check') })]),
          el('div', { class: 't-body' }, [
            el('div', { class: 't-title', text: t.title }),
            el('div', { class: 't-meta' }, [
              el('span', { class: 'pill ' + p.cls, text: p.label }),
              t.time ? el('span', { class: 'pill' }, [el('span', { html: icon('clock') }), el('span', { text: U.fmtTime(t.time) })]) : null
            ])
          ])
        ]);
      })),
      el('div', { class: 'mt-s' }, it.lectures.map(function (l) {
        var st = U.STATUS[l.status] || U.STATUS.not;
        var sub = subj.filter(function (s) { return s.id === l.subjectId; })[0];
        return el('div', { class: 'lecture' }, [
          el('div', { class: 'l-top' }, [
            el('div', {}, [
              el('b', { text: l.title }),
              el('div', { class: 'small muted', text: sub ? sub.name : '' })
            ]),
            el('span', { class: 'pill ' + st.cls, text: st.label })
          ])
        ]);
      }))
    ]);
  }

  function render() {
    var today = global.MyDay.todayISO();
    if (!view) {
      var now = new Date();
      view = { y: now.getFullYear(), m: now.getMonth() };
    }
    if (!selected) selected = today;

    var cells = monthGrid(view.y, view.m);
    var grid = el('div', { class: 'cal-grid' }, WEEK.map(function (w) {
      return el('div', { class: 'cal-head', text: w });
    }));

    cells.forEach(function (d) {
      if (!d) { grid.appendChild(el('div', { class: 'cal-cell empty' })); return; }
      var dateISO = iso(view.y, view.m, d);
      var it = itemsOn(dateISO);
      var hasTask = it.tasks.length > 0;
      var hasLecture = it.lectures.length > 0;
      var cls = 'cal-cell';
      if (dateISO === today) cls += ' today';
      if (dateISO === selected) cls += ' sel';
      grid.appendChild(el('button', {
        class: cls, onclick: function () { selected = dateISO; global.MyDay.render(); }
      }, [
        el('span', { class: 'cal-day', text: String(d) }),
        el('span', { class: 'cal-dots' }, [
          hasTask ? el('i', { class: 'dot-task' }) : null,
          hasLecture ? el('i', { class: 'dot-lec' }) : null
        ])
      ]));
    });

    var monthNames = U.AR_MONTHS;
    return el('div', {}, [
      el('div', { class: 'row between' }, [
        el('h1', { text: 'التقويم' }),
        el('button', {
          class: 'btn ghost small', text: 'النهاردة',
          onclick: function () {
            var n = new Date();
            view = { y: n.getFullYear(), m: n.getMonth() };
            selected = global.MyDay.todayISO();
            global.MyDay.render();
          }
        })
      ]),
      el('div', { class: 'card mt' }, [
        el('div', { class: 'cal-nav' }, [
          el('button', {
            class: 'icon-btn', 'aria-label': 'الشهر السابق', html: icon('chevron'),
            style: 'transform:rotate(180deg)',
            onclick: function () {
              view.m--; if (view.m < 0) { view.m = 11; view.y--; }
              global.MyDay.render();
            }
          }),
          el('b', { text: monthNames[view.m] + ' ' + view.y }),
          el('button', {
            class: 'icon-btn', 'aria-label': 'الشهر الجاي', html: icon('chevron'),
            onclick: function () {
              view.m++; if (view.m > 11) { view.m = 0; view.y++; }
              global.MyDay.render();
            }
          })
        ]),
        grid,
        el('div', { class: 'legend small muted' }, [
          el('span', {}, [el('i', { class: 'dot-task' }), el('span', { text: ' مهام' })]),
          el('span', {}, [el('i', { class: 'dot-lec' }), el('span', { text: ' محاضرات' })])
        ])
      ]),
      dayDetail(selected)
    ]);
  }

  global.MyDay.views = global.MyDay.views || {};
  global.MyDay.views.calendar = { render: render };
})(window);
