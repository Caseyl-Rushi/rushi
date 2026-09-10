// 字节级定位 includes 失败原因
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../../godot');
const src = fs.readFileSync(path.join(ROOT, 'scripts', '阳台.gd'), 'utf8');
const target = 'goto_scene("街道")';
console.log('includes:', src.includes(target));
if (!src.includes(target)) {
  const i = src.indexOf('goto_scene');
  const actual = src.slice(i, i + target.length);
  const ta = [...Buffer.from(target)], aa = [...Buffer.from(actual)];
  for (let k = 0; k < ta.length; k++) {
    if (ta[k] !== aa[k]) { console.log('差异@' + k + ': 期望 ' + ta[k] + ' 实际 ' + aa[k]); break; }
  }
  console.log('实际片段:', JSON.stringify(actual));
}
