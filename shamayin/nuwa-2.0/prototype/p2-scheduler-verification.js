/**
 * p2-scheduler-verification.js — P2 调度器验证
 * 
 * 测试：
 *   1. 时钟推进
 *   2. NPC 注册 + 时间槽切换
 *   3. 位置索引
 *   4. 多人碰撞事件
 *   5. 梅阿姨 5 点包子
 */

const { createNPC } = require('./npc-factory.js');
const { GameClock, NPCScheduler, EventGenerator, checkSpecialSchedules } = require('./npc-scheduler.js');

console.log('═══════════════════════════════════════');
console.log('  女娲 2.0 · P2 调度器验证');
console.log('═══════════════════════════════════════\n');

// 1. 创建时钟（快速模式：1 秒 = 15 游戏分钟，方便测试）
const clock = new GameClock({
  minutesPerGameHour: 0.1, // 超快：1 现实秒 = 10 游戏小时，用于验证
  gameYear: 1, gameMonth: 1, gameDay: 1, gameHour: 6,
});

// 2. 生成测试 NPC
const npcs = [
  createNPC({ grid: '第二格·生活街' }),   // 店主类
  createNPC({ grid: '第二格·生活街' }),   // 茶馆/店主
  createNPC({ grid: '第一格·广场' }),     // 广场
  createNPC({ grid: '第三格·边缘' }),     // 边缘
  createNPC({ grid: '第二格·生活街' }),   // 生活街
];

console.log('注册 NPC:');
npcs.forEach(n => console.log(`  ${n.name} (${n.socialRole}) — 位置: ${n.spatial.homeLocation}`));
console.log('');

// 3. 创建调度器
const scheduler = new NPCScheduler(clock);
scheduler.registerAll(npcs);

// 4. 验证初始状态
console.log('───────────────────────────────────────');
console.log('  初始状态（6:00）');
console.log('───────────────────────────────────────');
const snap1 = scheduler.snapshot();
snap1.forEach(s => console.log(`  ${s.name.padEnd(8)} | ${s.at.padEnd(10)} | ${s.doing.padEnd(10)} | 可交互: ${s.interactable ? '是' : '否'}`));
console.log('');

// 5. 跳转到中午 12:00（工作时间）
clock.skipTo(12, 0);
scheduler.tick();
console.log('───────────────────────────────────────');
console.log('  跳转至 12:00（午休）');
console.log('───────────────────────────────────────');
const snap2 = scheduler.snapshot();
snap2.forEach(s => console.log(`  ${s.name.padEnd(8)} | ${s.at.padEnd(10)} | ${s.doing.padEnd(10)} | 可交互: ${s.interactable ? '是' : '否'}`));
console.log('');

// 6. 跳转到下午 5:00（梅阿姨时间）
clock.skipTo(17, 0);
scheduler.tick();
console.log('───────────────────────────────────────');
console.log('  跳转至 17:00（下午）');
console.log('───────────────────────────────────────');
const snap3 = scheduler.snapshot();
snap3.forEach(s => console.log(`  ${s.name.padEnd(8)} | ${s.at.padEnd(10)} | ${s.doing.padEnd(10)} | 可交互: ${s.interactable ? '是' : '否'}`));
console.log('');

// 7. 检查特殊日程
console.log('───────────────────────────────────────');
console.log('  特殊日程触发检查');
console.log('───────────────────────────────────────');
const specials = checkSpecialSchedules(clock, scheduler);
if (specials.length > 0) {
  specials.forEach(s => console.log(`  🎯 ${s.npcId}: ${s.schedule} → ${s.event.description.slice(0, 40)}...`));
} else {
  console.log('  (当前时间未触发特殊日程)');
}

// 8. 验证：重新跳到 17:00 整（如果能匹配到退休类 NPC）
console.log('');
clock.skipTo(17, 0);
scheduler.tick();
const specials2 = checkSpecialSchedules(clock, scheduler);
console.log('───────────────────────────────────────');
console.log(`  17:00 特殊日程: ${specials2.length > 0 ? '✅ 触发' + specials2.map(s => ' ' + s.schedule).join('') : '(无退休类NPC)'}`);

// 9. 跳转到深夜 23:00（睡眠时间）
clock.skipTo(23, 0);
scheduler.tick();
console.log('───────────────────────────────────────');
console.log('  跳转至 23:00（睡眠）');
console.log('───────────────────────────────────────');
const snap4 = scheduler.snapshot();
snap4.forEach(s => console.log(`  ${s.name.padEnd(8)} | ${s.at.padEnd(10)} | ${s.doing.padEnd(10)} | 可交互: ${s.interactable ? '是' : '否'}`));
console.log('');

// 10. 事件生成器
console.log('───────────────────────────────────────');
console.log('  事件生成器扫描');
console.log('───────────────────────────────────────');
const generator = new EventGenerator(scheduler);
const events = generator.scan();
if (events.length > 0) {
  events.forEach(e => console.log(`  📋 ${e.type}: ${e.description.slice(0, 60)}`));
} else {
  console.log('  (当前未触发事件 — 需要时钟推进后重新扫描)');
}
console.log('');

// 11. 位置索引验证
console.log('───────────────────────────────────────');
console.log('  位置索引');
console.log('───────────────────────────────────────');
const locs = scheduler.locationIndex;
for (const [loc, ids] of locs) {
  if (ids.length > 0) {
    const names = ids.map(id => scheduler.getNPCState(id)?.npc?.name || '?').join(', ');
    console.log(`  ${loc.padEnd(12)} → ${names}`);
  }
}

console.log('\n═══════════════════════════════════════');
console.log('  P2 调度器验证完成');
console.log('═══════════════════════════════════════');
