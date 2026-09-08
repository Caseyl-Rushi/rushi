// 定位双向切换检查为何失败
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../../godot');
const src = fs.readFileSync(path.join(ROOT, 'scripts', '阳台.gd'), 'utf8');
const t1 = src.includes('goto_scene("街道")');
const re = /goto_scene\("街道"\)/;
console.log('includes 直配:', t1);
console.log('正则匹配:', re.test(src));
// 校验脚本里 gdFiles 的键是 '阳台.gd' —— 但磁盘上文件可能是别的名字?
console.log('scripts/ 目录:', fs.readdirSync(path.join(ROOT, 'scripts')));
