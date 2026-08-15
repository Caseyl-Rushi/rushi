const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 1. 终端渲染代码位置
const ti = s.indexOf('isTerminalCell(cell.space.col, cell.space.row)');
console.log('终端渲染 @', ti);
console.log('  上文:', JSON.stringify(s.substring(ti - 500, ti - 380)));
// 2. label 分支 vs wall 分支顺序
const li = s.indexOf("if (sceneMode === 'balcony' && cell.attached.label)");
const wi = s.indexOf("if (t === 'wall')");
console.log('label 分支 @', li, '/ wall 分支 @', wi);
// 3. 展示位渲染
const di = s.indexOf('isDisplaySlot(cell.space.col, cell.space.row)');
console.log('展示位渲染 @', di);
console.log('  上文:', JSON.stringify(s.substring(di - 350, di - 200)));
