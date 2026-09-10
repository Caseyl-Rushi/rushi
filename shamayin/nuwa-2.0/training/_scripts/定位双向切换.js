// 定位双向切换检查
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../../godot');
const src = fs.readFileSync(path.join(ROOT, 'scripts', '阳台.gd'), 'utf8');
console.log('includes("goto_scene"):', src.includes('goto_scene'));
const m = src.match(/goto_scene\((..)街道(..)\)/);
console.log('调用形式:', m ? JSON.stringify(m[0]) : '无');
if (m) {
  console.log('前引号码点:', m[1].codePointAt(0).toString(16));
  console.log('后引号码点:', m[2].codePointAt(0).toString(16));
}
