// 找出阳台.gd 里剥字符串后仍含中文标点的代码行
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../../godot');
const src = fs.readFileSync(path.join(ROOT, 'scripts/阳台.gd'), 'utf8');
const cjk = /[\uFF0C\u3002\uFF1B\uFF1A\u201C\u201D\u2018\u2019\uFF08\uFF09\u3010\u3011\u3001\uFF01\uFF1F]/;
const lines = src.split('\n');
lines.forEach((l, i) => {
  const code = l.split('#')[0];
  if (!code.trim()) return;
  const stripped = code.replace(/"[^"]*"/g, '""');
  if (cjk.test(stripped)) console.log((i + 1) + ':', l.trim().slice(0, 90));
});
console.log('done');
