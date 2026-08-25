// 冬藏发布延迟 自检
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };
// 与 integrated.html 同款计算
function delayOf(heat) {
  if (heat >= 20 && heat < 40) return 1500 + (40 - heat) * 50;
  return 0;
}
ok('春生 80 → 即时', delayOf(80) === 0);
ok('夏长 60 → 即时', delayOf(60) === 0);
ok('秋敛 40 → 即时（边界不含）', delayOf(40) === 0);
ok('冬藏 39 → 1550ms', delayOf(39) === 1550);
ok('冬藏 30 → 2000ms', delayOf(30) === 2000);
ok('冬藏 20 → 2500ms', delayOf(20) === 2500);
ok('寂灭 19 → 即时（无声本身即是表达）', delayOf(19) === 0);
ok('区间单调：热量越低延迟越长', delayOf(20) > delayOf(30) && delayOf(30) > delayOf(39));
console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
