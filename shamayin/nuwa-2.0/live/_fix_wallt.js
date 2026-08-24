const fs = require('fs');
let w = fs.readFileSync('_wall_test.js', 'utf8');
w = w.replace("ok('settle 超时保护', s.includes('++settleFrames > 300'));",
  "ok('settle 超时保护（函数属性 5s）', s.includes('Date.now() - settleAnchor._t0 > 5000'));");
fs.writeFileSync('_wall_test.js', w);
console.log('wall_test updated');
