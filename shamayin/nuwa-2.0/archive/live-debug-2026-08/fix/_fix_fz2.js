const fs = require('fs');
let f = fs.readFileSync('_focuszoom2_test.js', 'utf8');
f = f.replace("ok('zoomAt 存世界点', s.includes('{ x: viewX + (ax - vw2 / 2) / visualScale, y: viewY + (ay - vh2 / 2) / visualScale }'));",
  "ok('zoomAt 存世界点（含房间 wrap）', s.includes('let wx = viewX + (ax - vw2 / 2) / visualScale'));");
fs.writeFileSync('_focuszoom2_test.js', f);
console.log('fixed');
