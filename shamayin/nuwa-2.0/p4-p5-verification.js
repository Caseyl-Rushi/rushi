/**
 * p4-p5-verification.js — P4+P5 演化引擎 + 质量护栏验证
 */

const { createNPC } = require('./npc-factory.js');
const { WuxingEngine } = require('./wuxing-engine.js');
const { MemoryDecay, RelationshipEvolution, EvolutionEngine, QualityGuard } = require('./npc-evolution.js');
const { WuxingNPCBridge } = require('./wuxing-npc-bridge.js');

console.log('═══════════════════════════════════════');
console.log('  女娲 2.0 · P4+P5 演化引擎验证');
console.log('═══════════════════════════════════════\n');

// 1. 初始化世界
const engine = new WuxingEngine({ water: 45, wood: 55, fire: 50, earth: 50, metal: 50 });
const bridge = new WuxingNPCBridge(engine);

// 2. 生成初始 15 个 NPC（模拟 S1 开始）
console.log('───────────────────────────────────────');
console.log('  S1 初始人口：15 人');
console.log('───────────────────────────────────────\n');

const initialNPCs = [];
const grids = ['第一格·广场', '第二格·生活街', '第三格·边缘'];
for (let i = 0; i < 15; i++) {
  const grid = grids[i % 3];
  const npc = bridge.blessNPC(createNPC({ grid, existingNpcs: initialNPCs }));
  initialNPCs.push(npc);
}

initialNPCs.forEach((npc, i) => {
  console.log(`  [${String(i+1).padStart(2)}] ${npc.name.padEnd(8)} | ${npc.socialRole.padEnd(8)} | ${npc.spatial.homeGrid}`);
});
console.log(`\n  总计: ${initialNPCs.length} 人\n`);

// 3. 注入一些记忆（模拟赛季中的互动）
console.log('───────────────────────────────────────');
console.log('  模拟赛季内互动 + 记忆积累');
console.log('───────────────────────────────────────\n');

// 给每个 NPC 随机注几条记忆
const sampleEvents = [
  { summary: '遇到了一位沉默的玩家，站了很久', importance: 0.4, category: 'conversation' },
  { summary: '帮忙搬了一次东西', importance: 0.6, category: 'kind_deed' },
  { summary: '下雨天有人送了把伞', importance: 0.7, category: 'kindness' },
  { summary: '邻居吵架，不想掺和', importance: 0.3, category: 'conflict' },
  { summary: '收到了一封没有署名的信', importance: 0.5, category: 'notable_moment' },
];

const { MemoryItem } = require('./npc-gene-model.js');
for (const npc of initialNPCs) {
  const eventCount = 2 + Math.floor(Math.random() * 4);
  for (let i = 0; i < eventCount; i++) {
    const ev = sampleEvents[Math.floor(Math.random() * sampleEvents.length)];
    // 部分记忆设为"旧的"（大于 30 天）
    const age = Math.random() < 0.4 ? 40 * 24 * 60 * 60 * 1000 : Math.random() * 5 * 24 * 60 * 60 * 1000;
    npc.memories.push(new MemoryItem(Date.now() - age, ev.summary, ev.importance, ev.category));
  }
}

// 关系初始化（随机建立一些 acquaintance）
for (let i = 0; i < initialNPCs.length; i++) {
  for (let j = i + 1; j < initialNPCs.length; j++) {
    if (Math.random() < 0.3) {
      RelationshipEvolution.interact(initialNPCs[i], initialNPCs[j], 'casualGreeting', 0.3);
    }
  }
}

const totalMemories = initialNPCs.reduce((s, n) => s + n.memories.length, 0);
const totalRelations = initialNPCs.reduce((s, n) => s + n.relationships.length, 0);
console.log(`  注入记忆: ${totalMemories} 条`);
console.log(`  关系连接: ${totalRelations} 条\n`);

// 4. 执行赛季演化
console.log('───────────────────────────────────────');
console.log('  执行 S1→S2 赛季演化');
console.log('───────────────────────────────────────\n');

const evolver = new EvolutionEngine(engine);
const { result, survivors } = evolver.executeSeasonalEvolution(initialNPCs, createNPC);

console.log(`  离去: ${result.departed.length} 人`);
result.departed.forEach(d => console.log(`    - ${d.name} (${d.role}): ${d.reason}`));

console.log(`  变异: ${result.mutated.length} 人`);
result.mutated.forEach(m => console.log(`    - ${m.name}: ${m.mutation}`));

console.log(`  新生: ${result.newborn.length} 人`);
result.newborn.forEach(n => console.log(`    + ${n.name} (${n.role}) — ${n.grid}`));

console.log(`\n  赛季前: ${result.totals.before} → 赛季后: ${result.totals.after}`);
console.log(`  留存率: ${result.totals.retentionRate.toFixed(1)}%`);

// 5. 记忆衰减验证
const memoriesAfter = survivors.reduce((s, n) => s + n.memories.length, 0);
console.log(`  记忆: ${totalMemories} → ${memoriesAfter} (衰减 ${totalMemories - memoriesAfter} 条)\n`);

// 6. 质量护栏
console.log('───────────────────────────────────────');
console.log('  质量护栏 + 健康检查');
console.log('───────────────────────────────────────\n');

const guard = new QualityGuard();

// 对存活 NPC 逐审计
let allPassed = 0;
let allWarned = 0;
let allFailed = 0;
for (const npc of survivors) {
  const audit = guard.audit(npc);
  if (audit.passed && audit.issues.length === 0) allPassed++;
  else if (audit.passed) allWarned++;
  else allFailed++;
}

console.log(`  审计: ${survivors.length} 人`);
console.log(`    ✅ 通过: ${allPassed}`);
console.log(`    ⚠️ 警告: ${allWarned}`);
console.log(`    ❌ 错误: ${allFailed}`);

// 7. 健康检查
const health = guard.healthCheck(survivors);
console.log(`\n  世界健康:`);
console.log(`    格位分布: ${JSON.stringify(health.gridDistribution)}`);
console.log(`    平均年龄: ${health.avgAge.toFixed(1)}`);
console.log(`    职业种类: ${Object.keys(health.occupationDiversity).length}`);
if (health.warnings.length > 0) {
  console.log(`    ⚠️ ${health.warnings.join('; ')}`);
} else {
  console.log('    ✅ 无警告');
}

// 8. 赛季报告
console.log('\n───────────────────────────────────────');
console.log(guard.seasonReport(survivors, result, engine.summary()));
console.log('───────────────────────────────────────');

console.log('\n═══════════════════════════════════════');
console.log('  P4+P5 演化引擎验证完成');
console.log('═══════════════════════════════════════');
