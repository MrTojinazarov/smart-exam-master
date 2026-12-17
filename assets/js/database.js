/* SMART EXAM MASTER — lokal ma’lumotlar ombori.
 * Asosiy ombor: IndexedDB. Agar brauzer IndexedDB'ni bermasa (ba’zi file:// yoki maxfiy
 * rejimlar), avtomatik ravishda LocalStorage'ga, u ham bo‘lmasa — xotiraga (vaqtinchalik) o‘tadi. */
(function (root) {
  'use strict';
  const SEM = (root.SEM = root.SEM || {});

  const DB_NAME = 'smart-exam-master';
  const DB_VERSION = 1;
  const STORES = {
    questions: { keyPath: 'id', indexes: [['topic', 'topic']] },
    sessions: { keyPath: 'id', indexes: [['status', 'status'], ['createdAt', 'createdAt']] },
    attempts: { keyPath: 'id', indexes: [['qid', 'qid'], ['sessionId', 'sessionId']] },
    progress: { keyPath: 'qid', indexes: [] },
    kv: { keyPath: 'key', indexes: [] },
  };
  const STORE_NAMES = Object.keys(STORES);

  /* ---------------- IndexedDB backend ---------------- */
  function reqP(req) {
    return new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
  }

  class IDBBackend {
    constructor(db) { this.db = db; this.kind = 'indexeddb'; }
    static open() {
      return new Promise((resolve, reject) => {
        let req;
        try { req = root.indexedDB.open(DB_NAME, DB_VERSION); } catch (e) { reject(e); return; }
        const timer = setTimeout(() => reject(new Error('IndexedDB javob bermadi')), 6000);
        req.onupgradeneeded = () => {
          const db = req.result;
          for (const [name, def] of Object.entries(STORES)) {
            if (db.objectStoreNames.contains(name)) continue;
            const st = db.createObjectStore(name, { keyPath: def.keyPath });
            def.indexes.forEach(([n, k]) => st.createIndex(n, k));
          }
        };
        req.onsuccess = () => {
          clearTimeout(timer);
          const db = req.result;
          db.onversionchange = () => db.close();
          resolve(new IDBBackend(db));
        };
        req.onerror = () => { clearTimeout(timer); reject(req.error); };
        req.onblocked = () => { /* boshqa vkladka eski versiyani ushlab turibdi */ };
      });
    }
    tx(store, mode = 'readonly') { return this.db.transaction(store, mode).objectStore(store); }
    getAll(store) { return reqP(this.tx(store).getAll()); }
    get(store, key) { return reqP(this.tx(store).get(key)); }
    count(store) { return reqP(this.tx(store).count()); }
    byIndex(store, index, value) { return reqP(this.tx(store).index(index).getAll(value)); }
    put(store, obj) { return reqP(this.tx(store, 'readwrite').put(obj)); }
    delete(store, key) { return reqP(this.tx(store, 'readwrite').delete(key)); }
    clear(store) { return reqP(this.tx(store, 'readwrite').clear()); }
    bulkPut(store, arr) {
      return new Promise((res, rej) => {
        const t = this.db.transaction(store, 'readwrite');
        const st = t.objectStore(store);
        arr.forEach((o) => st.put(o));
        t.oncomplete = () => res(arr.length);
        t.onerror = () => rej(t.error);
        t.onabort = () => rej(t.error || new Error('Tranzaksiya bekor qilindi'));
      });
    }
    bulkDelete(store, keys) {
      return new Promise((res, rej) => {
        const t = this.db.transaction(store, 'readwrite');
        const st = t.objectStore(store);
        keys.forEach((k) => st.delete(k));
        t.oncomplete = () => res(keys.length);
        t.onerror = () => rej(t.error);
      });
    }
    /** Bir nechta omborni bitta atomar tranzaksiyada almashtirish (tiklash uchun) */
    replaceAll(data) {
      return new Promise((res, rej) => {
        const names = Object.keys(data).filter((n) => STORES[n]);
        const t = this.db.transaction(names, 'readwrite');
        for (const n of names) {
          const st = t.objectStore(n);
          st.clear();
          (data[n] || []).forEach((o) => st.put(o));
        }
        t.oncomplete = () => res(true);
        t.onerror = () => rej(t.error);
        t.onabort = () => rej(t.error || new Error('Tiklash bekor qilindi'));
      });
    }
  }

  /* ---------------- LocalStorage / xotira backend ---------------- */
  class MapBackend {
    constructor(storage, kind) {
      this.storage = storage; this.kind = kind; this.cache = {};
      for (const n of STORE_NAMES) {
        let arr = [];
        if (storage) { try { arr = JSON.parse(storage.getItem('sem:' + n) || '[]'); } catch (e) { arr = []; } }
        this.cache[n] = new Map(arr.map((o) => [o[STORES[n].keyPath], o]));
      }
    }
    flush(n) {
      if (!this.storage) return;
      try { this.storage.setItem('sem:' + n, JSON.stringify([...this.cache[n].values()])); }
      catch (e) { throw new Error('LocalStorage to‘ldi — zaxira nusxa oling va eski natijalarni o‘chiring.'); }
    }
    clone(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }
    async getAll(s) { return [...this.cache[s].values()].map(this.clone); }
    async get(s, k) { return this.clone(this.cache[s].get(k)); }
    async count(s) { return this.cache[s].size; }
    async byIndex(s, index, value) { const key = STORES[s].indexes.find((i) => i[0] === index)[1]; return (await this.getAll(s)).filter((o) => o[key] === value); }
    async put(s, o) { this.cache[s].set(o[STORES[s].keyPath], this.clone(o)); this.flush(s); return o[STORES[s].keyPath]; }
    async delete(s, k) { this.cache[s].delete(k); this.flush(s); }
    async clear(s) { this.cache[s].clear(); this.flush(s); }
    async bulkPut(s, arr) { arr.forEach((o) => this.cache[s].set(o[STORES[s].keyPath], this.clone(o))); this.flush(s); return arr.length; }
    async bulkDelete(s, keys) { keys.forEach((k) => this.cache[s].delete(k)); this.flush(s); return keys.length; }
    async replaceAll(data) {
      for (const n of Object.keys(data)) { if (!STORES[n]) continue; this.cache[n] = new Map((data[n] || []).map((o) => [o[STORES[n].keyPath], this.clone(o)])); this.flush(n); }
      return true;
    }
  }

  let backend = null;

  async function open() {
    if (backend) return backend;
    if (root.indexedDB) {
      try { backend = await IDBBackend.open(); return backend; }
      catch (e) { console.warn('IndexedDB ochilmadi, LocalStorage ishlatiladi:', e); }
    }
    try {
      const ls = root.localStorage;
      ls.setItem('sem:test', '1'); ls.removeItem('sem:test');
      backend = new MapBackend(ls, 'localstorage');
    } catch (e) {
      backend = new MapBackend(null, 'memory');
    }
    return backend;
  }

  /** Brauzerdan ma’lumotlarni avtomatik o‘chirmaslikni so‘rash (Safari/Chrome) */
  async function requestPersist() {
    try {
      if (navigator.storage && navigator.storage.persisted) {
        if (await navigator.storage.persisted()) return true;
        if (navigator.storage.persist) return await navigator.storage.persist();
      }
    } catch (e) { /* e’tiborsiz */ }
    return false;
  }

  async function estimate() {
    try { if (navigator.storage && navigator.storage.estimate) return await navigator.storage.estimate(); } catch (e) { /* */ }
    return null;
  }

  const api = {
    open, requestPersist, estimate, STORES, STORE_NAMES,
    get kind() { return backend ? backend.kind : null; },
    getAll: (s) => backend.getAll(s),
    get: (s, k) => backend.get(s, k),
    count: (s) => backend.count(s),
    byIndex: (s, i, v) => backend.byIndex(s, i, v),
    put: (s, o) => backend.put(s, o),
    delete: (s, k) => backend.delete(s, k),
    clear: (s) => backend.clear(s),
    bulkPut: (s, a) => backend.bulkPut(s, a),
    bulkDelete: (s, k) => backend.bulkDelete(s, k),
    replaceAll: (d) => backend.replaceAll(d),
    async getKV(key, def = null) { const r = await backend.get('kv', key); return r ? r.value : def; },
    async setKV(key, value) { return backend.put('kv', { key, value }); },
    async exportAll() {
      const out = {};
      for (const n of STORE_NAMES) out[n] = await backend.getAll(n);
      return out;
    },
  };
  SEM.db = api;
})(typeof window !== 'undefined' ? window : globalThis);
