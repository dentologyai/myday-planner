/* MyDay - Smart Planner
 * Data layer. Local-first now, sync-ready later.
 *
 * The app never talks to localStorage directly: it talks to Store, and Store
 * talks to an adapter. To add a hosted database later, write a second adapter
 * with the same three methods (load / save / watch) and switch
 * Store.adapter = remoteAdapter. Nothing else in the app changes.
 */
(function (global) {
  'use strict';

  var SCHEMA_VERSION = 1;
  var STORAGE_KEY = 'myday.state.v1';

  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' +
      Math.random().toString(36).slice(2, 8);
  }

  function todayISO(d) {
    d = d || new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function defaultState() {
    return {
      version: SCHEMA_VERSION,
      createdAt: new Date().toISOString(),
      settings: {
        name: '',
        theme: 'dark',
        lang: 'ar',
        reminderMinutes: 15,
        pomodoro: { study: 25, break: 5, longBreak: 15, rounds: 4 },
        weekStart: 6,
        notifications: false
      },
      subjects: [
        { id: uid('sub'), name: 'Anatomy', nameAr: 'التشريح', examDate: '', color: '#2fd4c4', createdAt: new Date().toISOString() },
        { id: uid('sub'), name: 'Histology', nameAr: 'الهستولوجي', examDate: '', color: '#7aa2ff', createdAt: new Date().toISOString() },
        { id: uid('sub'), name: 'Biochemistry', nameAr: 'الكيمياء الحيوية', examDate: '', color: '#ffb86b', createdAt: new Date().toISOString() },
        { id: uid('sub'), name: 'Physiology', nameAr: 'الفسيولوجي', examDate: '', color: '#c792ea', createdAt: new Date().toISOString() }
      ],
      topics: [],
      tasks: [],
      habits: [
        { id: uid('hab'), name: 'مراجعة المحاضرات', icon: 'book', days: [0, 1, 2, 3, 4, 5, 6], log: {}, createdAt: new Date().toISOString() },
        { id: uid('hab'), name: 'قراءة يومية', icon: 'read', days: [0, 1, 2, 3, 4, 5, 6], log: {}, createdAt: new Date().toISOString() },
        { id: uid('hab'), name: 'ترتيب المكتب', icon: 'desk', days: [0, 1, 2, 3, 4, 5, 6], log: {}, createdAt: new Date().toISOString() },
        { id: uid('hab'), name: 'رياضة', icon: 'run', days: [0, 1, 2, 3, 4, 5, 6], log: {}, createdAt: new Date().toISOString() },
        { id: uid('hab'), name: 'شرب مياه', icon: 'water', days: [0, 1, 2, 3, 4, 5, 6], log: {}, createdAt: new Date().toISOString() },
        { id: uid('hab'), name: 'نوم واستيقاظ منتظم', icon: 'sleep', days: [0, 1, 2, 3, 4, 5, 6], log: {}, createdAt: new Date().toISOString() }
      ],
      sessions: [],
      quotes: [],
      meta: { lastQuoteDate: '', lastQuoteIndex: -1 }
    };
  }

  /* ---------- adapters ---------- */

  var LocalAdapter = {
    name: 'local',
    load: function () {
      try {
        var raw = global.localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        return JSON.parse(raw);
      } catch (e) {
        console.error('MyDay: could not read saved data', e);
        return null;
      }
    },
    save: function (state) {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    },
    /* Remote adapters would push changes here. Local adapter keeps a no-op so
       the app can call it uniformly. */
    watch: function () {}
  };

  /* ---------- store ---------- */

  var Store = {
    adapter: LocalAdapter,
    state: null,
    _listeners: [],
    _saveTimer: null,

    init: function () {
      var loaded = this.adapter.load();
      if (loaded && typeof loaded === 'object') {
        this.state = this._migrate(loaded);
      } else {
        this.state = defaultState();
      }
      this.adapter.watch(function () { Store.reload(); });
      return this.state;
    },

    _migrate: function (s) {
      var base = defaultState();
      var out = Object.assign({}, base, s);
      out.settings = Object.assign({}, base.settings, s.settings || {});
      out.settings.pomodoro = Object.assign({}, base.settings.pomodoro, (s.settings || {}).pomodoro || {});
      out.meta = Object.assign({}, base.meta, s.meta || {});
      ['subjects', 'topics', 'tasks', 'habits', 'sessions', 'quotes'].forEach(function (k) {
        if (!Array.isArray(out[k])) out[k] = base[k];
      });
      out.version = SCHEMA_VERSION;
      return out;
    },

    reload: function () {
      var loaded = this.adapter.load();
      if (loaded) {
        this.state = this._migrate(loaded);
        this.emit();
      }
    },

    subscribe: function (fn) {
      this._listeners.push(fn);
      return function () {
        Store._listeners = Store._listeners.filter(function (f) { return f !== fn; });
      };
    },

    emit: function () {
      var s = this.state;
      this._listeners.forEach(function (fn) { try { fn(s); } catch (e) { console.error(e); } });
    },

    save: function (immediate) {
      var self = this;
      if (immediate) {
        this.adapter.save(this.state);
        this.emit();
        return;
      }
      clearTimeout(this._saveTimer);
      this._saveTimer = setTimeout(function () {
        self.adapter.save(self.state);
        self.emit();
      }, 120);
    },

    /* ---------- generic collection helpers ---------- */

    list: function (name) { return this.state[name] || []; },

    find: function (name, id) {
      return this.list(name).filter(function (x) { return x.id === id; })[0] || null;
    },

    add: function (name, item) {
      if (!item.id) item.id = uid(name.slice(0, 3));
      item.createdAt = item.createdAt || new Date().toISOString();
      item.updatedAt = new Date().toISOString();
      this.state[name].unshift(item);
      this.save();
      return item;
    },

    update: function (name, id, patch) {
      var item = this.find(name, id);
      if (!item) return null;
      Object.assign(item, patch, { updatedAt: new Date().toISOString() });
      this.save();
      return item;
    },

    remove: function (name, id) {
      var before = this.state[name].length;
      this.state[name] = this.state[name].filter(function (x) { return x.id !== id; });
      this.save();
      return this.state[name].length !== before;
    },

    settings: function (patch) {
      if (patch) {
        Object.assign(this.state.settings, patch);
        this.save();
      }
      return this.state.settings;
    },

    /* ---------- backup ---------- */

    exportJSON: function () {
      return JSON.stringify(this.state, null, 2);
    },

    importJSON: function (text) {
      var data = JSON.parse(text);
      if (!data || typeof data !== 'object' || !Array.isArray(data.tasks)) {
        throw new Error('ملف غير صالح');
      }
      this.state = this._migrate(data);
      this.save(true);
      return true;
    },

    reset: function () {
      this.state = defaultState();
      this.save(true);
    }
  };

  global.MyDay = global.MyDay || {};
  global.MyDay.Store = Store;
  global.MyDay.uid = uid;
  global.MyDay.todayISO = todayISO;
  global.MyDay.SCHEMA_VERSION = SCHEMA_VERSION;
})(window);
