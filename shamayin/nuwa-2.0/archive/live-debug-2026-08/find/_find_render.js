const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 找街道渲染主循环（FG 内）
const keys = ["'street'", 'sCELL', 'cells.forEach', 'for (const cell'];
const lines = s.split('\n');
let inStreet = false;
lines.forEach((l, i) => {
  if (l.includes("sceneMode === 'street'")) console.log((i + 1) + ': ' + l.trim().substring(0, 100));
  if (l.includes('cells.forEach') || l.includes('for (const cell')) console.log((i + 1) + ': ' + l.trim().substring(0, 100));
  if (l.includes('sCELL = ') || l.includes('sCELL=')) console.log((i + 1) + ': ' + l.trim().substring(0, 100));
});
