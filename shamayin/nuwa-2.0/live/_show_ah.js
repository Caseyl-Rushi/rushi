const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// adjustHeat 完整实现
const i = s.indexOf('adjustHeat: function');
console.log(s.substring(i, i + 800));
