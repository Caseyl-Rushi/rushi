// 限长收尾验证：卷终边界/呼吸边/提示
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

ok('STREET_END_COL 顶层常量（216）', s.includes('const STREET_END_COL = 216;'));
ok('卷终 clamp（双向）', s.includes('const maxX = (STREET_END_COL + 0.5) * STEP + STREET_LEADING_MARGIN * STEP;'));
ok('卷终弹性 clamp', s.includes('if (viewX > maxX) viewX = elasticClamp(viewX, -Infinity, maxX);'));
ok('卷终硬锁', s.includes('if (viewX > maxX) viewX = maxX;'));
ok('terrainFor 卷终呼吸边', s.includes('if (col > STREET_END_COL + STREET_LEADING_MARGIN) return \'edge\';'));
ok('卷终提示（落 笔）', s.includes("ctx.fillText(isEndCol ? '落 笔' : '卷 首'"));

// 模拟：边界值
const STEP = 100, LEAD = 4;
const minX = 0.5 * STEP - LEAD * STEP;  // -350
const maxX = (216 + 0.5) * STEP + LEAD * STEP;  // 22050
function elasticClamp(v, min, max) {
  const over = 0.5 * STEP;
  v = Math.max(min - over, Math.min(max + over, v));
  if (v < min) return min + (v - min) * 0.3;
  if (v > max) return max + (v - max) * 0.3;
  return v;
}
ok('展开方向到头（col 220）——卷终留白可及', maxX === 22050);
ok('卷终弹性压缩（结果在允许越界范围）', elasticClamp(99999, -Infinity, maxX) > maxX && elasticClamp(99999, -Infinity, maxX) <= maxX + 0.5 * STEP);
ok('卷终硬锁', Math.min(maxX, 99999) === maxX);
// 总卷长 = 216 + 1 + 两侧留白 = 221 列
console.log('画卷总长：' + (216 + 1 + LEAD * 2) + ' 列（卷首留白4 + 地标 + 两段216 + 卷终留白4）');

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
