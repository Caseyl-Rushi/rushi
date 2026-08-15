// 入场修复验证
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };
ok('只打断归位阶段', s.includes('if (scaleAnimId && currentScale === targetScale) {'));
ok('打断后立即场景切换', s.includes('checkSceneSwitch(); render();  // 缩放已到位'));
ok('zoom 中不打断（注释说明）', s.includes('进行中的缩放动画不打断'));
console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
