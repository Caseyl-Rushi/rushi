const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const oldText = `      } else if (eavesPanel.state === 'cooling') {
        ctx.fillStyle = '#8a8a6a'; ctx.font = '13px sans-serif'; ctx.textAlign = 'left';
        ctx.fillText('檐下还在歇息（冷却中）……', px+16, py+52);
      } else {`;
const newText = `      } else if (eavesPanel.state === 'cooling') {
        ctx.fillStyle = '#8a8a6a'; ctx.font = '13px sans-serif'; ctx.textAlign = 'left';
        ctx.fillText('檐下还在歇息（冷却中）……', px+16, py+52);
        ctx.fillStyle = '#8a8a6a'; ctx.font = '11px sans-serif';
        ctx.fillText('你收下了它。可放到任一空檐下（点空格→放下→选"安置·"），', px+16, py+80);
        ctx.fillText('或摆进房间展示位。', px+16, py+98);
      } else {`;
if (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('冷却引导文案 OK');
} else {
  console.log('NOT FOUND 2');
}
