const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');
// 所有 36 行相关（街道逻辑）
lines.forEach((l, i) => {
  if (l.includes('36') && (l.includes('STEP') || l.includes('STREET') || l.includes('row') || l.includes('18') || l.includes('minV') || l.includes('worldH') || l.includes('vh /'))) {
    console.log((i + 1) + ': ' + l.trim().substring(0, 120));
  }
});
// STREET_ROWS 使用点
console.log('\n--- STREET_ROWS 使用点 ---');
lines.forEach((l, i) => {
  if (l.includes('STREET_ROWS')) console.log((i + 1) + ': ' + l.trim().substring(0, 110));
});
