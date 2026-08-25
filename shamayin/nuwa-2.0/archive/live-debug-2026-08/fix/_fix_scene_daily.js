const fs = require('fs');
const p = 'memory/2026-08-20.md';
let s = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const fresh = '**场景/背景重启（12:10 Casey："现在尝试生成场景、背景图"）**：吸收教训（非一字排开立面、非聚落感），按"巷子纵深+生活气息"文生图 3 张——58 白天暖巷 / 59 黄昏巷 / 60 夜晚彩巷，待筛选。';
fs.appendFileSync(p, '\r\n' + fresh.replace(/\n/g, '\r\n') + '\r\n');
console.log('daily OK');
