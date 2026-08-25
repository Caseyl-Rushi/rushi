const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 找 touchstart 实际文本
const i = s.indexOf("cv.addEventListener('touchstart'");
console.log(JSON.stringify(s.substring(i, i + 400)));
