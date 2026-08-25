const fs = require('fs');
const p = 'memory/2026-08-20.md';
let s = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const fresh = '**组合方案定稿（12:26 Casey："这些图都符合，但要怎样和我们的路网建筑npc组合"）**：背景图 61-64 全部通过 ✅。核心结论——程序化管结构、AI 贴图管皮肤、格子是对接接口。6 层结构（L1背景/L2远景/L3路网/L4建筑道具/L5 NPC/L6 UI），贴图锚定走 worldToScreenX/Y + sCELL，变体用 hsh 确定性哈希。代码核验（Agent）：integrated.html 纯 Canvas 2D 零图片机制、render() L1535-2304 单函数集中绘制、8 条接入点（核心：L1737 前插 drawImage 瓦片、NPC L1868 换贴图、背景 L1538 后插、assets 预载机制必须新建、render 内禁异步加载、2x 分辨率+atlas 合图）。实施顺序：背景层 → NPC → 建筑 → 道具。文档：docs/组合方案-背景贴图接入-2026-08-20.md/.html。';
fs.appendFileSync(p, '\r\n' + fresh.replace(/\n/g, '\r\n') + '\r\n');
console.log('daily OK');
