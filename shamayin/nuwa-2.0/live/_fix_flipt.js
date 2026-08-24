const fs = require('fs');
let f = fs.readFileSync('_flip_test.js', 'utf8');
f = f.replace("ok('渲染翻转（完整三元）', s.includes('? (viewX - worldPX) * visualScale + vw / 2'));",
  "ok('渲染翻转（统一函数）', s.includes('const x = worldToScreenX(worldPX);'));");
fs.writeFileSync('_flip_test.js', f);
console.log('flip fixed');
