/* MyDay - Dashboard */
(function (global) {
  'use strict';
  var S = global.MyDay.Store, U = global.MyDay.ui;
  var el = U.el, icon = U.icon;

  var QUOTES = [
    'النجاح مش بيجي من اللي بتعمله لما تكون مبسوط، بيجي من اللي بتعمله لما تكون تعبان.',
    'كل محاضرة بتخلصها النهاردة هي درجة أقل قلقًا في الامتحان.',
    'مش لازم تكون كامل، لازم تكون ماشي.',
    'اللي بتأجله النهاردة هيحمله عليك بكرة.',
    'خطوة صغيرة كل يوم أقوى من خطوة كبيرة كل شهر.',
    'المذاكرة المنتظمة بتغلب المذاكرة الطويلة.',
    'ابدأ بأصعب حاجة، والباقي هيبان سهل.',
    'مفيش وقت مثالي، فيه وقت بتبدأ فيه.',
    'اللي اتعلمته النهاردة مش هيتشال منك.',
    'رتب يومك، مش بس مهامك.',
    'التركيز نص ساعة أحسن من ٣ ساعات متفرقة.',
    'الامتحان بيختبر اللي ذاكرته، مش اللي كنت ناوي تذاكره.',
    'خلّي كل يوم يقرّبك خطوة، حتى لو صغيرة.',
    'الجهد اللي مش باين هو اللي بيفرق.',
    'الإنجاز إحساس بيكبر كل مرة تخلص فيها حاجة.',
    'ابدأ، والحماس هييجي بعد ما تبدأ.',
    'اللي بيتذاكر بانتظام مش بيحتاج معجزات.',
    'ركّز على اللي في إيدك دلوقتي.',
    'كل مهمة بتخلصها بتفضّي دماغك للحاجة اللي بعدها.',
    'يومك قرارك، ابدأ بأهم حاجة.'
  ];

  function dayOfYear(d) {
    var start = new Date(d.getFullYear(), 0, 0);
    return Math.floor((d - start) / 86400000);
  }

  function quoteOfDay() {
    var today = global.MyDay.todayISO();
    var meta = S.state.meta || {};
    if (meta.lastQuoteDate === today && typeof meta.lastQuoteIndex === 'number') {
      return QUOTES[meta.lastQuoteIndex % QUOTES.length];
    }
    var idx = dayOfYear(new Date()) % QUOTES.length;
    S.state.meta.lastQuoteDate = today;
    S.state.meta.lastQuoteIndex = idx;
    S.save();
    return QUOTES[idx];
  }

  function greeting() {
    var h = new Date().getHours();
    if (h < 12) return 'صباح الخير';
    if (h < 17) return 'نهارك سعيد';
    return 'مساء الخير';
  }

  function topTasks(today) {
    var pr = { high: 0, medium: 1, low: 2 };
    return S.list('tasks')
      .filter(function (t) { return !t.done && t.date === today; })
      .sort(function (a, b) {
        var ta = a.time || '99:99', tb = b.time || '99:99';
        if (ta !== tb) return ta < tb ? -1 : 1;
        return (pr[a.priority] || 1) - (pr[b.priority] || 1);
      })
      .slice(0, 3);
  }

  function render() {
    var today = global.MyDay.todayISO();
    var name = S.settings().name || '';
    var tasks = S.list('tasks');
    var dueToday = tasks.filter(function (t) { return t.date === today; });
    var doneToday = dueToday.filter(function (t) { return t.done; }).length;
    var remaining = dueToday.length - doneToday;
    var overdue = tasks.filter(function (t) { return !t.done && t.date && t.date < today; }).length;
    var lecturesToday = S.list('topics').filter(function (t) { return t.date === today; });
    var top = topTasks(today);
    var pct = dueToday.length ? Math.round((doneToday / dueToday.length) * 100) : 0;
    var now = new Date();

    var hero = el('div', { class: 'hero' }, [
      el('div', { class: 'date-line', text: U.AR_DAYS[now.getDay()] + ' · ' + now.getDate() + ' ' + U.AR_MONTHS[now.getMonth()] + ' ' + now.getFullYear() }),
      el('h1', { text: greeting() + (name ? ' يا ' + name : '') }),
      !name ? el('button', {
        class: 'btn ghost small mt-s', text: 'اكتب اسمك عشان الترحيب يبقى باسمك',
        onclick: function () { global.MyDay.go('settings'); }
      }) : null,
      el('p', { class: 'muted small', style: 'margin:6px 0 0' , text: dueToday.length ? (dueToday.length === 1 ? 'عندك مهمة واحدة النهاردة' : 'عندك ' + dueToday.length + ' مهام النهاردة') : 'مفيش مهام مستحقة النهاردة' }),
      el('div', { class: 'stat-grid' }, [
        el('div', { class: 'stat' }, [el('div', { class: 'n', text: String(dueToday.length) }), el('div', { class: 'l', text: 'مهام النهاردة' })]),
        el('div', { class: 'stat' }, [el('div', { class: 'n', style: 'color:var(--green)', text: String(doneToday) }), el('div', { class: 'l', text: 'خلصت' })]),
        el('div', { class: 'stat' }, [el('div', { class: 'n', style: 'color:var(--amber)', text: String(remaining) }), el('div', { class: 'l', text: 'فاضل' })])
      ]),
      el('div', { class: 'mt' }, [
        el('div', { class: 'row between small muted' }, [
          el('span', { text: 'تقدم اليوم' }),
          el('span', { text: pct + '%' })
        ]),
        el('div', { class: 'mt-s' }, [U.progressBar(doneToday, dueToday.length || 1)])
      ]),
      overdue ? el('button', {
        class: 'pill danger-pill mt', text: overdue + ' مهمة متأخرة — افتحها',
        onclick: function () { global.MyDay.go('tasks'); }
      }) : null,
      el('div', { class: 'quote' }, [el('span', { class: 'quote-ico', html: icon('bulb') }), el('span', { text: quoteOfDay() })])
    ]);

    var topCard = el('div', { class: 'card' }, [
      el('div', { class: 'row between' }, [
        el('h2', {}, [el('span', { html: icon('target') }), el('span', { text: ' أهم 3 مهام' })]),
        el('button', { class: 'btn ghost small', text: 'كل المهام', onclick: function () { global.MyDay.go('tasks'); } })
      ]),
      top.length ? el('div', { class: 'mt' }, top.map(function (t) {
        var p = U.PRIORITY[t.priority] || U.PRIORITY.medium;
        return el('div', { class: 'task' }, [
          el('button', { class: 'tick', 'aria-label': 'تم', onclick: function () { global.MyDay.views.tasks.toggleTask(t.id); } }, [el('span', { html: icon('check') })]),
          el('div', { class: 't-body' }, [
            el('div', { class: 't-title', text: t.title }),
            el('div', { class: 't-meta' }, [
              el('span', { class: 'pill ' + p.cls, text: p.label }),
              t.time ? el('span', { class: 'pill' }, [el('span', { html: icon('clock') }), el('span', { text: U.fmtTime(t.time) })]) : null
            ])
          ])
        ]);
      })) : U.emptyState('مفيش مهام النهاردة', 'ضيف مهمة من صفحة المهام', 'tasks')
    ]);

    var studyCard = el('div', { class: 'card' }, [
      el('div', { class: 'row between' }, [
        el('h2', {}, [el('span', { html: icon('study') }), el('span', { text: ' مذاكرة النهاردة' })]),
        el('button', { class: 'btn ghost small', text: 'الخطة', onclick: function () { global.MyDay.go('study'); } })
      ]),
      lecturesToday.length ? el('div', { class: 'mt' }, lecturesToday.map(function (l) {
        var sub = S.find('subjects', l.subjectId);
        var st = U.STATUS[l.status] || U.STATUS.not;
        return el('div', { class: 'lecture' }, [
          el('div', { class: 'l-top' }, [
            el('div', {}, [
              el('b', { text: l.title }),
              el('div', { class: 'small muted', text: sub ? sub.name : '' })
            ]),
            el('span', { class: 'pill ' + st.cls, text: st.label })
          ])
        ]);
      })) : U.emptyState('مفيش محاضرات محددة النهاردة', 'حدد تاريخ مذاكرة للمحاضرات من الخطة', 'book')
    ]);

    return el('div', {}, [hero, el('div', { class: 'mt' }), topCard, studyCard]);
  }

  global.MyDay.views = global.MyDay.views || {};
  global.MyDay.views.dashboard = { render: render, quoteOfDay: quoteOfDay };
})(window);
