/* MyDay - app shell: routing, theme, reminders */
(function (global) {
  'use strict';
  var S = global.MyDay.Store, U = global.MyDay.ui;
  var el = U.el, icon = U.icon;

  var TABS = [
    { key: 'dashboard', label: 'الرئيسية', icon: 'dashboard', primary: true },
    { key: 'tasks', label: 'المهام', icon: 'tasks', primary: true },
    { key: 'study', label: 'المذاكرة', icon: 'study', primary: true },
    { key: 'calendar', label: 'التقويم', icon: 'calendar' },
    { key: 'habits', label: 'العادات', icon: 'habits' },
    { key: 'focus', label: 'التركيز', icon: 'focus', primary: true },
    { key: 'stats', label: 'الإحصائيات', icon: 'stats' },
    { key: 'settings', label: 'الإعدادات', icon: 'settings' }
  ];

  var current = 'dashboard';
  var reminderTimer = null;

  function applyTheme() {
    var theme = S.settings().theme || 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#f3f7fb' : '#071320');
  }

  function isWide() {
    return global.matchMedia && global.matchMedia('(min-width: 900px)').matches;
  }

  function moreSheet() {
    var rest = TABS.filter(function (t) { return !t.primary && global.MyDay.views[t.key]; });
    U.modal('المزيد', function (close) {
      return el('div', { class: 'more-list' }, rest.map(function (t) {
        return el('button', {
          class: 'more-item' + (current === t.key ? ' active' : ''),
          onclick: function () { close(); go(t.key); }
        }, [
          el('span', { class: 'more-ico', html: icon(t.icon) }),
          el('span', { text: t.label }),
          el('span', { class: 'grow' }),
          el('span', { html: icon('chevron') })
        ]);
      }));
    });
  }

  function renderNav() {
    var nav = document.getElementById('nav');
    U.clear(nav);
    var wide = isWide();
    TABS.forEach(function (t) {
      if (!global.MyDay.views[t.key]) return; /* a tab only shows once its view exists */
      if (!wide && !t.primary) return;
      nav.appendChild(el('button', {
        class: current === t.key ? 'active' : '',
        onclick: function () { go(t.key); },
        'aria-label': t.label
      }, [
        el('span', { html: icon(t.icon) }),
        el('span', { text: t.label })
      ]));
    });
    if (!wide) {
      var hidden = TABS.filter(function (t) { return !t.primary && global.MyDay.views[t.key]; });
      if (hidden.length) {
        var inMore = hidden.some(function (t) { return t.key === current; });
        nav.appendChild(el('button', {
          class: inMore ? 'active' : '',
          onclick: moreSheet,
          'aria-label': 'المزيد'
        }, [
          el('span', { html: icon('stats') }),
          el('span', { text: 'المزيد' })
        ]));
      }
    }
  }

  function render() {
    var host = document.getElementById('view');
    var view = global.MyDay.views[current] || global.MyDay.views.dashboard;
    U.clear(host);
    host.appendChild(view.render());
    renderNav();
    global.scrollTo({ top: 0, behavior: 'instant' in document.documentElement.style ? 'instant' : 'auto' });
  }

  function go(key) {
    if (!global.MyDay.views[key]) key = 'dashboard';
    current = key;
    if (global.location.hash !== '#' + key) {
      history.replaceState(null, '', '#' + key);
    }
    render();
  }

  /* ---------- reminders ---------- */
  function checkReminders() {
    var today = global.MyDay.todayISO();
    var now = new Date();
    var changed = false;
    S.list('tasks').forEach(function (t) {
      if (!t.remind || t.done || !t.date || t.date !== today || !t.time) return;
      if (t.remindedOn === today) return;
      var parts = String(t.time).split(':');
      var due = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Number(parts[0]), Number(parts[1] || 0), 0, 0);
      var remindAt = new Date(due.getTime() - (Number(t.remindMinutes) || 0) * 60000);
      if (now >= remindAt && now <= due.getTime() + 30 * 60000) {
        t.remindedOn = today;
        changed = true;
        var msg = 'تذكير: ' + t.title + ' — ' + U.fmtTime(t.time);
        U.toast(msg);
        if (S.settings().notifications && 'Notification' in global && Notification.permission === 'granted') {
          try { new Notification('MyDay', { body: msg }); } catch (e) {}
        }
      }
    });
    if (changed) S.save();
  }

  function startReminders() {
    clearInterval(reminderTimer);
    reminderTimer = setInterval(checkReminders, 30000);
    setTimeout(checkReminders, 4000);
  }

  /* ---------- boot ---------- */
  function boot() {
    S.init();
    applyTheme();
    var startKey = (global.location.hash || '').replace('#', '');
    current = global.MyDay.views[startKey] ? startKey : 'dashboard';
    render();
    startReminders();
    S.subscribe(function () { /* views re-render themselves on demand */ });
    global.addEventListener('hashchange', function () {
      var k = (global.location.hash || '').replace('#', '');
      if (k && k !== current && global.MyDay.views[k]) { current = k; render(); }
    });
    /* keep the day fresh if the app stays open past midnight */
    var lastDay = global.MyDay.todayISO();
    setInterval(function () {
      var d = global.MyDay.todayISO();
      if (d !== lastDay) { lastDay = d; render(); }
    }, 60000);
  }

  global.MyDay.go = go;
  global.MyDay.render = render;
  global.MyDay.applyTheme = applyTheme;
  global.MyDay.tabs = TABS;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
