const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// addLog blocked 渲染
const i = s.indexOf("type === 'blocked'");
console.log('=== blocked 渲染 ===');
console.log(s.substring(i - 200, i + 300).replace(/\n/g, ' '));
// 女娲 filter 完整
const j = s.indexOf("T.addFilter('女娲'");
console.log('\n=== 女娲 filter ===');
console.log(s.substring(j, j + 500));
