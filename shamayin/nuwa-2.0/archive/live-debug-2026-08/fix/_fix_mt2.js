const fs = require('fs');
let m = fs.readFileSync('_matrix_test.js', 'utf8');
m = m.replace("ok('游戏日做种子', s.includes('Math.floor((CL.getTick ? CL.getTick() : 0) / 96)'));",
  "ok('场景进入时生成（进入时间记录）', s.includes('contractEnter = Date.now()'));");
m = m.replace("ok('呼吸若隐若现', s.includes('Math.sin(now / 1500 + phase)'));",
  "ok('呼吸若隐若现（显示区）', s.includes('Math.sin(now / 1600 + phase)'));");
m = m.replace("ok('缓慢漂移', s.includes('Math.sin(now / 2600 + phase * 1.7)'));",
  "ok('掉落落定动画', s.includes('1 - Math.pow(1 - prog, 3)'));");
fs.writeFileSync('_matrix_test.js', m);
console.log('matrix_test updated');
