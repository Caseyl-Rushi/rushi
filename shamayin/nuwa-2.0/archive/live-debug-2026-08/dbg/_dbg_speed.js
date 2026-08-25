const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const i = s.indexOf('speed:');
console.log('speed 定义:', JSON.stringify(s.substring(i - 80, i + 60)));
