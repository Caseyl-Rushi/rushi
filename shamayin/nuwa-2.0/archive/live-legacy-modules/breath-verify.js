/**
 * 呼吸 · 玩家接口 — 验收脚本
 */

const { breath: B } = require('./breath-core.js');

let p = 0, f = 0;
function assert(cond, label) { if (cond) { p++; console.log(`  ✅ ${label}`); } else { f++; console.log(`  ❌ ${label}`); } }
function section(label) { console.log(`\n${label}`); }

console.log('═══════════════════════════════════════');
console.log('  呼吸 · 玩家接口 — 验证');
console.log('═══════════════════════════════════════');

// ── 1. 玩家身份 ──
section('1. 玩家身份');
const pid = B.getPlayerId();
assert(pid !== undefined, '有 playerId');
assert(typeof pid === 'string', 'playerId 是字符串');
assert(pid.length > 0, 'playerId 非空');

// ── 2. 记忆写入 ──
section('2. 记忆写入');
const m1 = B.writeMemory(pid, {
  type: 'dialogue',
  npcId: 'npc_3',
  npcName: '傅养正',
  summary: '他说"人啊，活着就好。"',
  connectionDelta: 1
});
assert(m1.id !== undefined, '记忆有 id');
assert(m1.type === 'dialogue', `类型正确: ${m1.type}`);
assert(m1.npcId === 'npc_3', 'npcId 正确');
assert(m1.state === 'fresh', '初始状态为 fresh');
assert(m1.fadeAt > m1.createdAt, '模糊时间 > 创建时间');
assert(m1.residueAt > m1.fadeAt, '残值时间 > 模糊时间');

// ── 3. 连接度 ──
section('3. 连接度');
// 写入 3 次 → 熟人
B.writeMemory(pid, { type: 'dialogue', npcId: 'npc_3', npcName: '傅养正', summary: '', connectionDelta: 1 });
B.writeMemory(pid, { type: 'dialogue', npcId: 'npc_3', npcName: '傅养正', summary: '', connectionDelta: 1 });
const conn = B.getConnection(pid, 'npc_3');
assert(conn.level >= 2, `连接度级别 ≥ 2 (熟人), 实际: ${conn.level} (${conn.name})`);

// 不认识的 NPC
const conn2 = B.getConnection(pid, 'npc_nonexistent');
assert(conn2.level === 0, `陌生人 level=0 (实际: ${conn2.level})`);

// ── 4. 衰减 ──
section('4. 记忆衰减');
const beforeDecay = B.decayMemories();
assert(Array.isArray(beforeDecay), 'decayMemories 返回数组');
// 所有当前记忆都是 fresh，不应该衰减（还没到 7 天）
const stillFresh = beforeDecay.filter(m => m.npcId === 'npc_3' && m.state === 'fresh');
assert(stillFresh.length >= 2, '7天内记忆保持 fresh');

// ── 5. 连接度五级 ──
section('5. 连接度五级');
assert(B.CONNECTION_LEVELS.length === 5, `5 级 (实际: ${B.CONNECTION_LEVELS.length})`);
assert(B.CONNECTION_LEVELS[0].name === '陌生人', `0级: 陌生人`);
assert(B.CONNECTION_LEVELS[4].name === '牵挂', `4级: 牵挂`);

// ── 总结 ──
console.log(`\n═══════════════════════════════════════`);
console.log(`  呼吸验证完成: ${p + f} 项`);
console.log(`  通过 ${p} / 失败 ${f}`);
console.log(`═══════════════════════════════════════\n`);
if (f > 0) process.exit(1);
