/* MyDay - Settings */
(function (global) {
  'use strict';
  var S = global.MyDay.Store, U = global.MyDay.ui, P = global.MyDay.picker;
  var el = U.el, icon = U.icon;

  function downloadBackup() {
    var data = S.exportJSON();
    var blob = new Blob([data], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = el('a', { href: url, download: 'myday-backup-' + global.MyDay.todayISO() + '.json' });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    U.toast('اتنزل ملف النسخة الاحتياطية', 'ok');
  }

  function importBackup() {
    var input = el('input', { type: 'file', accept: '.json,application/json', style: 'display:none' });
    document.body.appendChild(input);
    input.addEventListener('change', function () {
      var f = input.files && input.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          S.importJSON(String(reader.result));
          U.toast('اترجعت النسخة الاحتياطية', 'ok');
          global.MyDay.applyTheme();
          global.MyDay.render();
        } catch (e) {
          U.toast('الملف مش صالح', 'err');
        }
        input.remove();
      };
      reader.readAsText(f);
    });
    input.click();
  }

  function render() {
    var s = S.settings();
    var stats = {
      tasks: S.list('tasks').length,
      subjects: S.list('subjects').length,
      lectures: S.list('topics').length,
      habits: S.list('habits').length,
      sessions: S.list('sessions').length
    };

    var nameInput = el('input', { type: 'text', value: s.name || '', placeholder: 'اسمك' });
    nameInput.addEventListener('change', function () {
      S.settings({ name: nameInput.value.trim() });
      U.toast('اتحفظ', 'ok');
      global.MyDay.render();
    });

    var themeSeg = el('div', { class: 'seg' }, [
      el('button', { class: s.theme === 'dark' ? 'on' : '', text: 'ليلي', onclick: function () { S.settings({ theme: 'dark' }); global.MyDay.applyTheme(); global.MyDay.render(); } }),
      el('button', { class: s.theme === 'light' ? 'on' : '', text: 'نهاري', onclick: function () { S.settings({ theme: 'light' }); global.MyDay.applyTheme(); global.MyDay.render(); } })
    ]);

    var remindStep = P.stepper({
      value: s.reminderMinutes, min: 0, max: 240, step: 5,
      onChange: function (v) { S.settings({ reminderMinutes: v }); }
    });

    function savePomodoro() {
      S.settings({
        pomodoro: {
          study: pomStudy.getValue(),
          break: pomBreak.getValue(),
          longBreak: pomLong.getValue(),
          rounds: pomRounds.getValue()
        }
      });
    }
    var pomStudy = P.stepper({ value: s.pomodoro.study, min: 5, max: 90, step: 5, onChange: savePomodoro });
    var pomBreak = P.stepper({ value: s.pomodoro.break, min: 1, max: 30, step: 1, onChange: savePomodoro });
    var pomLong = P.stepper({ value: s.pomodoro.longBreak, min: 5, max: 60, step: 5, onChange: savePomodoro });
    var pomRounds = P.stepper({ value: s.pomodoro.rounds, min: 2, max: 8, step: 1, onChange: savePomodoro });

    var notifyBtn = el('button', {
      class: 'btn small', onclick: function () {
        if (!('Notification' in window)) { U.toast('المتصفح مش بيدعم الإشعارات', 'err'); return; }
        Notification.requestPermission().then(function (p) {
          S.settings({ notifications: p === 'granted' });
          U.toast(p === 'granted' ? 'الإشعارات اتفعّلت' : 'الإشعارات مرفوضة', p === 'granted' ? 'ok' : 'err');
          global.MyDay.render();
        });
      }
    }, [el('span', { html: icon('bell') }), el('span', { text: s.notifications ? 'الإشعارات مفعّلة' : 'فعّل الإشعارات' })]);

    return el('div', {}, [
      el('h1', { text: 'الإعدادات' }),
      el('div', { class: 'card mt' }, [
        el('h2', {}, [el('span', { html: icon('settings') }), el('span', { text: ' البيانات' })]),
        el('div', { class: 'field' }, [el('label', { text: 'اسمك (يظهر في الترحيب)' }), nameInput]),
        el('div', { class: 'field' }, [el('label', { text: 'الوضع' }), themeSeg]),
        el('div', { class: 'field' }, [el('label', { text: 'التذكير الافتراضي قبل المهمة (دقيقة)' }), remindStep]),
        el('div', { class: 'field' }, [el('label', { text: 'الإشعارات' }), notifyBtn])
      ]),
      el('div', { class: 'card' }, [
        el('h2', {}, [el('span', { html: icon('focus') }), el('span', { text: ' Pomodoro' })]),
        el('div', { class: 'grid-2 mt' }, [
          el('div', { class: 'field' }, [el('label', { text: 'مدة المذاكرة (دقيقة)' }), pomStudy]),
          el('div', { class: 'field' }, [el('label', { text: 'الراحة (دقيقة)' }), pomBreak])
        ]),
        el('div', { class: 'grid-2' }, [
          el('div', { class: 'field' }, [el('label', { text: 'الراحة الطويلة' }), pomLong]),
          el('div', { class: 'field' }, [el('label', { text: 'عدد الجلسات قبل الراحة الطويلة' }), pomRounds])
        ])
      ]),
      el('div', { class: 'card' }, [
        el('h2', {}, [el('span', { html: icon('download') }), el('span', { text: ' النسخ الاحتياطي' })]),
        el('p', { class: 'small muted', text: 'البيانات محفوظة على الجهاز. نزّل نسخة احتياطية عشان تنقلها لجهاز تاني أو ترجعها بعدين.' }),
        el('div', { class: 'row gap wrap mt' }, [
          el('button', { class: 'btn primary small', onclick: downloadBackup }, [el('span', { html: icon('download') }), el('span', { text: 'نزّل نسخة' })]),
          el('button', { class: 'btn small', onclick: importBackup }, [el('span', { html: icon('upload') }), el('span', { text: 'استرجع نسخة' })])
        ]),
        el('div', { class: 'kv mt' }, [el('span', { class: 'k', text: 'المهام' }), el('span', { class: 'v', text: String(stats.tasks) })]),
        el('div', { class: 'kv' }, [el('span', { class: 'k', text: 'المواد' }), el('span', { class: 'v', text: String(stats.subjects) })]),
        el('div', { class: 'kv' }, [el('span', { class: 'k', text: 'المحاضرات' }), el('span', { class: 'v', text: String(stats.lectures) })]),
        el('div', { class: 'kv' }, [el('span', { class: 'k', text: 'العادات' }), el('span', { class: 'v', text: String(stats.habits) })]),
        el('div', { class: 'kv' }, [el('span', { class: 'k', text: 'جلسات التركيز' }), el('span', { class: 'v', text: String(stats.sessions) })])
      ]),
      el('div', { class: 'card' }, [
        el('h2', {}, [el('span', { html: icon('trash') }), el('span', { text: ' إعادة ضبط' })]),
        el('p', { class: 'small muted', text: 'هيمسح كل المهام والمواد والعادات من الجهاز. اعمل نسخة احتياطية الأول.' }),
        el('button', {
          class: 'btn danger small mt', text: 'امسح كل البيانات', onclick: function () {
            U.confirm('إعادة ضبط', 'كل البيانات هتتمسح من الجهاز. متأكد؟', 'امسح').then(function (ok) {
              if (!ok) return;
              S.reset();
              U.toast('اتمسحت', 'ok');
              global.MyDay.render();
            });
          }
        })
      ]),
      el('p', { class: 'small muted center mt', text: 'MyDay - Smart Planner · البيانات محفوظة على جهازك' })
    ]);
  }

  global.MyDay.views = global.MyDay.views || {};
  global.MyDay.views.settings = { render: render, downloadBackup: downloadBackup, importBackup: importBackup };
})(window);
