// 完整体检①：坐标公式使用点审计——哪些该走统一函数（worldToScreen/screenToWorld）却用了裸公式
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');

console.log('===== A. 裸坐标公式使用点（可能漏网）=====');
lines.forEach((l, i) => {
  if ((l.includes('/ visualScale') || l.includes('* visualScale')) && !l.includes('//') && !l.includes('screenToWorld') && !l.includes('worldToScreen') && !l.includes('sCELL') && !l.includes('sSTEP')) {
    console.log((i + 1) + ': ' + l.trim().substring(0, 130));
  }
});

console.log('\n===== B. 阵元侧（S 模块）坐标计算 =====');
const si = s.indexOf('const S = (() => {');
const sEnd = s.indexOf('})();', si);
const segS = s.substring(si, sEnd);
const sLines = segS.split('\n');
sLines.forEach((l, i) => {
  if (l.includes('STEP') || l.includes('floor(') || l.includes('grain') || l.includes('col') && l.includes('=')) {
    if (l.trim().startsWith('const') || l.includes('startCol') || l.includes('startRow') || l.includes('grain')) {
      console.log('  S ' + (i + 1) + ': ' + l.trim().substring(0, 120));
    }
  }
});
