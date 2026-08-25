const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
console.log('=== 女娲注册 944-1010 ===');
console.log(s.substring(s.indexOf("T.register('女娲'"), s.indexOf("T.register('女娲'") + 2200));
