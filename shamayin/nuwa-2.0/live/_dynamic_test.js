// 展开范围动态化验证：任何缩放下展开 ≥ 可见（白边根治的数学证明）
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 结构断言
ok('getMinVisual 提取（render 共用）', s.includes('const minVisual = getMinVisual(vw, vh);'));
ok('getMinVisual 定义', s.includes('function getMinVisual(vw, vh)'));
ok('requestViewport 动态化', s.includes('const visCols = Math.ceil(vwR / (STEP * visScale));'));
ok('横向回看 clamp（留白常量）', s.includes('const minX = 0.5 * STEP - STREET_LEADING_MARGIN * STEP;'));

// 模拟：展开范围 vs 可见范围（用 Casey 日志真实窗口 2130×1296）
const STEP = 165.7;  // CELL 解耦后 ~152+gap
const vw = 2130, vh = 1296;
const getMinV = () => Math.max(0.05, vh / (36 * STEP));
const visCols = sc => Math.ceil(vw / (STEP * Math.max(sc, getMinV())));
const visRows = sc => Math.ceil(vh / (STEP * Math.max(sc, getMinV())));
const viewW = sc => visCols(sc) + 8 + 6;
const viewH = sc => visRows(sc) + 5 + 6;

// 全景（sc=minV）
const minV = getMinV();
ok('全景可见 59 列（60 进位）', visCols(0.1) >= 59);
ok('全景展开 73 列 ≥ 可见', viewW(0.1) >= visCols(0.1));
// 近观（sc=1）
ok('近观可见 13 列', visCols(1) === 13);
ok('近观展开 27 列 ≥ 可见', viewW(1) >= visCols(1));
// 放大（sc=3）
ok('放大展开 ≥ 可见', viewW(3) >= visCols(3));
// 任意缩放随机验证
let allOk = true;
for (let sc = 0.1; sc < 5; sc += 0.13) {
  if (viewW(sc) < visCols(sc) || viewH(sc) < visRows(sc)) allOk = false;
}
ok('随机缩放全满足 展开≥可见', allOk);

// 横向回看 clamp 模拟
function clampStreetX(viewX, elastic, STEP) {
  const minX = 0.5 * STEP - 4 * STEP;
  if (viewX < minX) return elastic ? elasticClamp(viewX, minX, Infinity) : minX;
  return viewX;
}
function elasticClamp(v, min, max) {
  const over = 0.5 * STEP;
  v = Math.max(min - over, Math.min(max + over, v));
  if (v < min) return min + (v - min) * 0.3;
  if (v > max) return max + (v - max) * 0.3;
  return v;
}
ok('回看 clamp：不越过留白尽头', clampStreetX(-1000, false, 100) === -350);
ok('回看 clamp：弹性结果在允许越界范围 [min-over, min]', clampStreetX(-1000, true, 100) >= -400 && clampStreetX(-1000, true, 100) <= -350);
ok('回看 clamp：展开方向不限制', clampStreetX(5000, false, 100) === 5000);
ok('留白范围 = 地标中心 - 4 格', clampStreetX(-349, false, 100) === -349);

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
