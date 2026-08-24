// 完整体检②：过严交互判定 + 死代码残留
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');

console.log('===== A. 过严交互判定（"恰好/必须命中"类）=====');
lines.forEach((l, i) => {
  if ((l.includes('=== 0') || l.includes('exactly') || l.includes('恰好') || l.includes('精确命中')) && (l.includes('col') || l.includes('row') || l.includes('cell') || l.includes('npc'))) {
    console.log((i + 1) + ': ' + l.trim().substring(0, 130));
  }
});
// getCellAtView / 中心格类判定
lines.forEach((l, i) => {
  if (l.includes('getCellAtView') || (l.includes('getCell(') && l.includes('click'))) {
    console.log((i + 1) + ': ' + l.trim().substring(0, 130));
  }
});

console.log('\n===== B. 疑似死代码（定义了但少用）=====');
const defined = {};
lines.forEach((l, i) => {
  const m = l.match(/const ([A-Za-z_$][A-Za-z0-9_$]*)\s*=\s*(?!function)/);
  if (m) defined[m[1]] = (defined[m[1]] || 0) + 1;
});
const used = {};
lines.forEach((l, i) => {
  const m2 = l.matchAll(/\b([A-Za-z_$][A-Za-z0-9_$]*)\b/g);
  for (const mm of m2) used[mm[1]] = (used[mm[1]] || 0) + 1;
});
let suspects = [];
for (const [name, defs] of Object.entries(defined)) {
  // 定义处不算使用（粗略）
  const useCnt = (used[name] || 0) - defs;
  if (useCnt <= 0 && name.length > 2) suspects.push(name);
}
console.log('疑似只定义未使用:', suspects.slice(0, 30).join(', '));
