const fs = require('fs');
const p = 'A:/如是AI/shamayin/nuwa-2.0/docs/如是训练集清单-2026-08-19.md';
let s = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const add = `## 三、生成参数（复现用）—— v2 文生图版（2026-08-19 更新）

> **参考图退役**：不再用《Of Life and Land》图生图——参考图会带出中世纪聚落感，街道结构不对味（Casey 反馈"有点怪怪的"）。改纯文生图，风格锚直接写进描述词。

- 工具：seedream（文生图，无参考图）
- 基础模板：\`低多边形风格插画，等轴测视角，[内容]，五颜六色，明快高饱和，[时间/氛围]，生机勃勃，手绘感\`
- 街道模板：\`低多边形风格插画，等轴测视角，一条温暖的街道，两边是彩色的现代小店，小面馆，便利店，茶馆，暖黄色的灯光，街上有行人在走，[蓝天白云/黄昏深蓝紫天空]，明快高饱和，五颜六色，生机勃勃，手绘感\`
- 关键：现代人间意象（小店/面馆/便利店/行人）——不是聚落/中世纪/古建；无年代感铁律不变`;
if (s.includes('## 三、生成参数（复现用）')) {
  // 替换旧参数节
  const start = s.indexOf('## 三、生成参数（复现用）');
  const end = s.indexOf('## 四、下一步');
  s = s.slice(0, start) + add.trim() + '\n\n' + s.slice(end);
  fs.writeFileSync(p, s.replace(/\n/g, '\r\n'));
  console.log('模板更新 OK');
} else {
  console.log('未匹配参数节');
}
