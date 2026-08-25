const fs = require('fs');
// _cc_test
let c = fs.readFileSync('_cc_test.js', 'utf8');
c = c.replace("ok('clampCamera 定义（elastic 参数）', s.includes('function clampCamera(elastic) {'));",
  "ok('clampCamera 三态签名', s.includes('function clampCamera(elastic, xMode) {'));");
c = c.replace("ok('render 统一调用', s.includes('clampCamera(false, \"free\")'));",
  "ok('render 统一调用（横向自由）', s.includes(\"clampCamera(false, 'free');  // 渲染帧\"));");
c = c.replace("ok('pan 阳台调用（弹性）', s.includes('clampCamera(true);  // 拖拽中：弹性回弹（软）'));",
  "ok('pan 阳台调用（拖拽弹性）', s.includes('clampCamera(dx !== 0 || dy !== 0);'));");
c = c.replace("ok('pan 街道调用（弹性）', s.includes('clampCamera(true);  // 拖拽中：弹性回弹（软）'));",
  "ok('pan 街道调用（弹性/松手硬锁）', s.includes(\"clampCamera(dx !== 0 || dy !== 0, dx !== 0 || dy !== 0 ? 'elastic' : 'lock');\"));");
fs.writeFileSync('_cc_test.js', c);

// _unifyv2_test
let u = fs.readFileSync('_unifyv2_test.js', 'utf8');
u = u.replace("ok('pullAnchor 柔和 + 即时 clamp', s.includes('const pull = rate || 0.15;') && s.includes('clampCamera();'));",
  "ok('pullAnchor 柔和 + 即时 clamp（横向自由）', s.includes('const pull = rate || 0.15;') && s.includes(\"clampCamera(false, 'free');\"));");
fs.writeFileSync('_unifyv2_test.js', u);

// _unify_test
let t = fs.readFileSync('_unify_test.js', 'utf8');
t = t.replace("ok('clampCamera(elastic) 签名', s.includes('function clampCamera(elastic) {'));",
  "ok('clampCamera 三态签名', s.includes('function clampCamera(elastic, xMode) {'));");
t = t.replace("ok('pan 拖拽中弹性（阳台）', s.includes('clampCamera(true);  // 拖拽中：弹性回弹（软）'));",
  "ok('pan 拖拽中弹性（阳台）', s.includes('clampCamera(dx !== 0 || dy !== 0);'));");
t = t.replace("ok('松手/缩放硬锁回正（默认参数）', s.includes('clampCamera();'));",
  "ok('松手回正（pan(0,0) 硬锁）', s.includes('FG.pan(0,0);') || s.includes('FG.pan(0,0)'));");
fs.writeFileSync('_unify_test.js', t);

// _v4_test
let v = fs.readFileSync('_v4_test.js', 'utf8');
v = v.replace("ok('render 每帧 clampCamera（房间）', s.includes(\"if (sceneMode === 'balcony' || sceneMode === 'street') clampCamera();\"));",
  "ok('render 每帧 clampCamera（横向自由）', s.includes(\"if (sceneMode === 'balcony' || sceneMode === 'street') clampCamera(false, 'free');\"));");
fs.writeFileSync('_v4_test.js', v);
console.log('4 tests updated');
