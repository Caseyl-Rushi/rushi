const fs = require('fs');
const p = 'A:/如是AI/shamayin/nuwa-2.0/docs/如是世界-街道架构部署-2026-08-15.md';
let s = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const add = `
### 参考范例：大富翁4（2026-08-15 晚 Casey 联想）

- 大富翁4 = "城市抽象框架"的成熟范例：一圈路径 + 地名/地标格位（王府井/外滩/西关）——**不是街道复刻，是"点的抽象"**
- 证明：**抽象到只剩一条路径 + 几个地标点，地域感依然成立**
- 启示：如是初始框架可以极简（主街 + 地标位 + 拾光板位）——**克制不是简陋，是给识别留空间**——地标与命名承担地域识别
`;
if (s.includes('### 参考范例：大富翁4')) {
  console.log('已存在');
} else if (s.includes('### 地图生长逻辑')) {
  s = s.replace('### 地图生长逻辑', add + '\n### 地图生长逻辑');
  fs.writeFileSync(p, s.replace(/\n/g, '\r\n'));
  console.log('参考范例记录 OK（插在地图生长逻辑前）');
} else {
  // 找不到锚点：追加到文档末尾（在"待研究"或末尾前）
  s = s.replace(/\n*$/, '\n' + add);
  fs.writeFileSync(p, s.replace(/\n/g, '\r\n'));
  console.log('参考范例记录 OK（追加末尾）');
}
