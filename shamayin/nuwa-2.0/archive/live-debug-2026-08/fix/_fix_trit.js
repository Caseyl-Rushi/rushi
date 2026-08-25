const fs = require('fs');
let t = fs.readFileSync('_tristate_test.js', 'utf8');
t = t.replace("ok('惯性设备阻尼', s.includes(\"('ontouchstart'in window)?0.92:0.97\"));",
  "ok('惯性设备阻尼（加快衰减）', s.includes(\"('ontouchstart'in window)?0.88:0.93\"));");
fs.writeFileSync('_tristate_test.js', t);
console.log('tristate fixed');
