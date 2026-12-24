/* ═══════════════════════════════════════════════════════════
   idb.js — IndexedDB 镜像仓（第 1 步工程地基 · 2026-11-24）
   七键入仓：一次性扫描全部 rushi.* localStorage 键 → 全量备份到
   rushi.idb.backup（值都在）→ 写入 IndexedDB → 打迁移旗标。
   双读过渡：LS 仍是真相源；RSData.set 双写（LS+IDB）、RSData.get **LS 优先**
   （11-30 P-20261130-01 修：原为 IDB 优先，但 set 的 IDB 那笔是异步的——保存后立刻重载/关页，
   IDB 没来得及落，下次读到的是旧镜像，数据悄悄退回。现在只有「LS 写失败过的键」才 IDB 优先）。受限环境（file:// 无 IDB）静默降级——原行为不变。
   ═══════════════════════════════════════════════════════════ */
(function () {
  const DB = 'rushi', ST = 'kv', FLAG = 'rushi.idb.migrated', BAK = 'rushi.idb.backup';
  let dbp = null;
  const IDB_OFF = typeof location !== 'undefined' && /(?:^|[?&])idb=0(?:&|$)/.test(location.search);   /* ?idb=0: 关 IDB(纯 LS)——headless 探针用: 虚拟时钟遇挂住的 IDB 事务会整体冻结(P-20261130-02) */
  function open() {
    if (IDB_OFF) return Promise.resolve(null);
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
  /* ── 11-30 P-20261130-01 修（Casey「按最稳妥的办法：稳定·易维护·可迁移」）: 读改 LS 优先 ──
     LS 是真相源（同步写·稳定）→ get 先读 LS；只有「LS 写失败过的键」（配额满·登记在 rushi.idb.lsStale）
     才 IDB 优先——那时 IDB 里才是新的。IDB 仍是镜像与备份（七键入仓·双写不变）；值仍是原样字串，可迁移性不变。 */
  const STALE = 'rushi.idb.lsStale';
  let staleKeys = null, staleChecked = false;
  function loadStale() {
    if (staleKeys) return staleKeys;
    try { const a = JSON.parse(localStorage.getItem(STALE)); staleKeys = Array.isArray(a) ? a : []; } catch (e) { staleKeys = []; }
    return staleKeys;
  }
  function repairStaleFromMirror() {            /* LS 丢了登记（写满）→ 从镜像修回。只在真要走 IDB 时才做——加载期不碰 IDB（11-30 实证：开机那笔读会与入仓写入互等·探针偶发卡 PENDING） */
    if (staleChecked) return Promise.resolve();
    staleChecked = true;
    try { if (localStorage.getItem(STALE) !== null) return Promise.resolve(); } catch (e) {}
    return get(STALE).then(v => { if (typeof v === 'string') { try { staleKeys = JSON.parse(v) || []; } catch (e) {} } });
  }
  function markStale(k, on) {                        /* 登记/注销「LS 写失败的键」；写不进 LS 也没事：内存有效·IDB 镜像下有 */
    const a = loadStale(), i = a.indexOf(k);
    const before = a.length;
    if (on && i < 0) a.push(k);
    if (!on && i >= 0) a.splice(i, 1);
    if (a.length !== before || i >= 0) { try { localStorage.setItem(STALE, JSON.stringify(a)); } catch (e) {} put(STALE, JSON.stringify(a)); }
  }
  window.RSData = {
    get: function (k) {
      if (loadStale().indexOf(k) < 0) { try { const l = localStorage.getItem(k); if (l !== null && l !== undefined) return Promise.resolve(l); } catch (e) {} }
      return repairStaleFromMirror().then(() => get(k)).then(v => { if (v !== undefined) return v; try { return localStorage.getItem(k); } catch (e) { return null; } });
    },
    set: function (k, v) { let ok = false; try { localStorage.setItem(k, v); ok = true; } catch (e) {} markStale(k, !ok); put(k, v); }   /* 双写：LS 真相源(同步) + IDB 镜像(异步) */
  };
})();
