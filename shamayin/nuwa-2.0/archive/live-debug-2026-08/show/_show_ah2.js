const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const i = s.indexOf('adjustHeat(');
console.log('位置:', i);
console.log(s.substring(i - 300, i + 700));
