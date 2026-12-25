/* MyDay - Tasks view */
(function (global) {
  'use strict';
  var S = global.MyDay.Store, U = global.MyDay.ui, P = global.MyDay.picker;
  var el = U.el, icon = U.icon;

  var filters = {
    q: '',
    priority: 'all',
    category: 'all',
    date: 'all'
  };

  function todayISO() { return global.MyDay.todayISO(); }

  function addDays(iso, n) {
    var d = U.parseISODate(iso) || new Date();
    d.setDate(d.getDate() + n);
    return global.MyDay.todayISO(d);
  }

  function sortTasks(list) {
    var pr = { high: 0, medium: 1, low: 2 };
    return list.slice().sort(function (a, b) {
      if (a.done !== b.done) return a.done ? 1 : -1;
      var da = a.date || '9999-12-31', db = b.date || '9999-12-31';
      if (da !== db) return da < db ? -1 : 1;
      var ta = a.time || '99:99', tb = b.time || '99:99';
      if (ta !== tb) return ta < tb ? -1 : 1;
      return (pr[a.priority] || 1) - (pr[b.priority] || 1);
    });
  }

  function matches(t) {
    var today = todayISO();
    if (filters.q) {
      var hay = (t.title + ' ' + (t.description || '')).toLowerCase();
      if (hay.indexOf(filters.q.toLowerCase()) === -1) return false;
    }
    if (filters.priority !== 'all' && t.priority !== filters.priority) return false;
    if (filters.category !== 'all' && t.category !== filters.category) return false;
    if (filters.date === 'today' && t.date !== today) return false;
    if (filters.date === 'overdue' && !(t.date && t.date < today && !t.done)) return false;
    if (filters.date === 'week') {
      var start = today, end = addDays(today, 7);
      if (!(t.date && t.date >= start && t.date <= end)) return false;
    }
    return true;
  }

  var PRIORITY_OPTS = [
    { value: 'all', label: 'كل الأولويات' },
    { value: 'high', label: 'عالية' },
    { value: 'medium', label: 'متوسطة' },
    { value: 'low', label: 'منخفضة' }
  ];

  var DATE_OPTS = [
    { value: 'all', label: 'كل التواريخ' },
    { value: 'today', label: 'النهاردة' },
    { value: 'week', label: 'الأسبوع ده' },
    { value: 'overdue', label: 'متأخرة' }
  ];

  function labelOf(opts, value) {
    var hit = opts.filter(function (o) { return o.value === value; })[0];
    return hit ? hit.label : value;
  }

  function categoryOpts() {
    return Object.keys(U.CATEGORY).map(function (k) {
      return { value: k, label: U.CATEGORY[k].label, icon: U.CATEGORY[k].icon };
    });
  }

  function taskRow(t) {
    var p = U.PRIORITY[t.priority] || U.PRIORITY.medium;
    var c = U.CATEGORY[t.category] || U.CATEGORY.other;
    var today = todayISO();
    var overdue = !t.done && t.date && t.date < today;
    return el('div', { class: 'task' + (t.done ? ' done' : '') }, [
      el('button', {
        class: 'tick', 'aria-label': t.done ? 'إرجاع' : 'تم',
        onclick: function () { toggleTask(t.id); }
      }, [el('span', { html: icon('check') })]),
      el('div', { class: 't-body' }, [
        el('div', { class: 't-title', text: t.title }),
        t.description ? el('div', { class: 't-desc', text: t.description }) : null,
        el('div', { class: 't-meta' }, [
          el('span', { class: 'pill ' + p.cls, text: p.label }),
          el('span', { class: 'pill' }, [el('span', { html: icon(c.icon) }), el('span', { text: c.label })]),
          t.date ? el('span', { class: 'pill' + (overdue ? ' danger-pill' : '') }, [
            el('span', { html: icon('calendar') }),
            el('span', { text: (t.date === today ? 'النهاردة' : U.fmtDateShort(t.date)) + (t.time ? ' · ' + U.fmtTime(t.time) : '') })
          ]) : null,
          t.repeat && t.repeat !== 'none' ? el('span', { class: 'pill' }, [
            el('span', { html: icon('repeat') }),
            el('span', { text: t.repeat === 'daily' ? 'كل يوم' : 'كل أسبوع' })
          ]) : null,
          t.remind ? el('span', { class: 'pill' }, [el('span', { html: icon('bell') }), el('span', { text: 'تذكير' })]) : null
        ])
      ]),
      el('div', { class: 't-actions' }, [
        el('button', { class: 'icon-btn', 'aria-label': 'تعديل', html: icon('edit'), onclick: function () { openTaskForm(t); } }),
        el('button', { class: 'icon-btn', 'aria-label': 'حذف', html: icon('trash'), onclick: function () { removeTask(t.id); } })
      ])
    ]);
  }

  function toggleTask(id) {
    var t = S.find('tasks', id);
    if (!t) return;
    var done = !t.done;
    S.update('tasks', id, { done: done, doneAt: done ? new Date().toISOString() : '' });
    if (done && t.repeat && t.repeat !== 'none') {
      var next = addDays(t.date || todayISO(), t.repeat === 'daily' ? 1 : 7);
      S.add('tasks', {
        title: t.title, description: t.description, date: next, time: t.time,
        priority: t.priority, category: t.category, repeat: t.repeat,
        remind: t.remind, remindMinutes: t.remindMinutes, subjectId: t.subjectId || ''
      });
      U.toast('اتعملت نسخة ' + (t.repeat === 'daily' ? 'بكرة' : 'الأسبوع الجاي'), 'ok');
    } else {
      U.toast(done ? 'تم ✓' : 'رجعت للمهام', 'ok');
    }
    global.MyDay.render();
  }

  function removeTask(id) {
    U.confirm('حذف مهمة', 'المهمة هتتشال خالص. متأكد؟', 'احذف').then(function (ok) {
      if (!ok) return;
      S.remove('tasks', id);
      U.toast('اتشالت', 'ok');
      global.MyDay.render();
    });
  }

  function openTaskForm(task, prefill) {
    var editing = !!task;
    var t = task || {
      title: '', description: '', date: todayISO(), time: '',
      priority: 'medium', category: 'study', repeat: 'none',
      remind: true, remindMinutes: S.settings().reminderMinutes, subjectId: ''
    };
    if (prefill && prefill.date) t.date = prefill.date;
    var subjects = S.list('subjects');

    U.modal(editing ? 'تعديل مهمة' : 'مهمة جديدة', function (close) {
      var title = el('input', { type: 'text', placeholder: 'اسم المهمة', value: t.title, maxlength: 120 });
      var desc = el('textarea', { placeholder: 'وصف (اختياري)' });
      desc.value = t.description || '';

      var dateBtn = P.fieldButton(t.date ? U.fmtDateShort(t.date) : '', 'اختار التاريخ', function () {
        P.pickDate({
          title: 'تاريخ المهمة', value: t.date, onPick: function (iso) {
            t.date = iso;
            dateBtn.setValue(iso ? U.fmtDateShort(iso) : '', iso ? U.fmtDateShort(iso) : 'مفيش تاريخ');
          }
        });
      });
      if (!t.date) dateBtn.setValue('', 'مفيش تاريخ');

      var timeBtn = P.fieldButton(t.time ? U.fmtTime(t.time) : '', 'اختار الوقت', function () {
        P.pickTime({
          title: 'وقت المهمة', value: t.time || '09:00', onPick: function (v) {
            t.time = v;
            timeBtn.setValue(U.fmtTime(v), U.fmtTime(v));
          }
        });
      });
      if (!t.time) timeBtn.setValue('', 'مفيش وقت');

      var priorityBtn = P.fieldButton(U.PRIORITY[t.priority].label, 'الأولوية', function () {
        P.pickList({
          title: 'الأولوية', value: t.priority,
          options: ['high', 'medium', 'low'].map(function (k) { return { value: k, label: U.PRIORITY[k].label }; }),
          onPick: function (v) { t.priority = v; priorityBtn.setValue(U.PRIORITY[v].label, U.PRIORITY[v].label); }
        });
      });

      var categoryBtn = P.fieldButton(U.CATEGORY[t.category].label, 'التصنيف', function () {
        P.pickList({
          title: 'التصنيف', value: t.category, options: categoryOpts(),
          onPick: function (v) { t.category = v; categoryBtn.setValue(U.CATEGORY[v].label, U.CATEGORY[v].label); }
        });
      });

      var subjectBtn = P.fieldButton(t.subjectId ? (subjects.filter(function (s) { return s.id === t.subjectId; })[0] || {}).name || '' : '', 'بدون مادة', function () {
        P.pickList({
          title: 'المادة', value: t.subjectId || '',
          options: [{ value: '', label: 'بدون مادة' }].concat(subjects.map(function (s) { return { value: s.id, label: s.name }; })),
          onPick: function (v) {
            t.subjectId = v;
            var nm = (subjects.filter(function (s) { return s.id === v; })[0] || {}).name || '';
            subjectBtn.setValue(nm, nm || 'بدون مادة');
          }
        });
      });

      var repeatBtn = P.fieldButton(t.repeat === 'daily' ? 'كل يوم' : (t.repeat === 'weekly' ? 'كل أسبوع' : 'مش متكررة'), 'التكرار', function () {
        P.pickList({
          title: 'التكرار', value: t.repeat || 'none',
          options: [
            { value: 'none', label: 'مش متكررة' },
            { value: 'daily', label: 'كل يوم' },
            { value: 'weekly', label: 'كل أسبوع' }
          ],
          onPick: function (v) {
            t.repeat = v;
            repeatBtn.setValue(v === 'daily' ? 'كل يوم' : (v === 'weekly' ? 'كل أسبوع' : 'مش متكررة'),
              v === 'daily' ? 'كل يوم' : (v === 'weekly' ? 'كل أسبوع' : 'مش متكررة'));
          }
        });
      });

      var remind = el('input', { type: 'checkbox', checked: t.remind !== false });
      var remindStep = P.stepper({
        value: t.remindMinutes || S.settings().reminderMinutes,
        min: 0, max: 240, step: 5
      });

      var save = function () {
        var v = title.value.trim();
        if (!v) { U.toast('اكتب اسم المهمة', 'err'); title.focus(); return; }
        var payload = {
          title: v,
          description: desc.value.trim(),
          date: t.date || '',
          time: t.time || '',
          priority: t.priority,
          category: t.category,
          subjectId: t.subjectId || '',
          repeat: t.repeat,
          remind: remind.checked,
          remindMinutes: Number(remindStep.getValue()) || 0,
          remindedOn: editing ? (task.remindedOn || '') : ''
        };
        if (editing) S.update('tasks', t.id, payload);
        else S.add('tasks', payload);
        close();
        U.toast(editing ? 'اتعدلت' : 'اتضافت', 'ok');
        global.MyDay.render();
      };

      return el('div', {}, [
        el('div', { class: 'field' }, [el('label', { text: 'المهمة' }), title]),
        el('div', { class: 'field' }, [el('label', { text: 'الوصف' }), desc]),
        el('div', { class: 'grid-2' }, [
          el('div', { class: 'field' }, [el('label', { text: 'التاريخ' }), dateBtn]),
          el('div', { class: 'field' }, [el('label', { text: 'الوقت' }), timeBtn])
        ]),
        el('div', { class: 'grid-2' }, [
          el('div', { class: 'field' }, [el('label', { text: 'الأولوية' }), priorityBtn]),
          el('div', { class: 'field' }, [el('label', { text: 'التصنيف' }), categoryBtn])
        ]),
        el('div', { class: 'field' }, [el('label', { text: 'المادة (اختياري)' }), subjectBtn]),
        el('div', { class: 'field' }, [el('label', { text: 'التكرار' }), repeatBtn]),
        el('div', { class: 'field row between' }, [
          el('label', { class: 'switch', style: 'margin:0' }, [remind, el('span', { text: 'تذكير قبل الميعاد' })]),
          el('div', { class: 'row gap' }, [remindStep, el('span', { class: 'small muted', text: 'دقيقة' })])
        ]),
        el('div', { class: 'row gap end mt' }, [
          el('button', { class: 'btn ghost', text: 'إلغاء', onclick: close }),
          el('button', { class: 'btn primary', text: editing ? 'حفظ' : 'أضف', onclick: save })
        ])
      ]);
    });
  }

  function render() {
    var today = todayISO();

    var priorityFilter = P.fieldButton(labelOf(PRIORITY_OPTS, filters.priority), 'كل الأولويات', function () {
      P.pickList({
        title: 'فلتر الأولوية', value: filters.priority, options: PRIORITY_OPTS,
        onPick: function (v) { filters.priority = v; global.MyDay.render(); }
      });
    });

    var catOpts = [{ value: 'all', label: 'كل التصنيفات' }].concat(categoryOpts());
    var categoryFilter = P.fieldButton(labelOf(catOpts, filters.category), 'كل التصنيفات', function () {
      P.pickList({
        title: 'فلتر التصنيف', value: filters.category, options: catOpts,
        onPick: function (v) { filters.category = v; global.MyDay.render(); }
      });
    });

    var dateFilter = P.fieldButton(labelOf(DATE_OPTS, filters.date), 'كل التواريخ', function () {
      P.pickList({
        title: 'فلتر التاريخ', value: filters.date, options: DATE_OPTS,
        onPick: function (v) { filters.date = v; global.MyDay.render(); }
      });
    });

    var root = el('div', {}, [
      el('div', { class: 'row between' }, [
        el('h1', { text: 'المهام' }),
        el('button', { class: 'btn primary small', onclick: function () { openTaskForm(); } }, [el('span', { html: icon('plus') }), el('span', { text: 'مهمة' })])
      ]),
      el('div', { class: 'search-box mt' }, [
        el('span', { html: icon('search') }),
        el('input', {
          type: 'text', placeholder: 'ابحث في المهام', value: filters.q,
          oninput: function (e) { filters.q = e.target.value; refreshList(); }
        })
      ]),
      el('div', { class: 'filters' }, [
        priorityFilter,
        categoryFilter,
        dateFilter,
        el('button', {
          class: 'btn ghost small', onclick: function () {
            filters = { q: '', priority: 'all', category: 'all', date: 'all' };
            global.MyDay.render();
          }
        }, [el('span', { html: icon('reset') }), el('span', { text: 'مسح الفلاتر' })])
      ]),
      el('div', { id: 'task-list' })
    ]);

    var list = root.querySelector('#task-list');
    function paint() {
      var all = S.list('tasks');
      var visible = sortTasks(all.filter(matches));
      var overdue = sortTasks(all.filter(function (t) { return !t.done && t.date && t.date < today; }));
      U.clear(list);
      if (overdue.length && filters.date !== 'overdue') {
        list.appendChild(el('div', { class: 'section-head' }, [el('h2', { class: 'overdue-head' }, [el('span', { html: icon('clock') }), el('span', { text: 'متأخرة (' + overdue.length + ')' })])]));
        overdue.slice(0, 5).forEach(function (t) { list.appendChild(taskRow(t)); });
      }
      list.appendChild(el('div', { class: 'section-head' }, [el('h2', {}, [el('span', { html: icon('tasks') }), el('span', { text: 'المهام (' + visible.length + ')' })])]));
      if (!visible.length) {
        list.appendChild(U.emptyState('مفيش مهام هنا', 'اضغط + وضيف أول مهمة', 'tasks'));
      } else {
        visible.forEach(function (t) { list.appendChild(taskRow(t)); });
      }
    }
    function refreshList() { paint(); }
    paint();
    return root;
  }

  global.MyDay.views = global.MyDay.views || {};
  global.MyDay.views.tasks = { render: render, openTaskForm: openTaskForm, toggleTask: toggleTask, addDays: addDays };
})(window);
