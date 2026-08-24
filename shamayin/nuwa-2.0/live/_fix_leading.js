const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// edge 分支加卷首提示（极淡文字，留白中央列 + 当前中心行）
const old1 = `      if (t === 'edge') {
        // 卷轴右端呼吸边：地标右侧的暗色边缘，任何缩放不露白
        ctx.fillStyle = 'rgba(32,30,26,0.92)'; round(ctx, x - sCELL/2 + 2, y - sCELL/2 + 2, sCELL - 4, sCELL - 4, 5); ctx.fill();
        ctx.strokeStyle = 'rgba(20,18,14,0.55)'; ctx.lineWidth = 0.8; ctx.stroke();
        return;
      }`;
const new1 = `      if (t === 'edge') {
        // 卷轴右端呼吸边：地标右侧的暗色边缘，任何缩放不露白
        ctx.fillStyle = 'rgba(32,30,26,0.92)'; round(ctx, x - sCELL/2 + 2, y - sCELL/2 + 2, sCELL - 4, sCELL - 4, 5); ctx.fill();
        ctx.strokeStyle = 'rgba(20,18,14,0.55)'; ctx.lineWidth = 0.8; ctx.stroke();
        // 卷首提示：留白中央列 + 当前中心行——极淡文字（消除"画面没加载出来"的误解）
        // 将来留白放卷首说明时替换此文字
        if (cell.space.col === -2 && cell.space.row === Math.round(viewY / STEP)) {
          ctx.globalAlpha = 0.16;
          ctx.fillStyle = '#c8b898';
          ctx.font = Math.max(12, sCELL * 0.3) + 'px serif';
          ctx.textAlign = 'center';
          ctx.fillText('卷 首', x, y + sCELL * 0.08);
          ctx.globalAlpha = 1;
        }
        return;
      }`;
if (!s.includes(old1)) { console.log('FAIL edge'); process.exit(1); }
s = s.replace(old1, new1);
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('卷首提示 OK');
