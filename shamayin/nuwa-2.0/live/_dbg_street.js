const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 街道 expand 分支
const i = s.indexOf("if (space.scene === 'street')");
console.log('=== 街道 expand @', i, '===');
console.log(s.substring(i, i + 900));
// 街道 pan（FG pan 里 sceneMode === 'street' 分支）
const j = s.indexOf("if (sceneMode === 'street')");
console.log('=== pan 街道 @', j, '===');
console.log(s.substring(j - 100, j + 300));
