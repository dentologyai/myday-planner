/* MyDay - Study planner view (dental subjects -> lectures -> parts) */
(function (global) {
  'use strict';
  var S = global.MyDay.Store, U = global.MyDay.ui;
  var el = U.el, icon = U.icon;

  var openSubjects = {}; /* subjectId -> bool */

  function lecturesOf(subjectId) {
    return S.list('topics').filter(function (t) { return t.subjectId === subjectId; });
  }

  function subjectProgress(subjectId) {
    var ls = lecturesOf(subjectId);
    if (!ls.length) return { done: 0, total: 0, pct: 0 };
    var done = ls.filter(function (l) { return l.status === 'done'; }).length;
    return { done: done, total: ls.length, pct: Math.round((done / ls.length) * 100) };
  }

  function addSubject() {
    U.modal('مادة جديدة', function (close) {
      var name = el('input', { type: 'text', placeholder: 'اسم المادة بالإنجليزي (مثال: Pathology)' });
      var nameAr = el('input', { type: 'text', placeholder: 'الاسم بالعربي (اختياري)' });
      var exam = el('input', { type: 'date' });
      var color = el('input', { type: 'color', value: '#2fd4c4', style: 'height:42px;padding:4px' });
      return el('div', {}, [
        el('div', { class: 'field' }, [el('label', { text: 'اسم المادة' }), name]),
        el('div', { class: 'field' }, [el('label', { text: 'بالعربي' }), nameAr]),
        el('div', { class: 'grid-2' }, [
          el('div', { class: 'field' }, [el('label', { text: 'تاريخ الامتحان' }), exam]),
          el('div', { class: 'field' }, [el('label', { text: 'اللون' }), color])
        ]),
        el('div', { class: 'row gap end mt' }, [
          el('button', { class: 'btn ghost', text: 'إلغاء', onclick: close }),
          el('button', {
            class: 'btn primary', text: 'أضف', onclick: function () {
              var v = name.value.trim();
              if (!v) { U.toast('اكتب اسم المادة', 'err'); return; }
              S.add('subjects', { name: v, nameAr: nameAr.value.trim(), examDate: exam.value || '', color: color.value });
              close(); U.toast('اتضافت', 'ok'); global.MyDay.render();
            }
          })
        ])
      ]);
    });
  }

  function editSubject(sub) {
    U.modal('تعديل مادة', function (close) {
      var name = el('input', { type: 'text', value: sub.name });
      var nameAr = el('input', { type: 'text', value: sub.nameAr || '' });
      var exam = el('input', { type: 'date', value: sub.examDate || '' });
      var color = el('input', { type: 'color', value: sub.color || '#2fd4c4', style: 'height:42px;padding:4px' });
      return el('div', {}, [
        el('div', { class: 'field' }, [el('label', { text: 'اسم المادة' }), name]),
        el('div', { class: 'field' }, [el('label', { text: 'بالعربي' }), nameAr]),
        el('div', { class: 'grid-2' }, [
          el('div', { class: 'field' }, [el('label', { text: 'تاريخ الامتحان' }), exam]),
          el('div', { class: 'field' }, [el('label', { text: 'اللون' }), color])
        ]),
        el('div', { class: 'row gap end mt' }, [
          el('button', {
            class: 'btn danger', text: 'احذف المادة', onclick: function () {
              U.confirm('حذف مادة', 'هتتشال المادة وكل محاضراتها. متأكد؟', 'احذف').then(function (ok) {
                if (!ok) return;
                S.list('topics').filter(function (t) { return t.subjectId === sub.id; }).forEach(function (t) { S.remove('topics', t.id); });
                S.remove('subjects', sub.id);
                close(); U.toast('اتشالت', 'ok'); global.MyDay.render();
              });
            }
          }),
          el('span', { class: 'grow' }),
          el('button', { class: 'btn ghost', text: 'إلغاء', onclick: close }),
          el('button', {
            class: 'btn primary', text: 'حفظ', onclick: function () {
              S.update('subjects', sub.id, {
                name: name.value.trim() || sub.name,
                nameAr: nameAr.value.trim(),
                examDate: exam.value || '',
                color: color.value
              });
              close(); U.toast('اتحفظت', 'ok'); global.MyDay.render();
            }
          })
        ])
      ]);
    });
  }

  function lectureForm(sub, lecture) {
    var editing = !!lecture;
    var l = lecture || { title: '', number: lecturesOf(sub.id).length + 1, date: '', status: 'not', notes: '', parts: [] };
    U.modal(editing ? 'تعديل محاضرة' : 'محاضرة جديدة', function (close) {
      var title = el('input', { type: 'text', placeholder: 'اسم المحاضرة أو الشابتر', value: l.title });
      var num = el('input', { type: 'number', min: '1', value: l.number || 1 });
      var date = el('input', { type: 'date', value: l.date || '' });
      var status = el('select', {}, Object.keys(U.STATUS).map(function (k) {
        return el('option', { value: k, text: U.STATUS[k].label, selected: l.status === k });
      }));
      var notes = el('textarea', { placeholder: 'ملاحظات المحاضرة' });
      notes.value = l.notes || '';
      var partsBox = el('div', { class: 'parts' });
      var parts = (l.parts || []).slice();
      function paintParts() {
        U.clear(partsBox);
        parts.forEach(function (p, i) {
          partsBox.appendChild(el('span', { class: 'part' + (p.done ? ' on' : '') }, [
            el('span', { text: (i + 1) + '. ' + p.title + ' ' }),
            el('button', {
              class: 'icon-btn', style: 'width:20px;height:20px;border:0;background:none',
              'aria-label': 'حذف الجزء', html: icon('close'),
              onclick: function () { parts.splice(i, 1); paintParts(); }
            })
          ]));
        });
        if (!parts.length) partsBox.appendChild(el('span', { class: 'small muted', text: 'مفيش أجزاء — ضيف أجزاء لو المحاضرة طويلة' }));
      }
      paintParts();
      var partInput = el('input', { type: 'text', placeholder: 'اسم الجزء (مثال: الجزء الأول)' });
      var addPart = function () {
        var v = partInput.value.trim();
        if (!v) return;
        parts.push({ id: global.MyDay.uid('part'), title: v, done: false });
        partInput.value = '';
        paintParts();
      };

      return el('div', {}, [
        el('div', { class: 'grid-2' }, [
          el('div', { class: 'field' }, [el('label', { text: 'المحاضرة' }), title]),
          el('div', { class: 'field' }, [el('label', { text: 'رقمها' }), num])
        ]),
        el('div', { class: 'grid-2' }, [
          el('div', { class: 'field' }, [el('label', { text: 'تاريخ المذاكرة' }), date]),
          el('div', { class: 'field' }, [el('label', { text: 'الحالة' }), status])
        ]),
        el('div', { class: 'field' }, [
          el('label', { text: 'تقسيم المحاضرة لأجزاء' }),
          el('div', { class: 'row gap' }, [partInput, el('button', { class: 'btn small', text: 'ضيف', onclick: addPart })]),
          partsBox
        ]),
        el('div', { class: 'field' }, [el('label', { text: 'ملاحظات' }), notes]),
        el('div', { class: 'row gap end mt' }, [
          el('button', { class: 'btn ghost', text: 'إلغاء', onclick: close }),
          el('button', {
            class: 'btn primary', text: editing ? 'حفظ' : 'أضف', onclick: function () {
              var v = title.value.trim();
              if (!v) { U.toast('اكتب اسم المحاضرة', 'err'); return; }
              var payload = {
                subjectId: sub.id, title: v, number: Number(num.value) || 1,
                date: date.value || '', status: status.value, notes: notes.value.trim(), parts: parts
              };
              if (editing) S.update('topics', l.id, payload);
              else S.add('topics', payload);
              close(); U.toast(editing ? 'اتحفظت' : 'اتضافت', 'ok'); global.MyDay.render();
            }
          })
        ])
      ]);
    });
  }

  function lectureCard(sub, lec) {
    var st = U.STATUS[lec.status] || U.STATUS.not;
    var partsDone = (lec.parts || []).filter(function (p) { return p.done; }).length;
    var card = el('div', { class: 'lecture' }, [
      el('div', { class: 'l-top' }, [
        el('div', { class: 'row gap' }, [
          el('span', { class: 'small muted', text: '#' + (lec.number || '') }),
          el('b', { text: lec.title })
        ]),
        el('div', { class: 'row gap' }, [
          el('button', {
            class: 'pill ' + st.cls, text: st.label,
            onclick: function () {
              var order = ['not', 'progress', 'done'];
              var next = order[(order.indexOf(lec.status) + 1) % 3];
              S.update('topics', lec.id, { status: next });
              global.MyDay.render();
            }
          }),
          el('button', { class: 'icon-btn', 'aria-label': 'تعديل', html: icon('edit'), onclick: function () { lectureForm(sub, lec); } }),
          el('button', {
            class: 'icon-btn', 'aria-label': 'حذف', html: icon('trash'), onclick: function () {
              U.confirm('حذف محاضرة', 'هتتشال المحاضرة وملاحظاتها. متأكد؟', 'احذف').then(function (ok) {
                if (!ok) return; S.remove('topics', lec.id); global.MyDay.render();
              });
            }
          })
        ])
      ]),
      el('div', { class: 't-meta' }, [
        lec.date ? el('span', { class: 'pill' }, [el('span', { html: icon('calendar') }), el('span', { text: U.fmtDateShort(lec.date) })]) : null,
        (lec.parts && lec.parts.length) ? el('span', { class: 'pill' }, [el('span', { html: icon('study') }), el('span', { text: partsDone + '/' + lec.parts.length + ' أجزاء' })]) : null
      ]),
      lec.notes ? el('div', { class: 't-desc', text: lec.notes }) : null,
      (lec.parts && lec.parts.length) ? el('div', { class: 'parts' }, lec.parts.map(function (p) {
        return el('button', {
          class: 'part' + (p.done ? ' on' : ''), text: p.title,
          onclick: function () {
            var parts = lec.parts.map(function (x) { return x.id === p.id ? Object.assign({}, x, { done: !x.done }) : x; });
            var allDone = parts.every(function (x) { return x.done; });
            var anyDone = parts.some(function (x) { return x.done; });
            S.update('topics', lec.id, {
              parts: parts,
              status: allDone ? 'done' : (anyDone ? 'progress' : 'not')
            });
            global.MyDay.render();
          }
        });
      })) : null
    ]);
    return card;
  }

  function subjectCard(sub) {
    var p = subjectProgress(sub.id);
    var ls = lecturesOf(sub.id).sort(function (a, b) { return (a.number || 0) - (b.number || 0); });
    var open = openSubjects[sub.id] !== false && ls.length > 0 ? true : !!openSubjects[sub.id];
    var body = el('div', { class: open ? '' : 'hidden' }, [
      ls.map(function (l) { return lectureCard(sub, l); }),
      el('button', {
        class: 'btn small mt', onclick: function () { lectureForm(sub); }
      }, [el('span', { html: icon('plus') }), el('span', { text: 'محاضرة' })])
    ]);
    var head = el('div', { class: 'subject-top' }, [
      el('span', { class: 'subject-dot', style: 'background:' + (sub.color || '#2fd4c4') }),
      el('div', { class: 'grow' }, [
        el('div', { class: 'row between' }, [
          el('b', { text: sub.name }),
          el('span', { class: 'small muted', text: p.total ? p.done + '/' + p.total : 'مفيش محاضرات' })
        ]),
        sub.nameAr ? el('div', { class: 'small muted', text: sub.nameAr }) : null,
        el('div', { class: 'mt-s' }, [U.progressBar(p.done, p.total || 1)]),
        el('div', { class: 't-meta' }, [
          sub.examDate ? el('span', { class: 'pill' + (sub.examDate < global.MyDay.todayISO() ? ' danger-pill' : '') }, [
            el('span', { html: icon('target') }),
            el('span', { text: 'امتحان: ' + U.fmtDateShort(sub.examDate) })
          ]) : el('span', { class: 'pill', text: 'مفيش تاريخ امتحان' }),
          el('span', { class: 'pill', text: p.pct + '%' })
        ])
      ]),
      el('div', { class: 't-actions' }, [
        el('button', { class: 'icon-btn', 'aria-label': 'تعديل', html: icon('edit'), onclick: function (e) { e.stopPropagation(); editSubject(sub); } }),
        el('button', {
          class: 'icon-btn', 'aria-label': 'فتح', html: icon('chevron'),
          onclick: function () { openSubjects[sub.id] = body.classList.contains('hidden'); global.MyDay.render(); }
        })
      ])
    ]);
    return el('div', { class: 'subject-card' }, [head, body]);
  }

  function render() {
    var subjects = S.list('subjects');
    var totalLectures = S.list('topics').length;
    var doneLectures = S.list('topics').filter(function (t) { return t.status === 'done'; }).length;

    return el('div', {}, [
      el('div', { class: 'row between' }, [
        el('h1', { text: 'خطة المذاكرة' }),
        el('button', { class: 'btn primary small', onclick: addSubject }, [el('span', { html: icon('plus') }), el('span', { text: 'مادة' })])
      ]),
      el('div', { class: 'card mt' }, [
        el('div', { class: 'row between' }, [
          el('span', { class: 'small muted', text: 'تقدم المنهج كله' }),
          el('b', { text: 'خلصت ' + doneLectures + ' من ' + totalLectures })
        ]),
        el('div', { class: 'mt-s' }, [U.progressBar(doneLectures, totalLectures || 1)]),
        el('div', { class: 'small muted mt-s', text: subjects.length + ' مواد · ' + totalLectures + ' محاضرة' })
      ]),
      el('div', { class: 'section-head' }, [el('h2', {}, [el('span', { html: icon('study') }), el('span', { text: 'المواد' })])]),
      subjects.length ? el('div', {}, subjects.map(subjectCard)) : U.emptyState('مفيش مواد', 'ضيف أول مادة من زر +', 'study')
    ]);
  }

  global.MyDay.views = global.MyDay.views || {};
  global.MyDay.views.study = { render: render, subjectProgress: subjectProgress, lecturesOf: lecturesOf };
})(window);
