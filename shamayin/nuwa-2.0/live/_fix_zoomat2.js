const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 删除多余的 zoomAt 简写（zoomAt 已是对象方法；简写引用不存在的闭包变量 → 模块加载即 ReferenceError）
const oldText = `    zoomAt,
    pan: function(dx, dy) {`;
const newText = `    pan: function(dx, dy) {`;
if (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('zoomAt 简写已删（对象方法保留）');
} else {
  console.log('NOT FOUND');
}
