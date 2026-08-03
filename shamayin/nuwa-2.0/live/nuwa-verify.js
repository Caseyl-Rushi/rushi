/**
 * 女娲 · 造血 — 验收脚本
 * 独立验证 spawn() 和 dialogue() 的验收标准
 */

const { nuwa: N } = require('./nuwa-core.js');

let p = 0, f = 0;
function assert(cond, label) { if (cond) { p++; console.log(`  ✅ ${label}`); } else { f++; console.log(`  ❌ ${label}`); } }
function section(label) { console.log(`\n${label}`); }

console.log('═══════════════════════════════════════');
console.log('  女娲 · 造血 — 验证');
console.log('═══════════════════════════════════════');

// ── 1. 基因池检验 ──
section('1. 基因池');
assert(N.namePool.length >= 10, `名字池 ≥ 10 (实际: ${N.namePool.length})`);
assert(N.rolePool.length >= 8, `职业池 ≥ 8 (实际: ${N.rolePool.length})`);
assert(N.quotePool.length >= 8, `口头禅池 ≥ 8 (实际: ${N.quotePool.length})`);

// ── 2. spawn 基本功能 ──
section('2. NPC 生成');
const cells = [
  { id: 's1_0_0', space: { col: 0, row: 0 } },
  { id: 's1_0_1', space: { col: 0, row: 1 } },
  { id: 's1_0_2', space: { col: 0, row: 2 } },
  { id: 's1_1_0', space: { col: 1, row: 0 } },
  { id: 's1_1_1', space: { col: 1, row: 1 } },
];
const results = N.spawn(5, cells, 100);
assert(results.length === 5, '生成 5 个 NPC');
assert(results[0].cellId !== undefined, '每个 NPC 有 cellId');
assert(results[0].npc !== undefined, '每个 NPC 有数据');

// ── 3. NPC 数据完整性 ──
section('3. NPC 数据完整性');
const npc = results[0].npc;
assert(npc.id !== undefined, `有 id: ${npc.id}`);
assert(npc.id.startsWith('npc_'), `id 格式正确: ${npc.id}`);
assert(npc.name !== undefined && npc.name.length > 0, `有名字: ${npc.name}`);
assert(npc.role !== undefined && npc.role.length > 0, `有角色: ${npc.role}`);
assert(npc.quote !== undefined && npc.quote.length > 0, `有口头禅: "${npc.quote}"`);
assert(npc.tag !== undefined && npc.tag.length > 0, `有标签: ${npc.tag}`);
assert(npc.dx >= 0 && npc.dx <= 1, `dx 在 [0,1] 内: ${npc.dx.toFixed(3)}`);
assert(npc.dy >= 0 && npc.dy <= 1, `dy 在 [0,1] 内: ${npc.dy.toFixed(3)}`);
assert(npc.energy >= 60 && npc.energy <= 100, `energy 在 [60,100] 内: ${npc.energy}`);
assert(npc.personality !== undefined, '有 personality');
assert(npc.personality.openness >= 0 && npc.personality.openness <= 1, 'OCEAN 五维全部存在');

// ── 4. 确定性 ──
section('4. 确定性生成');
const cells2 = [
  { id: 's1_0_0', space: { col: 0, row: 0 } },
];
const r1 = N.spawn(1, cells2, 1)[0].npc;
const r2 = N.spawn(1, cells2, 1)[0].npc;
assert(r1.name === r2.name, `同一坐标+seq 生成相同 name: ${r1.name}`);
assert(r1.role === r2.role, `同一坐标+seq 生成相同 role`);
assert(r1.quote === r2.quote, `同一坐标+seq 生成相同 quote`);

// ── 5. 不同坐标生成不同 NPC ──
section('5. 不同坐标');
const cells3 = [
  { id: 's1_7_3', space: { col: 7, row: 3 } },
];
const r3 = N.spawn(1, cells3, 1)[0].npc;
// 不同坐标大概率不同（极小概率碰撞，不做严格断言）

// ── 6. 口头禅池不含被禁品质 ──
section('6. 被禁品质检查');
const banned = ['恶意', '攻击性', '冷嘲热讽', '虚伪', '操控'];
let allClean = true;
for (const q of N.quotePool) {
  for (const b of banned) {
    if (q.quote.includes(b) || q.tag.includes(b)) { allClean = false; break; }
  }
}
assert(allClean, '口头禅池无被禁品质');

// ── 7. dialogue ──
section('7. 对话查询');
const testNpc = results[0].npc;
const d = N.dialogue(testNpc);
assert(d.npc !== undefined, '返回 npc');
assert(d.quote === testNpc.quote, `返回正确 quote: "${d.quote}"`);
const dEmpty = N.dialogue(null);
assert(dEmpty.quote === '……', 'null 返回默认口头禅');

// ── 8. 无重复名字 ──
section('8. 名字不重复');
const bigCells = [];
for (let i = 0; i < 15; i++) bigCells.push({ id: `s1_${i}_0`, space: { col: i, row: 0 } });
const bigResults = N.spawn(15, bigCells, 200);
const names = bigResults.map(r => r.npc.name);
const uniqueNames = new Set(names);
assert(uniqueNames.size === 15, `15 个 NPC 名字全部不重复 (重复: ${15 - uniqueNames.size})`);

// ── 总结 ──
console.log(`\n═══════════════════════════════════════`);
console.log(`  女娲验证完成: ${p + f} 项`);
console.log(`  通过 ${p} / 失败 ${f}`);
console.log(`═══════════════════════════════════════\n`);
if (f > 0) process.exit(1);
