/* ═══════════════════════════════════════════════════════════
   idb.js — IndexedDB 镜像仓（第 1 步工程地基 · 2026-11-24）
   七键入仓：一次性扫描全部 rushi.* localStorage 键 → 全量备份到
   rushi.idb.backup（值都在）→ 写入 IndexedDB → 打迁移旗标。
   双读过渡：LS 仍是真相源；RSData.set 双写（LS+IDB）、RSData.get
   IDB 优先 LS 回落。受限环境（file:// 无 IDB）静默降级——原行为不变。
   ═══════════════════════════════════════════════════════════ */
(function () {
  const DB = 'rushi', ST = 'kv', FLAG = 'rushi.idb.migrated', BAK = 'rushi.idb.backup';
  let dbp = null;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise(res => {
      try {
        const rq = indexedDB.open(DB, 1);
        rq.onupgradeneeded = () => { try { rq.result.createObjectStore(ST); } catch (e) {} };
        rq.onsuccess = () => res(rq.result);
        rq.onerror = () => res(null);
      } catch (e) { res(null); }
    });
    return dbp;
  }
  function put(k, v) {
    return open().then(db => {
      if (!db) return false;
      return new Promise(res => {
        try {
          const tx = db.transaction(ST, 'readwrite');
          tx.objectStore(ST).put(v, k);
          tx.oncomplete = () => res(true);
          tx.onerror = () => res(false);
        } catch (e) { res(false); }
      });
    });
  }
  function get(k) {
    return open().then(db => {
      if (!db) return undefined;
      return new Promise(res => {
        try {
          const rq = db.transaction(ST).objectStore(ST).get(k);
          rq.onsuccess = () => res(rq.result);
          rq.onerror = () => res(undefined);
        } catch (e) { res(undefined); }
      });
    });
  }
  window.RSIDB = {
    get: get, set: put,
    migrate: function () {
      let done = false;
      try { done = localStorage.getItem(FLAG) === '1'; } catch (e) {}
      if (done) { window.__idbState = 'already'; return; }
      const snap = {};
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (!k || k.indexOf('rushi.') !== 0 || k === FLAG || k === BAK) continue;
          snap[k] = localStorage.getItem(k);
        }
      } catch (e) {}
      try { localStorage.setItem(BAK, JSON.stringify({ at: new Date().toISOString(), keys: Object.keys(snap), data: snap })); } catch (e) {
        try { localStorage.setItem(BAK, JSON.stringify({ at: new Date().toISOString(), keys: Object.keys(snap) })); } catch (e2) {}   /* 配额不足退化为键名登记(LS 本体未动=天然备份) */
      }
      let n = 0;
      const ks = Object.keys(snap);
      (function step(i) {
        if (i >= ks.length) {
          try { localStorage.setItem(FLAG, '1'); } catch (e) {}
          window.__idbState = 'migrated'; window.__idbKeys = n;
          return;
        }
        put(ks[i], snap[ks[i]]).then(ok => { if (ok) n++; step(i + 1); });
      })(0);
    }
  };
  window.RSData = {
    get: function (k) { return get(k).then(v => { if (v !== undefined) return v; try { return localStorage.getItem(k); } catch (e) { return null; } }); },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} put(k, v); }   /* 双写：LS 真相源 + IDB 镜像 */
  };
})();
