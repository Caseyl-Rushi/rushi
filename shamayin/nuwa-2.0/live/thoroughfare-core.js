/**
 * 通衢 · 循环 — 消息总线 + 时间心跳
 * 验收标准见: docs/论证-通衢-循环.md
 * 
 * 核心原则:
 * 1. 所有模块只通过通衢通讯，不直连
 * 2. 通衢不读 payload 内容
 * 3. 异步投递（setTimeout 0）
 * 4. 免疫作为出站过滤器插件
 * 5. 自检规则验证每条消息的 payload 完整性
 */

const thoroughfare = (() => {
  const reg = new Map();        // 模块注册表
  const log = [];               // 消息日志
  const filters = new Map();    // 出站过滤器 map
  let seq = 0;                  // 消息序列号
  let hb = 0;                   // 心跳计数
  let ti = null;                // 心跳定时器

  // ── 注册模块 ──
  function register(name, channels, handler) {
    reg.set(name, { channels: new Set(channels), handler });
    addLog({ type: 'register', from: name, to: '通衢', channel: 'sys' });
  }

  // ── 注册出站过滤器（免疫插件）──
  function addFilter(sourceModule, fn) {
    if (!filters.has(sourceModule)) filters.set(sourceModule, []);
    filters.get(sourceModule).push(fn);
  }

  // ── 发送消息 ──
  function send(raw) {
    // 0. 检查发送者是否已注册
    if (!reg.has(raw.from)) {
      addLog({ type: 'blocked', from: raw.from, to: raw.to, channel: raw.channel, reason: '未注册模块' });
      return null;
    }
    // 1. 出站免疫过滤
    const sfs = filters.get(raw.from);
    if (sfs) {
      for (const fn of sfs) {
        const r = fn(raw);
        if (!r.pass) {
          addLog({ type: 'blocked', from: raw.from, to: raw.to, channel: raw.channel, reason: r.reason });
          return null;
        }
      }
    }

    // 2. 组装完整 packet
    seq++;
    const p = {
      id: `m_${Date.now()}_${seq.toString(36)}`,
      type: raw.type || 'event',
      from: raw.from,
      to: raw.to,
      channel: raw.channel || 'sys',
      payload: raw.payload,
      ts: Date.now(),
      replyTo: raw.replyTo || null
    };

    // 3. 自检
    const errors = selfCheck(p);
    for (const e of errors) {
      addLog({ type: 'error', from: '自检', to: p.to, channel: p.channel, reason: e });
    }

    // 4. 记录日志
    addLog(p);

    // 5. 异步投递
    const deliver = (h) => {
      setTimeout(() => { try { h(p); } catch (e) { /* 静默丢弃 */ } }, 0);
    };

    if (p.to === 'broadcast') {
      for (const [n, info] of reg) {
        if (n !== p.from) deliver(info.handler);
      }
    } else {
      const target = reg.get(p.to);
      if (target) deliver(target.handler);
    }

    return p.id;
  }

  // ── 自检规则 ──
  function selfCheck(p) {
    const e = [];
    if (p.channel === 'render.dialogue' && !p.payload.text && !p.payload.quote) e.push('render.dialogue 缺 text/quote');
    if (p.channel === 'npc.spawn' && p.payload.count === undefined) e.push('npc.spawn 缺 count');
    if (p.channel === 'grid.attach' && (p.payload.space === undefined)) e.push('grid.attach 缺 space');
    if (p.payload && p.payload.npc && !p.payload.npc.name) e.push('payload.npc 缺 name');
    if (!['query', 'event', 'command', 'response'].includes(p.type)) e.push('未知类型: ' + p.type);
    return e;
  }

  // ── 消息日志 ──
  function addLog(entry) {
    log.push(entry);
    if (log.length > 300) log.shift();
  }

  function getLog() { return log; }

  // ── 时间心跳 ──
  function startHeartbeat(ms = 3000) {
    if (ti) clearInterval(ti);
    ti = setInterval(() => {
      hb++;
      send({
        type: 'event', from: '通衢', to: 'broadcast', channel: 'time.tick',
        payload: { tick: Date.now(), count: hb, gameHour: 6 + hb % 18 }
      });
    }, ms);
  }

  function stopHeartbeat() {
    if (ti) { clearInterval(ti); ti = null; }
  }

  function getHb() { return hb; }

  // ── 状态 ──
  function getStatus() {
    return {
      modules: reg.size,
      moduleNames: Array.from(reg.keys()),
      totalMessages: log.length,
      heartbeatCount: hb
    };
  }

  return {
    register, send, getLog, addFilter,
    startHeartbeat, stopHeartbeat, getHb, getStatus
  };
})();

// ═══ 导出 ═══
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { thoroughfare };
} else if (typeof window !== 'undefined') {
  window.thoroughfare = thoroughfare;
}
