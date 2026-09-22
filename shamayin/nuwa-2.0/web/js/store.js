/* ═══════════════════════════════════════════════════════════
   store.js — 存档(R1 架构拆分 2026-09-21)
   版本化 localStorage: { version, marks:{contract:[...]}, settings:{} }
   旧裸 key 'rushi.…arks' 自动迁移(一次性)。
   file:// 受限环境静默降级(原行为不变, 见论述·技术债)。
   ═══════════════════════════════════════════════════════════ */
(function () {
  const KEY = 'rushi.save';
  const LEGACY_KEY = 'rushi.…arks';         // v0.10-v0.13c 的裸 key(名字里的点是真历史)
  const VERSION = 1;

  function blank() { return { version: VERSION, marks: { contract: [] }, diary: [], settings: {} }; }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d && d.version === VERSION) {
          if (!d.diary) d.diary = [];          // v0.15: 日记(旧档自动补, 不动版本号)
          return d;
        }
      }
      // 迁移: 旧裸数组 → 新结构
      const legacy = localStorage.getItem(LEGACY_KEY);
      if (legacy) {
        const arr = JSON.parse(legacy);
        if (Array.isArray(arr) && arr.length) {
          const d = blank();
          d.marks.contract = arr.slice(-200);
          save(d);
          return d;
        }
      }
    } catch (err) { /* file:// 受限: 静默 */ }
    return blank();
  }

  function save(d) {
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (err) { /* 静默 */ }
  }

  /* 对外接口 */
  window.RSStore = {
    loadMarks: function () { return load().marks.contract; },
    saveMark: function (text) {
      const d = load();
      d.marks.contract.push({ text: text, at: Date.now() });
      d.marks.contract = d.marks.contract.slice(-200);   // 上限 200, 与原行为一致
      save(d);
    },
    loadDiary: function () { return load().diary || []; },
    saveDiary: function (text) {
      const d = load();
      d.diary = d.diary || [];
      d.diary.push({ text: text, at: Date.now() });
      d.diary = d.diary.slice(-100);                     // 上限 100(原规则)
      save(d);
    },
    getSetting: function (k, def) {
      const d = load();
      return (d.settings && d.settings[k] !== undefined) ? d.settings[k] : def;
    },
    setSetting: function (k, v) {
      const d = load();
      d.settings = d.settings || {};
      d.settings[k] = v;
      save(d);
    }
  };
})();
