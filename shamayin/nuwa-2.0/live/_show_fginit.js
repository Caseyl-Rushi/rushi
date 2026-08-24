const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const i = s.indexOf("T.register('浮光'");
// 往回找 FG init
const initStart = s.lastIndexOf('function init() {', i);
console.log(s.substring(initStart, i + 120));
console.log('...');
// 找 T.register('浮光' 的闭合后（checkSceneSwitch）
const after = s.indexOf('checkSceneSwitch();', i);
console.log('注册后区域:', JSON.stringify(s.substring(after - 120, after + 60)));
