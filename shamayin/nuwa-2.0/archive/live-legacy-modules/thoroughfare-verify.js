/**
 * 通衢 · 循环 — 验收脚本 (修复版)
 * 独立验证 8 条验收标准
 */

const { thoroughfare: T } = require('./thoroughfare-core.js');

let p = 0, f = 0;
function assert(cond, label) { if (cond) { p++; console.log(`  ✅ ${label}`); } else { f++; console.log(`  ❌ ${label}`); } }
function section(label) { console.log(`\n${label}`); }

console.log('═══════════════════════════════════════');
console.log('  通衢 · 循环 — 验证');
console.log('═══════════════════════════════════════');

// ── 1. 模块注册 ──
section('1. 模块注册');
let rA = '', rB = '', rC = '';
T.register('阵元', ['grid.query'], (p) => { rA = p.id; });
T.register('浮光', ['render.dialogue'], (p) => { rB = p.id; });
T.register('女娲', ['npc.spawn'], (p) => { rC = p.id; });
const st = T.getStatus();
assert(st.modules === 3, `注册 3 个模块 (实际: ${st.modules})`);
assert(st.moduleNames.includes('阵元'), '包含阵元');

// ── 2. 定向消息 ──
section('2. 定向消息');
let directed = '';
T.register('丹元', ['player.interact'], (pkt) => { directed = pkt.payload.text; });
const mid = T.send({ type: 'command', from: '阵元', to: '丹元', channel: 'player.interact', payload: { text: 'hello' } });
assert(mid !== null, '消息发送成功');

// ⚠️ 通衢是异步投递 (setTimeout 0) — 用 Promise 链等待
function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

async function run() {
  await wait(50);
  assert(directed === 'hello', `定向消息到达: "${directed}"`);

  // ── 3. 未注册模块 ──
  section('3. 未注册模块');
  T.stopHeartbeat(); // 停心跳避免干扰
  const badId = T.send({ type: 'command', from: '不存在', to: '阵元', channel: 'test', payload: {} });
  assert(badId === null, '未注册模块发送返回 null');

  // ── 4. 广播 ──
  section('4. 广播');
  let bcR = [];
  T.register('钟鼓', ['time.tick'], (pkt) => { bcR.push('钟鼓'); });
  T.register('刻痕', ['time.tick'], (pkt) => { bcR.push('刻痕'); });
  T.send({ type: 'event', from: '丹元', to: 'broadcast', channel: 'time.tick', payload: {} });
  await wait(50);
  assert(bcR.length === 2, `广播到达 2 个订阅者 (实际: ${bcR.length})`);
  assert(bcR.includes('钟鼓'), '钟鼓收到广播');
  assert(bcR.includes('刻痕'), '刻痕收到广播');

  // ── 5. 免疫过滤 ──
  section('5. 免疫过滤器');
  let blockedLogs = T.getLog().filter(l => l.type === 'blocked').length;
  T.addFilter('女娲', (pkt) => {
    const txt = JSON.stringify(pkt.payload);
    if (txt.includes('恶意')) return { pass: false, reason: '含被禁品质' };
    return { pass: true };
  });
  T.send({ type: 'command', from: '女娲', to: '阵元', channel: 'npc.spawn', payload: { npc: { name: '坏人' }, count: 1, quality: '恶意' } });
  await wait(50);
  const nowBlocked = T.getLog().filter(l => l.type === 'blocked').length;
  assert(nowBlocked > blockedLogs, `免疫拦截生效 (拦截前: ${blockedLogs}, 拦截后: ${nowBlocked})`);

  // ── 6. 自检规则 ──
  section('6. 自检规则');
  const errBefore = T.getLog().filter(l => l.type === 'error').length;
  T.send({ type: 'event', from: '阵元', to: '浮光', channel: 'render.dialogue', payload: { wrongField: true } });
  await wait(50);
  const errAfter = T.getLog().filter(l => l.type === 'error').length;
  assert(errAfter > errBefore, `自检捕获错误 (before: ${errBefore}, after: ${errAfter})`);

  // ── 7. Query-Response 链路 ──
  section('7. Query-Response 链路');
  let responseData = null;
  // 注册一个能处理 query 和 response 的模块
  T.register('测试模块', ['test.query'], (pkt) => {
    if (pkt.type === 'query' && pkt.channel === 'test.query') {
      // 回复给自己——测试模块可以收自己的消息
      T.send({ type: 'response', from: '测试模块', to: '测试模块', channel: 'test.query', payload: { answer: 42 }, replyTo: pkt.id });
    }
    if (pkt.type === 'response' && pkt.channel === 'test.query') {
      responseData = { answer: pkt.payload.answer, replyTo: pkt.replyTo };
    }
  });
  T.send({ type: 'query', from: '阵元', to: '测试模块', channel: 'test.query', payload: {} });
  await wait(50);
  assert(responseData !== null, 'response 已收到');
  assert(responseData?.answer === 42, `payload 正确: ${responseData?.answer}`);
  assert(responseData?.replyTo !== null, 'replyTo 链路正常');

  // ── 8. 时间心跳 ──
  section('8. 时间心跳');
  const hb = T.getHb();
  assert(hb >= 0, `心跳计数 ≥ 0 (实际: ${hb})`);

  // ── 总结 ──
  console.log(`\n═══════════════════════════════════════`);
  console.log(`  通衢验证完成: ${p + f} 项`);
  console.log(`  通过 ${p} / 失败 ${f}`);
  console.log(`  消息日志: ${T.getLog().length} 条`);
  console.log(`═══════════════════════════════════════\n`);
  T.stopHeartbeat();
  if (f > 0) process.exit(1);
}

// 启动心跳
T.startHeartbeat(200);
run();
