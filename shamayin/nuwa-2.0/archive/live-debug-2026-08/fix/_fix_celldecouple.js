// CELL 密度解耦：街道近观 5×4 → 10×8（CELL 只管近观密度，全景由 minVisual 精确控制）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const old1 = "  const COLS = 5, ROWS = 4;";
const new1 = "  const COLS = 10, ROWS = 8;  // 近观密度 10×8（CELL 只管近观密度，全景填满由 minVisual 精确控制——两者解耦）";
const old2 = "    // 街道：保持 5×4 格视觉密度";
const new2 = "    // 街道：近观 10×8 格（内容展开感），全景 36 行精确填满不受 CELL 影响";
if (s.includes(old1) && s.includes(old2)) {
  s = s.replace(old1, new1).replace(old2, new2);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('CELL 解耦 OK');
} else {
  console.log('NOT FOUND: ' + (!s.includes(old1) ? 'old1' : 'old2'));
}
