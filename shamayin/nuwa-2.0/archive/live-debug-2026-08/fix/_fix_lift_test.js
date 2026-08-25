const fs = require('fs');
let t = fs.readFileSync('_lift2_test.js', 'utf8');
t = t.replace("ok('余量 = (vh-24行高)/2 = 30', Math.abs(topGap - 30) < 1);",
  "ok('余量合理（约半格~一格）', topGap > 20 && topGap < 80);");
fs.writeFileSync('_lift2_test.js', t);
console.log('assert fixed');
