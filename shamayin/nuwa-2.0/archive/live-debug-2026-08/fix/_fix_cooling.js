// 修复：冷却中檐下格视觉（歇息态·与"空着可放"区分）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const oldText = `        } else if (ee.state === 'occupied') {
          // 占用：檐下有东西——暖色小亮点呼吸（信物的存在感）
          const ob = (Math.sin(Date.now() / 700) + 1) / 2;
          ctx.fillStyle = 'rgba(240,220,150,' + (0.55 + ob * 0.35).toFixed(2) + ')';
          ctx.beginPath(); ctx.arc(x, y - sCELL * 0.12, Math.max(2.5, sCELL * 0.08), 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(240,220,150,0.2)';
          ctx.beginPath(); ctx.arc(x, y - sCELL * 0.12, Math.max(5, sCELL * 0.17), 0, Math.PI * 2); ctx.fill();
        }`;
const newText = `        } else if (ee.state === 'occupied') {
          // 占用：檐下有东西——暖色小亮点呼吸（信物的存在感）
          const ob = (Math.sin(Date.now() / 700) + 1) / 2;
          ctx.fillStyle = 'rgba(240,220,150,' + (0.55 + ob * 0.35).toFixed(2) + ')';
          ctx.beginPath(); ctx.arc(x, y - sCELL * 0.12, Math.max(2.5, sCELL * 0.08), 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(240,220,150,0.2)';
          ctx.beginPath(); ctx.arc(x, y - sCELL * 0.12, Math.max(5, sCELL * 0.17), 0, Math.PI * 2); ctx.fill();
        } else if (ee.state === 'cooling') {
          // 冷却：檐下在歇息（物候空窗）——格位压暗 + 暗色"歇"字，与"空着可放"明确区分
          ctx.fillStyle = 'rgba(15,20,14,0.42)'; round(ctx, x - sCELL/2 + 3, y - sCELL/2 + 3, sCELL - 6, sCELL - 6, 8); ctx.fill();
          ctx.fillStyle = 'rgba(138,186,138,0.45)';
          ctx.font = Math.max(6, sCELL * 0.11) + 'px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('歇', x, y - sCELL * 0.02);
        }`;
if (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('冷却视觉 OK');
} else {
  console.log('NOT FOUND');
}
