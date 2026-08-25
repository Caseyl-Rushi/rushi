const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// saveGameData 实现
const i = s.indexOf('function saveGameData');
console.log('=== saveGameData ===');
console.log(s.substring(i, i + 320));
// BR.init 加载段
const j = s.indexOf('恢复扩展数据');
console.log('=== BR.init 加载 ===');
console.log(s.substring(j - 100, j + 400));
// 常量
const v = s.indexOf('const VERSION');
console.log('=== VERSION ===');
console.log(s.substring(v, v + 80));
