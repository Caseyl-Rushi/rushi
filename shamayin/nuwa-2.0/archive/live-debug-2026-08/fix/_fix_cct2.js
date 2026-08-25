const fs = require('fs');
// _cc_test 更新
let c = fs.readFileSync('_cc_test.js', 'utf8');
c = c.replace("ok('clampCamera 定义', s.includes('function clampCamera() {'));",
  "ok('clampCamera 定义（elastic 参数）', s.includes('function clampCamera(elastic) {'));");
c = c.replace("ok('pan 阳台调用', s.includes('clampCamera();  // 自适应锁边'));",
  "ok('pan 阳台调用（弹性）', s.includes('clampCamera(true);  // 拖拽中：弹性回弹（软）'));");
c = c.replace("ok('pan 街道调用', s.includes('viewY -= dy / visualScale;\n      clampCamera();'));",
  "ok('pan 街道调用（弹性）', s.includes('viewY -= dy / visualScale;\n      clampCamera(true);'));");
c = c.replace("ok('点击换算纯净（无补偿）', !s.includes('liftY'));",
  "ok('点击换算走统一公式', s.includes('const worldPX = screenToWorldX(ex);'));");
fs.writeFileSync('_cc_test.js', c);
console.log('cc updated');

// _lift2_test 断言清单
const l = fs.readFileSync('_lift2_test.js', 'utf8');
const lines = l.split('\n');
lines.forEach((x, i) => {
  if (x.includes("ok('") && !x.includes('const ok')) console.log((i + 1) + ': ' + x.trim().substring(0, 110));
});
