/* MyDay - themed pickers: every list, time and date choice in the app's own UI.
 * Nothing here uses a native <select>, <input type=date> or <input type=time>. */
(function (global) {
  'use strict';
  var U = global.MyDay.ui, el = U.el, icon = U.icon;

  var openCount = 0;

  function host() {
    var h = document.getElementById('picker-host');
    if (!h) {
      h = el('div', { id: 'picker-host' });
      document.body.appendChild(h);
    }
    return h;
  }

  function sheet(opts) {
    var h = host();
    var back = el('div', { class: 'picker-back' });
    var body = el('div', { class: 'picker-body' });
    var foot = el('div', { class: 'picker-foot' });
    var panel = el('div', { class: 'picker-sheet' }, [
      el('div', { class: 'picker-head' }, [
        el('b', { text: opts.title || '' }),
        el('button', { class: 'icon-btn', 'aria-label': 'إغلاق', html: icon('close'), onclick: function () { close(); } })
      ]),
      body,
      foot
    ]);

    function close() {
      if (!panel.parentNode) return;
      h.removeChild(back);
      h.removeChild(panel);
      openCount = Math.max(0, openCount - 1);
      if (!openCount) document.body.classList.remove('picker-open');
    }

    back.addEventListener('click', close);
    h.appendChild(back);
    h.appendChild(panel);
    openCount++;
    document.body.classList.add('picker-open');
    return { body: body, foot: foot, close: close };
  }

  function button(label, cls, onclick) {
    return el('button', { class: 'btn ' + cls, text: label, onclick: onclick });
  }

  /* ---------- list picker ---------- */

  function pickList(opts) {
    var s = sheet({ title: opts.title || 'اختار' });
    var current = opts.value;

    opts.options.forEach(function (o) {
      var on = o.value === current;
      s.body.appendChild(el('button', {
        class: 'pick-row' + (on ? ' on' : ''),
        onclick: function () {
          s.close();
          if (opts.onPick) opts.onPick(o.value);
        }
      }, [
        o.icon ? el('span', { class: 'pick-ico', html: icon(o.icon) }) : null,
        el('span', { class: 'pick-label', text: o.label }),
        el('span', { class: 'pick-mark' }, [
          on ? el('span', { html: icon('check') }) : null
        ])
      ]));
    });

    s.foot.appendChild(button('إلغاء', 'ghost', function () { s.close(); }));
  }

  /* ---------- time picker (hour / minute wheels + AM-PM) ---------- */

  function wheel(items, selectedIndex) {
    var w = el('div', { class: 'wheel' });
    w.appendChild(el('div', { class: 'wheel-pad' }));
    items.forEach(function (it, i) {
      w.appendChild(el('div', {
        class: 'wheel-item' + (i === selectedIndex ? ' sel' : ''),
        'data-i': String(i),
        text: it
      }));
    });
    w.appendChild(el('div', { class: 'wheel-pad' }));
    return w;
  }

  function pickTime(opts) {
    var value = opts.value || '';
    var parts = value.split(':');
    var H = parts.length === 2 ? Number(parts[0]) : 9;
    var M = parts.length === 2 ? Number(parts[1]) : 0;
    if (isNaN(H)) H = 9;
    if (isNaN(M)) M = 0;

    var hours = [];
    for (var i = 1; i <= 12; i++) hours.push(String(i));
    var minutes = [];
    for (var m = 0; m < 60; m += 5) minutes.push(U.pad(m));
    if (minutes.indexOf(U.pad(M)) === -1) {
      minutes.push(U.pad(M));
      minutes.sort(function (a, b) { return Number(a) - Number(b); });
    }

    var h12 = H % 12 === 0 ? 12 : H % 12;
    var pm = H >= 12;

    var s = sheet({ title: opts.title || 'الوقت' });
    var hw = wheel(hours, h12 - 1);
    var mw = wheel(minutes, minutes.indexOf(U.pad(M)));
    var amBtn = el('button', { class: 'ampm-btn' + (!pm ? ' on' : ''), 'aria-label': 'صباحًا' }, [
      el('span', { class: 'ampm-ico', html: icon('sun') }),
      el('span', { class: 'ampm-txt', text: 'صباحًا' })
    ]);
    var pmBtn = el('button', { class: 'ampm-btn' + (pm ? ' on' : ''), 'aria-label': 'مساءً' }, [
      el('span', { class: 'ampm-ico', html: icon('moon') }),
      el('span', { class: 'ampm-txt', text: 'مساءً' })
    ]);
    var isPm = pm;
    amBtn.addEventListener('click', function () {
      isPm = false; amBtn.classList.add('on'); pmBtn.classList.remove('on');
    });
    pmBtn.addEventListener('click', function () {
      isPm = true; pmBtn.classList.add('on'); amBtn.classList.remove('on');
    });

    s.body.appendChild(el('div', { class: 'wheels' }, [
      el('div', { class: 'wheel-col' }, [el('span', { class: 'wheel-lbl', text: 'ساعة' }), hw]),
      el('div', { class: 'wheel-col' }, [el('span', { class: 'wheel-lbl', text: 'دقيقة' }), mw]),
      el('div', { class: 'wheel-col ampm-col' }, [el('span', { class: 'wheel-lbl', text: ' ' }), el('div', { class: 'ampm' }, [amBtn, pmBtn])])
    ]));

    setTimeout(function () {
      hw.scrollTop = (h12 - 1) * 44;
      mw.scrollTop = Math.max(0, minutes.indexOf(U.pad(M))) * 44;
      [hw, mw].forEach(function (w) {
        w.addEventListener('scroll', function () {
          var idx = Math.round(w.scrollTop / 44);
          Array.prototype.forEach.call(w.querySelectorAll('.wheel-item'), function (it, i) {
            it.classList.toggle('sel', i === idx);
          });
        });
      });
    }, 30);

    s.foot.appendChild(button('إلغاء', 'ghost', function () { s.close(); }));
    s.foot.appendChild(button('تم', 'primary', function () {
      var hi = Math.max(0, Math.min(hours.length - 1, Math.round(hw.scrollTop / 44)));
      var mi = Math.max(0, Math.min(minutes.length - 1, Math.round(mw.scrollTop / 44)));
      var h = Number(hours[hi]) % 12;
      if (isPm) h += 12;
      var out = U.pad(h) + ':' + minutes[mi];
      s.close();
      if (opts.onPick) opts.onPick(out);
    }));
  }

  /* ---------- date picker (month grid) ---------- */

  var AR_MONTHS = U.AR_MONTHS;
  var WEEK_SHORT = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'];

  function pickDate(opts) {
    var value = opts.value || '';
    var d = value ? U.parseISODate(value) : new Date();
    if (!d) d = new Date();
    var y = d.getFullYear(), m = d.getMonth(), sel = value ? d.getDate() : 0;

    var s = sheet({ title: opts.title || 'التاريخ' });
    var gridBox = el('div', {});
    s.body.appendChild(gridBox);

    function paint() {
      U.clear(gridBox);
      var first = new Date(y, m, 1);
      var startCol = (first.getDay() - (global.MyDay.Store.settings().weekStart || 6) + 7) % 7;
      var daysIn = new Date(y, m + 1, 0).getDate();
      var cells = [];
      for (var i = 0; i < startCol; i++) cells.push(null);
      for (var dd = 1; dd <= daysIn; dd++) cells.push(dd);
      while (cells.length % 7) cells.push(null);

      var grid = el('div', { class: 'cal-grid' }, WEEK_SHORT.map(function (w) {
        return el('div', { class: 'cal-head', text: w });
      }));
      cells.forEach(function (day) {
        if (!day) { grid.appendChild(el('div', { class: 'cal-cell empty' })); return; }
        grid.appendChild(el('button', {
          class: 'cal-cell' + (day === sel ? ' sel' : ''),
          onclick: function () { sel = day; paint(); }
        }, [el('span', { class: 'cal-day', text: String(day) })]));
      });

      gridBox.appendChild(el('div', { class: 'cal-nav' }, [
        el('button', {
          class: 'icon-btn', 'aria-label': 'الشهر السابق', html: icon('chevron'),
          style: 'transform:rotate(180deg)',
          onclick: function () { m--; if (m < 0) { m = 11; y--; } paint(); }
        }),
        el('b', { text: AR_MONTHS[m] + ' ' + y }),
        el('button', {
          class: 'icon-btn', 'aria-label': 'الشهر الجاي', html: icon('chevron'),
          onclick: function () { m++; if (m > 11) { m = 0; y++; } paint(); }
        })
      ]));
      gridBox.appendChild(grid);
    }
    paint();

    s.foot.appendChild(button('مسح', 'ghost', function () {
      s.close();
      if (opts.onPick) opts.onPick('');
    }));
    s.foot.appendChild(button('النهاردة', 'ghost', function () {
      var t = new Date();
      y = t.getFullYear(); m = t.getMonth(); sel = t.getDate();
      paint();
    }));
    s.foot.appendChild(button('تم', 'primary', function () {
      if (!sel) { s.close(); if (opts.onPick) opts.onPick(''); return; }
      var iso = y + '-' + U.pad(m + 1) + '-' + U.pad(sel);
      s.close();
      if (opts.onPick) opts.onPick(iso);
    }));
  }

  /* ---------- number stepper ---------- */

  function stepper(opts) {
    var min = opts.min == null ? 0 : opts.min;
    var max = opts.max == null ? 999 : opts.max;
    var step = opts.step || 1;
    var value = Number(opts.value) || 0;
    var valNode = el('b', { class: 'step-val', text: String(value) });
    var wrap = el('div', { class: 'stepper' }, [
      el('button', {
        class: 'step-btn', 'aria-label': 'أقل', html: icon('minus') || '-',
        onclick: function () { set(value - step); }
      }),
      valNode,
      el('button', {
        class: 'step-btn', 'aria-label': 'أكتر', html: icon('plus'),
        onclick: function () { set(value + step); }
      })
    ]);
    function set(v) {
      value = Math.max(min, Math.min(max, v));
      valNode.textContent = String(value);
      wrap.dataset.value = String(value);
      if (opts.onChange) opts.onChange(value);
    }
    wrap.dataset.value = String(value);
    wrap.getValue = function () { return value; };
    return wrap;
  }

  /* ---------- a themed replacement for a select field ---------- */

  function fieldButton(value, placeholder, onclick) {
    var b = el('button', { class: 'field-btn', onclick: onclick }, [
      el('span', { class: 'field-val' + (value ? '' : ' muted'), text: value || placeholder }),
      el('span', { class: 'field-caret', html: icon('chevron') })
    ]);
    b.setValue = function (v, label) {
      var n = b.querySelector('.field-val');
      n.textContent = label || v || placeholder;
      n.classList.toggle('muted', !(label || v));
    };
    return b;
  }

  global.MyDay.picker = {
    pickList: pickList,
    pickTime: pickTime,
    pickDate: pickDate,
    stepper: stepper,
    fieldButton: fieldButton
  };
})(window);
