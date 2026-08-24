const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 看街道渲染的装饰分支（road 纹理 / 窗户）
const i = s.indexOf("if (t === 'road' || t === 'crossroad') {");
console.log(s.substring(i, i + 900));
