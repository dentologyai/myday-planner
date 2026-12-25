/* MyDay - Tasks view */
(function (global) {
  'use strict';
  var S = global.MyDay.Store, U = global.MyDay.ui;
  var el = U.el, icon = U.icon;

  var filters = {
    q: '',
    priority: 'all',
    category: 'all',
    date: 'all' /* all | today | week | overdue | custom */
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
    if (filters.date === 'custom' && filters.customDate && t.date !== filters.customDate) return false;
    return true;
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
      var date = el('input', { type: 'date', value: t.date || '' });
      var time = el('input', { type: 'time', value: t.time || '' });
      var priority = el('select', {}, ['high', 'medium', 'low'].map(function (k) {
        return el('option', { value: k, text: U.PRIORITY[k].label, selected: t.priority === k });
      }));
      var category = el('select', {}, Object.keys(U.CATEGORY).map(function (k) {
        return el('option', { value: k, text: U.CATEGORY[k].label, selected: t.category === k });
      }));
      var subject = el('select', {}, [el('option', { value: '', text: 'بدون مادة' })].concat(subjects.map(function (s) {
        return el('option', { value: s.id, text: s.name, selected: t.subjectId === s.id });
      })));
      var repeat = el('select', {}, [
        el('option', { value: 'none', text: 'مش متكررة', selected: t.repeat === 'none' }),
        el('option', { value: 'daily', text: 'كل يوم', selected: t.repeat === 'daily' }),
        el('option', { value: 'weekly', text: 'كل أسبوع', selected: t.repeat === 'weekly' })
      ]);
      var remind = el('input', { type: 'checkbox', checked: t.remind !== false });
      var remindMin = el('input', { type: 'number', min: '0', max: '240', value: t.remindMinutes || S.settings().reminderMinutes });

      var save = function () {
        var v = title.value.trim();
        if (!v) { U.toast('اكتب اسم المهمة', 'err'); title.focus(); return; }
        var payload = {
          title: v,
          description: desc.value.trim(),
          date: date.value || '',
          time: time.value || '',
          priority: priority.value,
          category: category.value,
          subjectId: subject.value,
          repeat: repeat.value,
          remind: remind.checked,
          remindMinutes: Number(remindMin.value) || 0,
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
          el('div', { class: 'field' }, [el('label', { text: 'التاريخ' }), date]),
          el('div', { class: 'field' }, [el('label', { text: 'الوقت' }), time])
        ]),
        el('div', { class: 'grid-2' }, [
          el('div', { class: 'field' }, [el('label', { text: 'الأولوية' }), priority]),
          el('div', { class: 'field' }, [el('label', { text: 'التصنيف' }), category])
        ]),
        el('div', { class: 'field' }, [el('label', { text: 'المادة (اختياري)' }), subject]),
        el('div', { class: 'field' }, [el('label', { text: 'التكرار' }), repeat]),
        el('div', { class: 'field row between' }, [
          el('label', { class: 'switch', style: 'margin:0' }, [remind, el('span', { text: 'تذكير قبل الميعاد' })]),
          el('div', { class: 'row gap' }, [remindMin, el('span', { class: 'small muted', text: 'دقيقة' })])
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
        el('select', { onchange: function (e) { filters.priority = e.target.value; refreshList(); } }, [
          el('option', { value: 'all', text: 'كل الأولويات', selected: filters.priority === 'all' }),
          el('option', { value: 'high', text: 'عالية', selected: filters.priority === 'high' }),
          el('option', { value: 'medium', text: 'متوسطة', selected: filters.priority === 'medium' }),
          el('option', { value: 'low', text: 'منخفضة', selected: filters.priority === 'low' })
        ]),
        el('select', { onchange: function (e) { filters.category = e.target.value; refreshList(); } }, [
          el('option', { value: 'all', text: 'كل التصنيفات', selected: filters.category === 'all' })
        ].concat(Object.keys(U.CATEGORY).map(function (k) {
          return el('option', { value: k, text: U.CATEGORY[k].label, selected: filters.category === k });
        }))),
        el('select', { onchange: function (e) { filters.date = e.target.value; refreshList(); } }, [
          el('option', { value: 'all', text: 'كل التواريخ', selected: filters.date === 'all' }),
          el('option', { value: 'today', text: 'النهاردة', selected: filters.date === 'today' }),
          el('option', { value: 'week', text: 'الأسبوع ده', selected: filters.date === 'week' }),
          el('option', { value: 'overdue', text: 'متأخرة', selected: filters.date === 'overdue' })
        ]),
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
