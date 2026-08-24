const fs = require('fs');
let f = fs.readFileSync('_flip_test.js', 'utf8');
const old = "ok('渲染翻转（完整三元）', s.includes(\"const x = sceneMode === 'street'\\n        ? (viewX - worldPX) * visualScale + vw / 2\\n        : (worldPX - viewX) * visualScale + vw / 2;\"));";
const next = "ok('渲染翻转（统一函数）', s.includes('const x = worldToScreenX(worldPX);'));";
if (f.includes(old)) { f = f.replace(old, next); fs.writeFileSync('_flip_test.js', f); console.log('fixed'); }
else { console.log('未匹配，打印实际行'); const lines = f.split('\n'); lines.forEach((l, i) => { if (l.includes('渲染翻转')) console.log((i + 1) + ': ' + JSON.stringify(l)); }); }
