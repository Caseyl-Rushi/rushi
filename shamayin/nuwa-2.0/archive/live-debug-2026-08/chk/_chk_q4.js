const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const checks = [
  ["xMode 默认 lock", s.includes("function clampCamera(elastic, xMode = 'lock')")],
  ["elasticClamp 随缩放", s.includes('const over = 0.5 * STEP * visualScale;')],
  ["STREET_LEADING_MARGIN 常量", s.includes('const STREET_LEADING_MARGIN = 4;') && s.includes('0.5 * STEP - STREET_LEADING_MARGIN * STEP')],
  ["卷首提示", s.includes('卷 首') && s.includes('cell.space.col === -2')],
];
let fail = 0;
for (const [n, c] of checks) { console.log((c ? '✅ ' : '❌ ') + n); if (!c) fail++; }
process.exit(fail ? 1 : 0);
