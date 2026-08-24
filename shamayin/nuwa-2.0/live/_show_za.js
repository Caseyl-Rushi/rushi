const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 看 zoomAt 锚点计算完整段
const i = s.indexOf('zoomAt: function(dir, ax, ay)');
console.log(s.substring(i, i + 900));
