// 展示位面板 UX：明确"点行 = 摆上"引导
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// 1. list 模式：标题 + 每行"摆上"标签
const oldList = `      if (displayPanel.mode === 'list') {
        const held = (BR.getHeldRelics ? BR.getHeldRelics() : []);
        if (!held.length) {
          ctx.fillStyle = '#8a8a6a'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('没有可摆的东西。', px + pw / 2, py + 52);
          ctx.fillStyle = '#5a5a4a'; ctx.font = '11px sans-serif';
          ctx.fillText('先去街道的檐下接住一件信物。', px + pw / 2, py + 76);
        } else {
          held.slice(0, 10).forEach((h, i) => {
            const iy = py + 44 + i * 40;
            ctx.fillStyle = 'rgba(60,60,44,0.9)'; round(ctx, px + 12, iy, pw - 24, 36, 8); ctx.fill();
            ctx.strokeStyle = '#4a4a3a'; ctx.lineWidth = 1; ctx.stroke();
            ctx.textAlign = 'left';
            ctx.fillStyle = '#c4c0b2'; ctx.font = '12px sans-serif';
            ctx.fillText(h.name, px + 22, iy + 8);
            ctx.fillStyle = '#8a8a6a'; ctx.font = '10px sans-serif';
            ctx.fillText('来自 ' + (h.from || '？'), px + 22, iy + 24);
          });
        }
      } else {`;
const newList = `      if (displayPanel.mode === 'list') {
        const held = (BR.getHeldRelics ? BR.getHeldRelics() : []);
        if (!held.length) {
          ctx.fillStyle = '#8a8a6a'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('没有可摆的东西。', px + pw / 2, py + 52);
          ctx.fillStyle = '#5a5a4a'; ctx.font = '11px sans-serif';
          ctx.fillText('先去街道的檐下接住一件信物。', px + pw / 2, py + 76);
        } else {
          ctx.fillStyle = '#a0a080'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left';
          ctx.fillText('点一件，摆到这个位置 ↓', px + 16, py + 30);
          held.slice(0, 10).forEach((h, i) => {
            const iy = py + 44 + i * 40;
            ctx.fillStyle = 'rgba(60,60,44,0.9)'; round(ctx, px + 12, iy, pw - 24, 36, 8); ctx.fill();
            ctx.strokeStyle = '#8aba8a'; ctx.lineWidth = 1; ctx.stroke();
            ctx.textAlign = 'left';
            ctx.fillStyle = '#c4c0b2'; ctx.font = '12px sans-serif';
            ctx.fillText(h.name, px + 22, iy + 8);
            ctx.fillStyle = '#8a8a6a'; ctx.font = '10px sans-serif';
            ctx.fillText('来自 ' + (h.from || '？'), px + 22, iy + 24);
            ctx.fillStyle = '#8aba8a'; ctx.font = '11px sans-serif'; ctx.textAlign = 'right';
            ctx.fillText('摆上', px + pw - 30, iy + 12);
          });
        }
      } else {`;
if (s.includes(oldList)) { s = s.replace(oldList, newList); console.log('✅ 面板引导'); } else { console.log('❌ list 未找到'); process.exit(1); }

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('UX OK');
