const fs = require('fs');
const p = 'memory/2026-08-20.md';
let s = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const fresh = '**背景图定方向（12:14 Casey 纠正："如是是长卷，平面图+斜45°建筑，不需要景深图，只要背景图"）**：弃街巷景深场景（58-60 作废）。生成 4 张纯背景——61 白天天空 / 62 黄昏天空 / 63 夜晚天空（深蓝紫+星月）/ 64 远景层（远山远树+草地小路），横向长卷构图、无建筑无街道无人，待筛选。';
fs.appendFileSync(p, '\r\n' + fresh.replace(/\n/g, '\r\n') + '\r\n');
console.log('daily OK');
