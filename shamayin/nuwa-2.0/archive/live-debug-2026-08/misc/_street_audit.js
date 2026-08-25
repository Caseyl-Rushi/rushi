// 街道代码体检：抽取关键函数现状，检查残留/冲突/死代码
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

console.log('===== 1. clampCamera 街道部分 =====');
const ccStart = s.indexOf('function clampCamera()');
const ccEnd = s.indexOf('\n  }', ccStart) + 4;
console.log(s.substring(ccStart, Math.min(ccEnd + 200, s.length)));

console.log('\n===== 2. checkSceneSwitch 街道初始 =====');
const csIdx = s.indexOf("sceneMode === 'street'", s.indexOf('sceneMode = \'street\''));
// 找 checkSceneSwitch 内的街道分支
const csw = s.indexOf('function checkSceneSwitch');
const cswSeg = s.substring(csw, csw + 6000);
const stIdx = cswSeg.indexOf("if (sceneMode === 'street')");
console.log(cswSeg.substring(stIdx, stIdx + 900));

console.log('\n===== 3. minVisual =====');
const mv = s.indexOf('const minVisual');
console.log(s.substring(mv, mv + 700));

console.log('\n===== 4. calcCellSize 街道 =====');
const cc2 = s.indexOf('function calcCellSize');
console.log(s.substring(cc2, cc2 + 900));

console.log('\n===== 5. pullAnchor =====');
const pa = s.indexOf('function pullAnchor');
console.log(s.substring(pa, pa + 700));

console.log('\n===== 6. 残留检查 =====');
const checks = [
  ['旧硬限制残留 minX', 'const minX = 0.5 * STEP'],
  ['旧一屏范围残留 halfScreenW', 'halfScreenW'],
  ['旧右0.7锚定 lo', 'vwC * 0.7'],
  ['旧 44 行残留', '44 * STEP'],
  ['旧 +2STEP 残留', '(vh + 2 * STEP)'],
  ['旧 0.15 下限残留', 'Math.max(0.15'],
  ['旧中心 worldH/2 残留(街道)', 'worldH / 2'],
  ['pull 0.2 残留', 'rate || 0.2'],
  ['settle 0.3 残留', 'pullAnchor(0.3)'],
];
for (const [n, t] of checks) {
  const cnt = s.split(t).length - 1;
  console.log((cnt > 0 ? '⚠️ ' : '✅ ') + n + ': ' + cnt + ' 处');
}
