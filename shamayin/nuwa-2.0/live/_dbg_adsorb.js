const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 门面吸附块
const i = s.indexOf('门面吸附');
console.log(s.substring(i - 120, i + 700));
