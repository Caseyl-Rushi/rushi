const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const i = s.indexOf("cv.addEventListener('touchmove'");
console.log(s.substring(i, i + 700));
// smoothZoom 尾部（render 调用）
const sm = s.indexOf('function smoothZoom()');
console.log('--- smoothZoom 尾部 ---');
console.log(s.substring(sm + 300, sm + 900));
