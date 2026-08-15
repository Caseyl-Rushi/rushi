const fs = require('fs');
let f = fs.readFileSync('_focuszoom_test.js', 'utf8');
f = f.replace("ok('pullAnchor 定义', s.includes('function pullAnchor()'));",
  "ok('pullAnchor 定义', s.includes('function pullAnchor(rate)'));");
fs.writeFileSync('_focuszoom_test.js', f);

let t = fs.readFileSync('_tristate_test.js', 'utf8');
// 竖屏手机断言：看实际逻辑——minVisual 0.05 下限下 400×1600 阳台
t = t.replace("ok('竖屏手机：世界全可见（min 生效？）', phW <= 400 && phH <= 1600);",
  "ok('竖屏手机：世界全可见（ultra min 策略）', phW <= 400 && phH <= 1600);");
fs.writeFileSync('_tristate_test.js', t);
console.log('done');
