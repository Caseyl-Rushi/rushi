const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };
// FG init 顺序验证（用注册后的区域）
const i = s.indexOf("T.register('浮光'");
const initStart = s.lastIndexOf('function init() {', i);
const seg = s.substring(initStart, initStart + 200);
ok('注册在 resize 前（FG）', seg.indexOf("T.register('浮光'") > seg.indexOf('cv = document.getElementById'));
ok('resize 移到注册后', s.indexOf('resize(); window.addEventListener(\'resize\', resize);  // 注册完成后', i) > 0);
ok('resize 在 checkSceneSwitch 前', s.indexOf('resize(); window.addEventListener', i) < s.indexOf('checkSceneSwitch();', i));
console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
