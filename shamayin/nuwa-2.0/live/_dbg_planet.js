const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 场景切换阳台退回分支的上下文
const i = s.indexOf("if (sceneMode === 'balcony' && prev === 'street')");
console.log(s.substring(i - 320, i + 240));
