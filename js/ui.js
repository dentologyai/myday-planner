/* MyDay - UI helpers */
(function (global) {
  'use strict';

  var AR_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'class') node.className = v;
        else if (k === 'text') node.textContent = v;
        else if (k === 'html') node.innerHTML = v;
        else if (k === 'dataset') Object.keys(v).forEach(function (d) { node.dataset[d] = v[d]; });
        else if (k.slice(0, 2) === 'on' && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
        else node.setAttribute(k, v === true ? '' : v);
      });
    }
    function append(c) {
      if (c === null || c === undefined || c === false || c === '') return;
      if (Array.isArray(c)) { c.forEach(append); return; }
      node.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    }
    (Array.isArray(children) ? children : [children]).forEach(append);
    return node;
  }

  function clear(node) { while (node && node.firstChild) node.removeChild(node.firstChild); }

  function pad(n) { return String(n).padStart(2, '0'); }

  function parseISODate(iso) {
    if (!iso) return null;
    var p = String(iso).split('-');
    if (p.length !== 3) return null;
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    return isNaN(d.getTime()) ? null : d;
  }

  function fmtDate(iso) {
    var d = parseISODate(iso);
    if (!d) return '—';
    return AR_DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + AR_MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  }

  function fmtDateShort(iso) {
    var d = parseISODate(iso);
    if (!d) return '—';
    return d.getDate() + ' ' + AR_MONTHS[d.getMonth()];
  }

  function fmtTime(t) {
    if (!t) return '';
    var p = String(t).split(':');
    var h = Number(p[0]), m = Number(p[1] || 0);
    var suffix = h >= 12 ? 'م' : 'ص';
    var h12 = h % 12; if (h12 === 0) h12 = 12;
    return h12 + ':' + pad(m) + ' ' + suffix;
  }

  function minutesBetween(a, b) { return Math.round((b - a) / 60000); }

  function toast(msg, kind) {
    var host = document.getElementById('toast-host');
    if (!host) return;
    var t = el('div', { class: 'toast' + (kind ? ' toast-' + kind : ''), text: msg });
    host.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('in'); });
    setTimeout(function () {
      t.classList.remove('in');
      setTimeout(function () { t.remove(); }, 250);
    }, 2600);
  }

  /* modal(builder) where builder(close) returns the content node */
  function modal(title, builder, opts) {
    opts = opts || {};
    var host = document.getElementById('modal-host');
    clear(host);
    host.classList.add('open');
    var close = function () {
      host.classList.remove('open');
      clear(host);
    };
    var body = builder(close);
    var sheet = el('div', { class: 'sheet' + (opts.wide ? ' sheet-wide' : '') }, [
      el('div', { class: 'sheet-head' }, [
        el('h3', { text: title }),
        el('button', { class: 'icon-btn', 'aria-label': 'إغلاق', onclick: close, html: icon('close') })
      ]),
      el('div', { class: 'sheet-body' }, [body])
    ]);
    var back = el('div', { class: 'sheet-back', onclick: function (e) { if (e.target === back) close(); } }, [sheet]);
    host.appendChild(back);
    var first = body.querySelector('input, textarea, select');
    if (first) setTimeout(function () { first.focus(); }, 60);
    return close;
  }

  function confirmDialog(title, text, okLabel) {
    return new Promise(function (resolve) {
      modal(title, function (close) {
        return el('div', {}, [
          el('p', { class: 'muted', text: text }),
          el('div', { class: 'row gap end' }, [
            el('button', { class: 'btn ghost', text: 'إلغاء', onclick: function () { close(); resolve(false); } }),
            el('button', { class: 'btn danger', text: okLabel || 'احذف', onclick: function () { close(); resolve(true); } })
          ])
        ]);
      });
    });
  }

  /* ---------- icons (inline SVG, no emoji, no icon fonts) ---------- */
  var PATHS = {
    dashboard: '<path d="M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1v-8.5Z"/>',
    tasks: '<path d="M9 6h11M9 12h11M9 18h11M4 6l1.2 1.2L7.5 4.9M4 12l1.2 1.2L7.5 10.9M4 18l1.2 1.2L7.5 16.9"/>',
    study: '<path d="M3 7.5 12 3l9 4.5-9 4.5-9-4.5Zm3 3.2v4.6c0 1.7 2.7 3.2 6 3.2s6-1.5 6-3.2v-4.6"/>',
    calendar: '<path d="M4 6h16v14H4V6Zm0 4h16M8 3v4M16 3v4"/>',
    habits: '<path d="M12 20s-7-4.3-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.7-7 9-7 9Z"/>',
    focus: '<path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-6v3m0 14v3M2 12h3m14 0h3"/>',
    stats: '<path d="M5 20V10M12 20V4M19 20v-7"/>',
    settings: '<path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"/><path d="M19.4 13.5a7.9 7.9 0 0 0 0-3l1.8-1.4-2-3.4-2.1.9a7.8 7.8 0 0 0-2.6-1.5L14.1 3H9.9l-.4 2.1a7.8 7.8 0 0 0-2.6 1.5l-2.1-.9-2 3.4 1.8 1.4a7.9 7.9 0 0 0 0 3l-1.8 1.4 2 3.4 2.1-.9a7.8 7.8 0 0 0 2.6 1.5l.4 2.1h4.2l.4-2.1a7.8 7.8 0 0 0 2.6-1.5l2.1.9 2-3.4-1.8-1.4Z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    check: '<path d="M4 12.5 9 17.5 20 6.5"/>',
    edit: '<path d="M4 20h4l10-10-4-4L4 16v4Zm10-14 4 4"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13"/>',
    search: '<path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5.5.5L21 21"/>',
    filter: '<path d="M3 6h18M6 12h12M10 18h4"/>',
    sun: '<path d="M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/>',
    clock: '<path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v5l3 2"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    chevron: '<path d="M9 6l6 6-6 6"/>',
    download: '<path d="M12 4v10m0 0 4-4m-4 4-4-4M5 19h14"/>',
    upload: '<path d="M12 20V10m0 0 4 4m-4-4-4 4M5 5h14"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h5v17H6a2 2 0 0 0-2 2V5Z"/><path d="M20 5a2 2 0 0 0-2-2h-5v17h5a2 2 0 0 1 2 2V5Z"/>',
    read: '<path d="M12 6c-2-2-5-2-8-1v13c3-1 6-1 8 1 2-2 5-2 8-1V5c-3-1-6-1-8 1Zm0 0v13"/>',
    desk: '<path d="M4 9h16M6 9v11M18 9v11M4 6h16v3H4z"/>',
    run: '<path d="M13 5a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm-2 5 3-2 3 3M11 10l-2 5-3 1m6 0 2 6"/>',
    water: '<path d="M12 3s6 6.5 6 10.5A6 6 0 0 1 6 13.5C6 9.5 12 3 12 3Z"/>',
    sleep: '<path d="M20 15a8 8 0 1 1-9-11 6.5 6.5 0 0 0 9 11Z"/>',
    fire: '<path d="M12 3s5 4 5 8a5 5 0 0 1-10 0c0-1.5.7-2.8 1.5-3.8C9.5 9 12 8 12 3Z"/>',
    note: '<path d="M6 3h9l4 4v14H6V3Zm8 0v5h5"/>',
    target: '<path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-4.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Z"/>',
    play: '<path d="M8 5v14l11-7L8 5Z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    reset: '<path d="M4 4v6h6M4 10a8 8 0 1 1 2 9"/>',
    repeat: '<path d="M4 9V7a3 3 0 0 1 3-3h10l-3-3m6 11v2a3 3 0 0 1-3 3H7l3 3"/>',
    bell: '<path d="M6 9a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6Zm4 9a2 2 0 0 0 4 0"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.4.9 1 .9 1.7v.4h5.2v-.4c0-.7.3-1.3.9-1.7A6 6 0 0 0 12 3Z"/>',
    export: '<path d="M12 3v12m0-12 4 4m-4-4L8 7M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>'
  };

  function icon(name, cls) {
    var p = PATHS[name] || PATHS.target;
    return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }

  var PRIORITY = {
    high: { label: 'عالية', cls: 'p-high' },
    medium: { label: 'متوسطة', cls: 'p-med' },
    low: { label: 'منخفضة', cls: 'p-low' }
  };

  var CATEGORY = {
    study: { label: 'مذاكرة', icon: 'book' },
    university: { label: 'جامعة', icon: 'study' },
    personal: { label: 'شخصي', icon: 'habits' },
    routine: { label: 'روتين يومي', icon: 'repeat' },
    other: { label: 'أخرى', icon: 'target' }
  };

  var STATUS = {
    not: { label: 'لم تبدأ', cls: 'st-not' },
    progress: { label: 'جاري', cls: 'st-progress' },
    done: { label: 'خلصت', cls: 'st-done' }
  };

  function progressBar(value, max, cls) {
    var pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
    return el('div', { class: 'bar ' + (cls || '') }, [
      el('span', { style: 'width:' + pct + '%' })
    ]);
  }

  function emptyState(title, sub, iconName) {
    return el('div', { class: 'empty' }, [
      el('div', { class: 'empty-ico', html: icon(iconName || 'target') }),
      el('p', { class: 'empty-title', text: title }),
      sub ? el('p', { class: 'muted small', text: sub }) : null
    ]);
  }

  global.MyDay = global.MyDay || {};
  global.MyDay.ui = {
    el: el, clear: clear, icon: icon, toast: toast, modal: modal, confirm: confirmDialog,
    fmtDate: fmtDate, fmtDateShort: fmtDateShort, fmtTime: fmtTime, parseISODate: parseISODate,
    AR_DAYS: AR_DAYS, AR_MONTHS: AR_MONTHS, pad: pad, minutesBetween: minutesBetween,
    PRIORITY: PRIORITY, CATEGORY: CATEGORY, STATUS: STATUS,
    progressBar: progressBar, emptyState: emptyState
  };
})(window);
