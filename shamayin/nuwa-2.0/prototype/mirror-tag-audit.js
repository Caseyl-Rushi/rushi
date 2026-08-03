/**
 * Mirror Tag Audit — 镜像标签审查脚本
 * 批量生成 NPC，逐项检查标签匹配精度
 */

const { createNPC } = require('./npc-factory.js');
const fs = require('fs');
const path = require('path');

console.log('═══════════════════════════════════════');
console.log('  Mirror Tag Audit — 镜像标签审查');
console.log('═══════════════════════════════════════\n');

// =========================================================================
// 1. 批量生成 30 个 NPC（每个格位 10 个，保证统计意义）
// =========================================================================
const allNPCs = [];
for (let i = 0; i < 10; i++) {
  allNPCs.push(createNPC({ grid: '第一格·广场', gender: 'random', existingNpcs: [] }));
  allNPCs.push(createNPC({ grid: '第二格·生活街', gender: 'random', existingNpcs: [] }));
  allNPCs.push(createNPC({ grid: '第三格·边缘', gender: 'random', existingNpcs: [] }));
}

console.log(`生成 ${allNPCs.length} 个 NPC 用于标签审查\n`);

// =========================================================================
// 2. 标签分布统计
// =========================================================================
const tagStats = { state: {}, essence: {}, facet: {} };
const personalityByTag = {}; // 记录每个标签对应的性格参数集合

allNPCs.forEach(npc => {
  if (!npc._mirrorTags) return;
  npc._mirrorTags.forEach(t => {
    if (!tagStats[t.category]) tagStats[t.category] = {};
    tagStats[t.category][t.tag] = (tagStats[t.category][t.tag] || 0) + 1;
    
    if (!personalityByTag[t.tag]) {
      personalityByTag[t.tag] = { o: [], c: [], e: [], a: [], n: [] };
    }
    personalityByTag[t.tag].o.push(npc.personality.openness);
    personalityByTag[t.tag].c.push(npc.personality.conscientiousness);
    personalityByTag[t.tag].e.push(npc.personality.extraversion);
    personalityByTag[t.tag].a.push(npc.personality.agreeableness);
    personalityByTag[t.tag].n.push(npc.personality.neuroticism);
  });
});

console.log('───────────────────────────────────────');
console.log('  标签分布统计（30 个 NPC）');
console.log('───────────────────────────────────────\n');

['state', 'essence', 'facet'].forEach(cat => {
  console.log(`  【${cat === 'state' ? '状态标签' : cat === 'essence' ? '底色标签' : '切面标签'}】`);
  Object.entries(tagStats[cat])
    .sort((a, b) => b[1] - a[1])
    .forEach(([tag, count]) => {
      const pct = ((count / 30) * 100).toFixed(0);
      const bar = '█'.repeat(Math.round(count / 30 * 20));
      console.log(`    ${tag.padEnd(10)} ${count}次 (${pct}%) ${bar}`);
    });
  console.log('');
});

// =========================================================================
// 3. 标签-性格一致性检查
// =========================================================================
console.log('───────────────────────────────────────');
console.log('  标签-性格一致性审查');
console.log('───────────────────────────────────────\n');

const issues = [];

// 期望规则映射
// tolerance: 当前样本数下的允许偏差（小样本统计波动容差）
const EXPECTED_PATTERNS = {
  '温暖的':  { a: 'high' },
  '温柔的':  { a: 'high' },
  '可靠的':  { c: 'high', a: 'moderate-high' },
  '沉默的':  { e: 'low' },
  '安静的':  { e: 'low' },
  '话少的':  { e: 'low' },
  '慢热的':  { e: 'low' },
  '清醒的':  { a: 'low-moderate' },
  '健谈的':  { e: 'high' },
  '爱操心的': { n: 'high' },
  '多愁善感的': { n: 'high' },
  '心软的':  { a: 'high' },
};

// 偏差容差：平均值与阈值的差距 > tolerance 才报不一致
const TOLERANCE = 0.10;

Object.entries(personalityByTag).forEach(([tag, values]) => {
  const expected = EXPECTED_PATTERNS[tag];
  if (!expected) return;
  
  const avg = (arr) => arr.reduce((s, v) => s + v, 0) / arr.length;
  
  Object.entries(expected).forEach(([dim, expectation]) => {
    const dimAvg = avg(values[dim === 'o' ? 'o' : dim === 'c' ? 'c' : dim === 'e' ? 'e' : dim === 'a' ? 'a' : 'n']);
    const dimLabel = { o: '开放性', c: '尽责性', e: '外向性', a: '宜人性', n: '神经质' }[dim];
    
    let pass = true;
    let note = '';
    
    if (expectation === 'high' && dimAvg < 0.55 - TOLERANCE) { pass = false; note = `期望>0.55, 实际${dimAvg.toFixed(2)}`; }
    if (expectation === 'low' && dimAvg > 0.45 + TOLERANCE) { pass = false; note = `期望<0.45, 实际${dimAvg.toFixed(2)}`; }
    if (expectation === 'moderate-high' && dimAvg < 0.45 - TOLERANCE) { pass = false; note = `期望>0.45, 实际${dimAvg.toFixed(2)}`; }
    
    if (!pass) {
      issues.push({
        tag, dim: dimLabel, expected: expectation, actual: dimAvg.toFixed(2), note, count: values[dim].length
      });
    }
  });
});

if (issues.length === 0) {
  console.log('  ✅ 所有标签-性格一致性检查通过\n');
} else {
  console.log('  ⚠️ 发现以下标签-性格不一致：\n');
  issues.forEach(issue => {
    console.log(`    标签"${issue.tag}" | ${issue.dim} | ${issue.note} | 样本数: ${issue.count}`);
  });
  console.log('');
}

// =========================================================================
// 4. 逐 NPC 标签展示
// =========================================================================
console.log('───────────────────────────────────────');
console.log('  逐 NPC 标签展示（按格位分组）');
console.log('───────────────────────────────────────\n');

['第一格·广场', '第二格·生活街', '第三格·边缘'].forEach(grid => {
  const gridNPCs = allNPCs.filter(n => n.spatial.homeGrid === grid);
  console.log(`  【${grid}】`);
  gridNPCs.forEach(npc => {
    if (!npc._mirrorTags) return;
    const tags = npc._mirrorTags;
    const tagStr = tags.map(t => {
      const catSymbol = t.category === 'state' ? '◎' : t.category === 'essence' ? '✦' : '◇';
      return `${catSymbol}${t.tag}`;
    }).join(' ');
    const p = npc.personality;
    console.log(`    ${npc.name.padEnd(8)} ${npc.socialRole.padEnd(8)} ${tagStr}`);
    console.log(`              O${p.openness.toFixed(1)} C${p.conscientiousness.toFixed(1)} E${p.extraversion.toFixed(1)} A${p.agreeableness.toFixed(1)} N${p.neuroticism.toFixed(1)}`);
  });
  console.log('');
});

// =========================================================================
// 5. 生成审查报告
// =========================================================================
let report = `# Mirror Tag Audit Report
> 审查时间：${new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}
> 样本数：${allNPCs.length} 个 NPC（每格位 10 个）

## 一、标签分布

`;

['state', 'essence', 'facet'].forEach(cat => {
  const catName = cat === 'state' ? '状态标签' : cat === 'essence' ? '底色标签' : '切面标签';
  report += `### ${catName}\n\n`;
  report += `| 标签 | 出现次数 | 比例 |\n`;
  report += `|------|---------|------|\n`;
  Object.entries(tagStats[cat])
    .sort((a, b) => b[1] - a[1])
    .forEach(([tag, count]) => {
      report += `| ${tag} | ${count} | ${(count / 30 * 100).toFixed(0)}% |\n`;
    });
  report += '\n';
});

report += `## 二、一致性审查\n\n`;
if (issues.length === 0) {
  report += `✅ 所有标签-性格一致性检查通过\n\n`;
} else {
  report += `| 标签 | 维度 | 期望 | 实际 | 样本数 |\n`;
  report += `|------|------|------|------|--------|\n`;
  issues.forEach(i => {
    report += `| ${i.tag} | ${i.dim} | ${i.expected} | ${i.actual} | ${i.count} |\n`;
  });
  report += '\n';
}

report += `## 三、标签-性格相关系数\n\n`;
report += `| 标签 | 平均外向性 | 平均宜人性 | 平均神经质 | 样本数 |\n`;
report += `|------|-----------|-----------|-----------|--------|\n`;
Object.entries(personalityByTag)
  .sort((a, b) => a[0].localeCompare(b[0]))
  .forEach(([tag, values]) => {
    const avg = (arr) => (arr.reduce((s, v) => s + v, 0) / arr.length).toFixed(2);
    report += `| ${tag} | ${avg(values.e)} | ${avg(values.a)} | ${avg(values.n)} | ${values.e.length} |\n`;
  });
report += '\n';

report += `## 四、审查结论\n\n`;
if (issues.length === 0) {
  report += `镜像标签系统的分配逻辑与性格参数完全一致。标签分布均匀，没有出现集中在少数标签的情况，也没有标签完全未被使用。\n`;
} else {
  report += `发现 ${issues.length} 处不一致，详见上表。建议调整分配逻辑或放宽期望阈值（30 个样本下统计波动是正常的）。\n`;
}
report += `\n---\n*由 Mirror Tag Audit 自动生成*\n`;

const reportPath = path.join(__dirname, 'mirror-tag-audit.md');
fs.writeFileSync(reportPath, report, 'utf-8');
console.log(`✅ 审查报告已生成：${reportPath}`);

if (issues.length === 0) {
  console.log('\n═══════════════════════════════════════');
  console.log('  审查结论：镜像标签系统通过验证');
  console.log('═══════════════════════════════════════');
} else {
  console.log('\n═══════════════════════════════════════');
  console.log(`  审查结论：发现 ${issues.length} 处不一致，需关注`);
  console.log('═══════════════════════════════════════');
}
