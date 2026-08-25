const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 修复：展示位入口用 slot.id（corner_0）而非 col_row 拼接
const oldText = `        // 房间展示位：摆一件 / 查看取回
        if (FG.isDisplaySlot && FG.isDisplaySlot(cell.space.col, cell.space.row)) {
          FG.openDisplayPanel(cell.space.col + '_' + cell.space.row);
          return;
        }`;
const newText = `        // 房间展示位：摆一件 / 查看取回
        const dSlot = FG.isDisplaySlot && FG.isDisplaySlot(cell.space.col, cell.space.row);
        if (dSlot) {
          FG.openDisplayPanel(dSlot.id);
          return;
        }`;
if (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('slot id 修复');
} else {
  console.log('NOT FOUND');
}
