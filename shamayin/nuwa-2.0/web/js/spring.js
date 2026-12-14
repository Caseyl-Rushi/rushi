/* ═══════════════════════════════════════════════════════════
   spring.js — 手感弹簧族（2026-10-25）
   四组首轮值：snap / panel / sink / soft。
   这些值是「施工下限」，真机调完写回这里；面代码不再写死 140/16.6。
   用法：
     RSSPRING.presets.snap            // {mass, stiffness, damping, zeta, use}
     const s = RSSPRING.create('snap') // 从 0 到 1 的弹簧
     s.step(dt)                       // dt 秒；返回当前位置
     RSSPRING.simulate('snap', 1, 1.2, 1/120) // 采样
     RSSPRING.metrics('snap', 1, 1/120)       // {settle, overshoot}
     RSSPRING.haptic('seal')          // 默认开（2026-12-14 Casey 定）·?haptic=0 关·设备不支持就不震
   说明：web 原型的震动只是探针；正式 App 用 Capacitor Haptics 替换 haptic()。
   ═══════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  /* 一、四组弹簧：首轮值，真机调 */
  const raw = {
    snap:  { mass: 1, stiffness: 140, damping: 16.6, use: '六面体落最近面', maxOvershoot: 0.05 },
    panel: { mass: 1, stiffness: 180, damping: 26.8, use: '面板 / 纸片浮出', maxOvershoot: 0 },
    sink:  { mass: 1, stiffness: 120, damping: 21.9, use: '信纸沉入 / 光点消散', maxOvershoot: 0 },
    soft:  { mass: 1, stiffness: 90,  damping: 19.0, use: '光晕 / 提示呼吸', maxOvershoot: 0 }
  };

  /* 阻尼比 ζ = c / (2√(km))：<1 有回弹，=1 临界，>1 过阻尼 */
  const presets = {};
  for (const [name, p] of Object.entries(raw)) {
    presets[name] = Object.freeze(Object.assign({}, p, {
      zeta: p.damping / (2 * Math.sqrt(p.stiffness * p.mass))
    }));
  }
  Object.freeze(presets);

  /* 二、触觉映射：只给状态变化，不给每一次触摸 */
  const HAPTIC = Object.freeze({
    snap: 'light',     // 六面体落面
    enter: 'light',    // 双击进入
    seal: 'medium',    // 朱印封缄
    untie: 'medium',   // 解绳取物
    panel: 'light',    // 面板浮出
    post: null         // 投递：不震，用光与形反馈
  });

  /* 三、触觉：默认开（2026-12-14 Casey 定「默认开」）·?haptic=0 关；设备不支持就不震（iOS Safari 没有 navigator.vibrate·网页里震不了）。仍然只给状态变化，不给每一次触摸 */
  const HAPTIC_ON = !(typeof location !== 'undefined' && /(?:^|[?&])haptic=0(?:&|$)/.test(location.search));
  function haptic(kind) {
    if (!HAPTIC_ON) return false;
    const style = HAPTIC[kind];
    if (!style) return false;
    const ms = style === 'medium' ? 18 : 8;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
      return true;
    }
    return false;
  }

  /* 四、弹簧积分：半隐式欧拉，稳定、够用 */
  function create(name, x0) {
    const p = presets[name];
    if (!p) throw new Error('spring: 未知预设 ' + name);
    let x = (x0 == null ? 0 : x0);
    let v = 0;
    function step(dt, target) {
      const t = (target == null ? 1 : target);
      const a = (-p.stiffness * (x - t) - p.damping * v) / p.mass;
      v += a * dt;
      x += v * dt;
      return x;
    }
    return {
      step,
      reset: function (xx) { x = (xx == null ? 0 : xx); v = 0; },
      get x() { return x; },
      get v() { return v; },
      get preset() { return p; }
    };
  }

  /* 五、采样 / 指标：给探针和验收用 */
  function simulate(name, target, duration, dt) {
    const s = create(name, 0);
    const out = [];
    const step = dt || 1 / 120;
    const n = Math.ceil((duration || 1.2) / step);
    for (let i = 0; i <= n; i++) {
      out.push({ t: i * step, x: s.x });
      s.step(step, target == null ? 1 : target);
    }
    return out;
  }

  function metrics(name, target, dt) {
    const samples = simulate(name, target, 2.0, dt || 1 / 120);
    const T = (target == null ? 1 : target);
    let maxOver = 0;
    let settle = null;
    for (const p of samples) {
      maxOver = Math.max(maxOver, p.x - T);
      if (Math.abs(p.x - T) >= 0.005) settle = null;          /* 离开阈值：重新计 */
      else if (settle === null) settle = p.t;                  /* 第一次进入并保持 */
    }
    return { settle: settle == null ? 0 : settle, overshoot: Math.max(0, maxOver), samples: samples.length };
  }

  const api = Object.freeze({ presets, HAPTIC, haptic, create, simulate, metrics });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.RSSPRING = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
