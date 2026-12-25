/* MyDay - optional native bridge.
 * In the Android app the WebView exposes window.MyDayNative. In a browser
 * this file does nothing: the in-page reminder stays the only reminder.
 */
(function (global) {
  'use strict';
  var S = global.MyDay.Store;

  function hasBridge() {
    return !!(global.MyDayNative && typeof global.MyDayNative.syncReminders === 'function');
  }

  function buildPayload() {
    var today = global.MyDay.todayISO();
    var now = Date.now();
    return S.list('tasks').filter(function (t) {
      return t.remind && !t.done && t.date && t.time && t.date >= today;
    }).map(function (t) {
      var d = String(t.date).split('-');
      var hm = String(t.time).split(':');
      var when = new Date(Number(d[0]), Number(d[1]) - 1, Number(d[2]), Number(hm[0]), Number(hm[1] || 0), 0, 0);
      var at = when.getTime() - (Number(t.remindMinutes) || 0) * 60000;
      return {
        id: String(t.id),
        title: String(t.title || ''),
        date: String(t.date),
        time: String(t.time),
        at: at
      };
    }).filter(function (r) { return r.at > now - 60000; });
  }

  function sync() {
    if (!hasBridge()) return false;
    try {
      global.MyDayNative.syncReminders(JSON.stringify(buildPayload()));
      return true;
    } catch (e) {
      return false;
    }
  }

  global.MyDay = global.MyDay || {};
  global.MyDay.native = { available: hasBridge, sync: sync, payload: buildPayload };

  function boot() {
    if (!hasBridge()) return;
    sync();
    try { S.subscribe(function () { sync(); }); } catch (e) {}
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) sync();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);
