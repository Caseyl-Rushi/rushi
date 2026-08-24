const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// quotes 定义
const i = s.indexOf('const quotes');
console.log(i > 0 ? s.substring(i, i + 600) : 'const quotes 未找到');
// 其他 quotes 定义形式
const m = s.match(/quotes\s*=\s*\[/g);
console.log('quotes 数组定义:', m ? m.length : 0, '处');
const m2 = s.match(/const quotes[^\n]*/g);
console.log(m2 ? m2.join('\n') : '无');
