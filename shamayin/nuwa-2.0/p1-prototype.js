/**
 * p1-prototype.js — P1 原型验证
 * 生成 10 个 NPC 样本，输出到文件和控制台
 * 
 * 用法：node p1-prototype.js
 */

const { createNPC, createBatch } = require('./npc-factory.js');
const fs = require('fs');
const path = require('path');

console.log('═══════════════════════════════════════');
console.log('  女娲 2.0 · P1 原型 — NPC 工厂验证');
console.log('═══════════════════════════════════════\n');

// =========================================================================
// 生成 10 个 NPC 样本，覆盖三个格位
// =========================================================================

console.log('正在生成 10 个 NPC 样本...\n');

const samples = [
  // 广场 x3
  createNPC({ grid: '第一格·广场', gender: 'male' }),
  createNPC({ grid: '第一格·广场', gender: 'female' }),
  createNPC({ grid: '第一格·广场', gender: 'random' }),
  
  // 生活街 x4
  createNPC({ grid: '第二格·生活街', gender: 'female' }),
  createNPC({ grid: '第二格·生活街', gender: 'male' }),
  createNPC({ grid: '第二格·生活街', gender: 'random' }),
  createNPC({ grid: '第二格·生活街', gender: 'random' }),
  
  // 边缘 x3
  createNPC({ grid: '第三格·边缘', gender: 'male' }),
  createNPC({ grid: '第三格·边缘', gender: 'female' }),
  createNPC({ grid: '第三格·边缘', gender: 'random' }),
];

// =========================================================================
// 输出结果
// =========================================================================

// 1. 简要摘要
console.log('───────────────────────────────────────');
console.log('  NPC 简要摘要');
console.log('───────────────────────────────────────\n');
samples.forEach((npc, i) => {
  const p = npc.personality;
  const mood = npc.state.mood > 0 ? '+' + npc.state.mood.toFixed(1) : npc.state.mood.toFixed(1);
  console.log(`[${i + 1}] ${npc.summary()}`);
  console.log(`    性格: O${p.openness.toFixed(2)} C${p.conscientiousness.toFixed(2)} E${p.extraversion.toFixed(2)} A${p.agreeableness.toFixed(2)} N${p.neuroticism.toFixed(2)}`);
  console.log(`    状态: 心情${mood} | 健康${(npc.state.health * 100).toFixed(0)}% | ${npc.state.busy ? '忙碌' : '空闲'} | ${npc.state.currentLocation}`);
  console.log(`    日程: ${npc.schedule.daily.length} 个时段 | 流动者: ${npc.spatial.isRoamer ? '是' : '否'}`);
  console.log(`    关系: ${npc.relationships.length} 人 | 标签: ${npc.tags.join(', ')}`);
  console.log('');
});

// 2. 完整描述
console.log('───────────────────────────────────────');
console.log('  NPC 完整描述（前 3 个样本）');
console.log('───────────────────────────────────────\n');
samples.slice(0, 3).forEach((npc, i) => {
  console.log(npc.describe());
  console.log('');
});

// 3. 统计
const gridCount = {};
samples.forEach(npc => {
  gridCount[npc.spatial.homeGrid] = (gridCount[npc.spatial.homeGrid] || 0) + 1;
});
console.log('───────────────────────────────────────');
console.log('  统计');
console.log('───────────────────────────────────────');
Object.entries(gridCount).forEach(([grid, count]) => {
  console.log(`  ${grid}: ${count} 人`);
});

const roamerCount = samples.filter(n => n.spatial.isRoamer).length;
const avgAge = samples.reduce((s, n) => s + n.age, 0) / samples.length;
const avgExtraversion = samples.reduce((s, n) => s + n.personality.extraversion, 0) / samples.length;
const avgAgreeableness = samples.reduce((s, n) => s + n.personality.agreeableness, 0) / samples.length;

console.log(`  流动者: ${roamerCount} 人`);
console.log(`  平均年龄: ${avgAge.toFixed(1)} 岁`);
console.log(`  平均外向性: ${avgExtraversion.toFixed(2)}`);
console.log(`  平均宜人性: ${avgAgreeableness.toFixed(2)}`);
console.log(`  总关系数: ${samples.reduce((s, n) => s + n.relationships.length, 0)}`);
console.log('');

// =========================================================================
// 4. 格位气质验证：广场外向性是否偏高，边缘是否偏低
// =========================================================================
console.log('───────────────────────────────────────');
console.log('  格位气质验证');
console.log('───────────────────────────────────────');
['第一格·广场', '第二格·生活街', '第三格·边缘'].forEach(grid => {
  const gridNpcs = samples.filter(n => n.spatial.homeGrid === grid);
  if (gridNpcs.length === 0) return;
  const avgE = gridNpcs.reduce((s, n) => s + n.personality.extraversion, 0) / gridNpcs.length;
  const eValues = gridNpcs.map(n => n.personality.extraversion.toFixed(2)).join(', ');
  console.log(`  ${grid}: 平均外向性 ${avgE.toFixed(2)} (${eValues})`);
});

// 预期：
//   广场 > 0.6（偏外向）
//   生活街 ≈ 0.5（居中）
//   边缘 < 0.4（偏安静）
const plazaExtra = samples.filter(n => n.spatial.homeGrid === '第一格·广场')
  .reduce((s, n) => s + n.personality.extraversion, 0) / 3;
const edgeExtra = samples.filter(n => n.spatial.homeGrid === '第三格·边缘')
  .reduce((s, n) => s + n.personality.extraversion, 0) / 3;

if (plazaExtra > 0.6 && edgeExtra < 0.4) {
  console.log('  ✅ 格位气质分布符合预期：广场偏外向，边缘偏安静');
} else {
  console.log(`  ⚠️ 格位气质分布偏差：广场=${plazaExtra.toFixed(2)}, 边缘=${edgeExtra.toFixed(2)}`);
  console.log('     说明：小样本（各 3 人）下偏差属于正常波动');
}
console.log('');

// =========================================================================
// 5. 生成 Markdown 报告
// =========================================================================

let mdReport = `# 女娲 2.0 · P1 原型验证报告
> 生成时间：${new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}
> 样本数：10 个 NPC，跨越三个街道格

---

## NPC 样本总览

| # | 姓名 | 格位 | 社会角色 | 口头禅 | 外向性 | 宜人性 |
|---|------|------|----------|--------|--------|--------|
`;

samples.forEach((npc, i) => {
  const p = npc.personality;
  mdReport += `| ${i + 1} | ${npc.name} | ${npc.spatial.homeGrid.replace('·', '')} | ${npc.socialRole} | "${npc.speech.catchphrase}" | ${p.extraversion.toFixed(2)} | ${p.agreeableness.toFixed(2)} |\n`;
});

mdReport += `
## 统计

| 指标 | 值 |
|------|-----|
| 样本数 | 10 |
| 流动者 | ${roamerCount} |
| 平均年龄 | ${avgAge.toFixed(1)} 岁 |
| 平均外向性 | ${avgExtraversion.toFixed(2)} |
| 平均宜人性 | ${avgAgreeableness.toFixed(2)} |
| 总关系数 | ${samples.reduce((s, n) => s + n.relationships.length, 0)} |

## 格位气质验证

| 格位 | 平均外向性 | 期望值 |
|------|-----------|--------|
| 第一格·广场 | ${plazaExtra.toFixed(2)} | > 0.6 |
| 第二格·生活街 | ${(samples.filter(n => n.spatial.homeGrid === '第二格·生活街').reduce((s, n) => s + n.personality.extraversion, 0) / 4).toFixed(2)} | ≈ 0.5 |
| 第三格·边缘 | ${edgeExtra.toFixed(2)} | < 0.4 |

## NPC 完整档案（前 3 名）

`;

samples.slice(0, 3).forEach((npc, i) => {
  const p = npc.personality;
  const s = npc.speech;
  mdReport += `### ${i + 1}. ${npc.name}（${npc.socialRole}）

- **职业**：${npc.occupation}
- **年龄**：${npc.age} 岁
- **格位**：${npc.spatial.homeGrid}${npc.spatial.isRoamer ? '（流动）' : ''}
- **位置**：${npc.spatial.homeLocation}
- **性格**：开放性 ${p.openness.toFixed(2)} / 尽责性 ${p.conscientiousness.toFixed(2)} / 外向性 ${p.extraversion.toFixed(2)} / 宜人性 ${p.agreeableness.toFixed(2)} / 神经质 ${p.neuroticism.toFixed(2)}
- **说话风格**：${s.tone.join('/')} | 语速${s.pace} | 主题：${s.favoriteThemes.join('、')}
- **口头禅**：*"${s.catchphrase}"*
- **日程**：${npc.schedule.daily.length} 个时段
- **关系**：与 ${npc.relationships.length} 人有联系
- **状态**：心情 ${npc.state.mood.toFixed(1)} | 健康 ${(npc.state.health * 100).toFixed(0)}% | ${npc.state.currentActivity}

`;
});

mdReport += `---
*报告由女娲 2.0 P1 原型自动生成。样本数据仅供内部验证，不作为最终 NPC。*
`;

// 写出 Markdown 报告
const reportPath = path.join(__dirname, 'p1-原型验证报告.md');
fs.writeFileSync(reportPath, mdReport, 'utf-8');
console.log(`✅ 报告已生成：${reportPath}`);

// =========================================================================
// 6. 生成 JSON 样本（便于程序读取）
// =========================================================================
const jsonPath = path.join(__dirname, 'p1-samples.json');
// 保存时排除循环引用（relationships 中引用了其他 NPC）
const sanitized = samples.map(npc => ({
  ...npc,
  relationships: npc.relationships.map(r => ({
    targetId: r.targetId,
    type: r.type,
    affinity: r.affinity,
  })),
}));
fs.writeFileSync(jsonPath, JSON.stringify(sanitized, null, 2), 'utf-8');
console.log(`✅ 样本 JSON 已生成：${jsonPath}`);

console.log('\n═══════════════════════════════════════');
console.log('  P1 原型验证完成');
console.log('═══════════════════════════════════════');
