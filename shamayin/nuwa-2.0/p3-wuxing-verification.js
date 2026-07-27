/**
 * p3-wuxing-verification.js — P3 五行引擎 + NPC 桥梁验证
 */

const { WuxingEngine, WUXING_NPC_EFFECTS } = require('./wuxing-engine.js');
const { WuxingNPCBridge, applyWuxingToNPC } = require('./wuxing-npc-bridge.js');
const { createNPC } = require('./npc-factory.js');

console.log('═══════════════════════════════════════');
console.log('  女娲 2.0 · P3 五行引擎验证');
console.log('═══════════════════════════════════════\n');

// 1. 创建五行引擎（平衡初始化）
const engine = new WuxingEngine({
  water: 50, wood: 50, fire: 50, earth: 50, metal: 50,
});

console.log('初始状态:');
console.log(engine.summary());
console.log('');

// 2. 推进 10 轮（验证生克链不崩溃）
console.log('───────────────────────────────────────');
console.log('  推进 10 轮生克传播');
console.log('───────────────────────────────────────');

for (let i = 0; i < 10; i++) {
  engine.propagate();
}

console.log(engine.summary());
console.log('');

// 验证：所有值仍在 [1, 99] 内（气球不破）
let allValid = true;
for (const key of ['water', 'wood', 'fire', 'earth', 'metal']) {
  const v = engine.get(key).value;
  if (v < 1 || v > 99) {
    console.log(`  ❌ ${key}: ${v.toFixed(1)} 越界！`);
    allValid = false;
  }
}
if (allValid) console.log('✅ 气球不破：所有值在 [1, 99] 内\n');

// 3. 注入外部燃料（模拟干旱新闻）
console.log('───────────────────────────────────────');
console.log('  注入燃料：模拟严重干旱');
console.log('───────────────────────────────────────');

engine.injectFuel([
  { element: 'water', delta: -20, source: 'news', topic: '华北持续干旱，水库见底' },
]);
// 推进几轮让生克链传播
for (let i = 0; i < 5; i++) engine.propagate();

console.log(engine.summary());
console.log('');

// 4. 模拟玩家投票（赞踩角力）
console.log('───────────────────────────────────────');
console.log('  模拟玩家投票：赞造林斥水，踩砍伐');
console.log('───────────────────────────────────────');

engine.applyVotes([
  { element: 'wood', up: 0.7, down: 0.3 },   // 赞造林
]);

for (let i = 0; i < 3; i++) engine.propagate();

console.log(engine.summary());
console.log('');

// 5. 创建桥梁
console.log('───────────────────────────────────────');
console.log('  五行→NPC 桥梁');
console.log('───────────────────────────────────────');

const bridge = new WuxingNPCBridge(engine);
const climate = bridge.getClimate();
console.log(`  世界气候：${climate}\n`);

const ctx = bridge.getContext();
console.log(`  情绪影响：${ctx.moodImpact.toFixed(2)}`);
console.log(`  户外系数：${ctx.activityModifiers.outdoor.toFixed(2)}`);
console.log(`  生成系数：${ctx.spawnRateMultiplier.toFixed(2)}`);
console.log(`  留存系数：${ctx.retentionMultiplier.toFixed(2)}`);
console.log(`  对话主题：${ctx.dialogueThemes.join('、') || '(安静)'}`);
console.log(`  新职业：${ctx.newOccupations.join('、') || '(无)'}`);

// 6. 生成带五行影响的 NPC
console.log('\n───────────────────────────────────────');
console.log('  五行影响下的 NPC 生成');
console.log('───────────────────────────────────────');

for (let i = 0; i < 3; i++) {
  const npc = bridge.blessNPC(createNPC({ grid: '第二格·生活街' }));
  const p = npc.personality;
  const wtag = npc.tags.find(t => t.startsWith('气候:'));
  console.log(`  ${npc.name} | ${npc.socialRole} | 心情:${npc.state.mood.toFixed(1)} | O${p.openness.toFixed(1)} E${p.extraversion.toFixed(1)} | ${wtag || '(无气候标签)'}`);
}

console.log('\n═══════════════════════════════════════');
console.log('  P3 五行引擎验证完成');
console.log('═══════════════════════════════════════');
