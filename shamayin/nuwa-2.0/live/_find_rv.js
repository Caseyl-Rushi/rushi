const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');
// render 函数内的 requestViewport 调用
lines.forEach((l, i) => {
  if (l.includes('requestViewport')) console.log((i + 1) + ': ' + l.trim().substring(0, 110));
});
// render 定义与结构
const ri = s.indexOf('function render()');
console.log('--- render 开头 ---');
console.log(s.substring(ri, ri + 400));
