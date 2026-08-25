const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const i = s.indexOf("T.register('浮光'");
const initStart = s.lastIndexOf('function init() {', i);
console.log('=== FG init 开头 ===');
console.log(s.substring(initStart, initStart + 150));
console.log('\n=== 注册闭合后 ===');
const after = s.indexOf('checkSceneSwitch();', i);
console.log(s.substring(after - 100, after + 120));
