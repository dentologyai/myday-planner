/* MyDay - Habits view */
(function (global) {
  'use strict';
  var S = global.MyDay.Store, U = global.MyDay.ui, P = global.MyDay.picker;
  var el = U.el, icon = U.icon;

  var WEEK = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
  var WEEK_SHORT = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'];
  var ICONS = ['book', 'read', 'desk', 'run', 'water', 'sleep', 'fire', 'note', 'target', 'study'];
  var ICON_LABEL = {
    book: 'مذاكرة', read: 'قراءة', desk: 'مكتب', run: 'رياضة', water: 'مياه',
    sleep: 'نوم', fire: 'طاقة', note: 'ملاحظات', target: 'هدف', study: 'محاضرة'
  };

  function shift(iso, n) {
    var d = U.parseISODate(iso) || new Date();
    d.setDate(d.getDate() + n);
    return global.MyDay.todayISO(d);
  }

  function last7() {
    var today = global.MyDay.todayISO();
    var out = [];
    for (var i = 6; i >= 0; i--) out.push(shift(today, -i));
    return out;
  }

  function isOn(h, dateISO) { return !!(h.log && h.log[dateISO]); }

  function toggle(h, dateISO) {
    var log = Object.assign({}, h.log || {});
    if (log[dateISO]) delete log[dateISO]; else log[dateISO] = true;
    S.update('habits', h.id, { log: log });
    global.MyDay.render();
  }

  function streak(h) {
    var n = 0;
    var d = global.MyDay.todayISO();
    if (!isOn(h, d)) d = shift(d, -1);
    while (isOn(h, d)) { n++; d = shift(d, -1); }
    return n;
  }

  function form(habit) {
    var editing = !!habit;
    var h = habit || { name: '', icon: 'book', days: [0, 1, 2, 3, 4, 5, 6] };
    U.modal(editing ? 'تعديل عادة' : 'عادة جديدة', function (close) {
      var name = el('input', { type: 'text', placeholder: 'اسم العادة', value: h.name });
      var iconValue = h.icon || 'book';
      var iconBtn = P.fieldButton(ICON_LABEL[iconValue] || iconValue, 'الشكل', function () {
        P.pickList({
          title: 'شكل العادة', value: iconValue,
          options: ICONS.map(function (k) { return { value: k, label: ICON_LABEL[k] || k, icon: k }; }),
          onPick: function (v) { iconValue = v; iconBtn.setValue(ICON_LABEL[v] || v, ICON_LABEL[v] || v); }
        });
      });
      var days = (h.days || []).slice();
      var dayChips = el('div', { class: 'parts' });
      function paintDays() {
        U.clear(dayChips);
        WEEK.forEach(function (w, i) {
          var on = days.indexOf(i) !== -1;
          dayChips.appendChild(el('button', {
            class: 'part' + (on ? ' on' : ''), text: w,
            onclick: function () {
              var at = days.indexOf(i);
              if (at === -1) days.push(i); else days.splice(at, 1);
              paintDays();
            }
          }));
        });
      }
      paintDays();
      return el('div', {}, [
        el('div', { class: 'field' }, [el('label', { text: 'العادة' }), name]),
        el('div', { class: 'field' }, [el('label', { text: 'أيام الأسبوع' }), dayChips]),
        el('div', { class: 'field' }, [el('label', { text: 'شكل العادة' }), iconBtn]),
        el('div', { class: 'row gap end mt' }, [
          editing ? el('button', {
            class: 'btn danger', text: 'احذف', onclick: function () {
              U.confirm('حذف عادة', 'هتتشال العادة وسجلها. متأكد؟', 'احذف').then(function (ok) {
                if (!ok) return;
                S.remove('habits', h.id); close(); U.toast('اتشالت', 'ok'); global.MyDay.render();
              });
            }
          }) : null,
          el('span', { class: 'grow' }),
          el('button', { class: 'btn ghost', text: 'إلغاء', onclick: close }),
          el('button', {
            class: 'btn primary', text: editing ? 'حفظ' : 'أضف', onclick: function () {
              var v = name.value.trim();
              if (!v) { U.toast('اكتب اسم العادة', 'err'); return; }
              if (editing) S.update('habits', h.id, { name: v, icon: iconValue, days: days.slice() });
              else S.add('habits', { name: v, icon: iconValue, days: days.slice(), log: {} });
              close(); U.toast(editing ? 'اتحفظت' : 'اتضافت', 'ok'); global.MyDay.render();
            }
          })
        ])
      ]);
    });
  }

  function habitRow(h) {
    var today = global.MyDay.todayISO();
    var week = last7();
    var done = week.filter(function (d) { return isOn(h, d); }).length;
    var st = streak(h);
    return el('div', { class: 'card habit' }, [
      el('div', { class: 'row between' }, [
        el('div', { class: 'row gap' }, [
          el('span', { class: 'habit-ico', html: icon(h.icon || 'target') }),
          el('div', {}, [
            el('b', { text: h.name }),
            el('div', { class: 'small muted', text: done + ' من 7 أيام' + (st ? ' · ' + st + ' يوم ورا بعض' : '') })
          ])
        ]),
        el('button', {
          class: 'icon-btn', 'aria-label': 'تعديل', html: icon('edit'),
          onclick: function () { form(h); }
        })
      ]),
      el('div', { class: 'week-grid mt-s' }, week.map(function (d) {
        var dd = U.parseISODate(d);
        return el('button', {
          class: 'wd' + (isOn(h, d) ? ' on' : '') + (d === today ? ' today' : ''),
          onclick: function () { toggle(h, d); }
        }, [
          el('span', { class: 'wd-l', text: WEEK_SHORT[(dd.getDay() + 1) % 7] }),
          el('span', { class: 'wd-n', text: String(dd.getDate()) })
        ]);
      })),
      el('button', {
        class: 'btn ' + (isOn(h, today) ? 'ghost' : 'primary') + ' small mt-s',
        text: isOn(h, today) ? 'تم النهاردة ✓' : 'علّم النهاردة',
        onclick: function () { toggle(h, today); }
      })
    ]);
  }

  function render() {
    var habits = S.list('habits');
    var today = global.MyDay.todayISO();
    var doneToday = habits.filter(function (h) { return isOn(h, today); }).length;
    return el('div', {}, [
      el('div', { class: 'row between' }, [
        el('h1', { text: 'العادات' }),
        el('button', { class: 'btn primary small', onclick: function () { form(); } }, [
          el('span', { html: icon('plus') }), el('span', { text: 'عادة' })
        ])
      ]),
      el('div', { class: 'card mt' }, [
        el('div', { class: 'row between' }, [
          el('span', { class: 'small muted', text: 'عادات النهاردة' }),
          el('b', { text: doneToday + ' من ' + habits.length })
        ]),
        el('div', { class: 'mt-s' }, [U.progressBar(doneToday, habits.length || 1)])
      ]),
      habits.length ? el('div', { class: 'mt' }, habits.map(habitRow)) : U.emptyState('مفيش عادات', 'ضيف أول عادة من زر +', 'habits')
    ]);
  }

  global.MyDay.views = global.MyDay.views || {};
  global.MyDay.views.habits = { render: render };
})(window);
