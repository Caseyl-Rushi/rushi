// 修复人工检索第一批：①终端渲染移到可达分支 ②展示位对比度 ③契约壁暗字随缩放
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. 从 wall 分支删除终端渲染（该分支被 label 分支拦截，不可达）──
step('删终端渲染(不可达分支)',
  `        // 全息终端：工作面墙上的计算机（点击 → 二级展开）
        if (isTerminalCell(cell.space.col, cell.space.row)) {
          ctx.globalAlpha = 1;
          const tw = sCELL * 0.64, th = sCELL * 0.58;
          ctx.fillStyle = '#2a2a28'; round(ctx, x - tw / 2, y - th / 2, tw, th, 4); ctx.fill();
          ctx.strokeStyle = '#5a5a50'; ctx.lineWidth = 1; ctx.stroke();
          const sw = tw * 0.8, sh = th * 0.58;
          ctx.fillStyle = 'rgba(120,200,190,0.22)'; round(ctx, x - sw / 2, y - th / 2 + 3, sw, sh, 2); ctx.fill();
          ctx.strokeStyle = 'rgba(120,200,190,0.5)'; ctx.lineWidth = 0.8; ctx.stroke();
          ctx.fillStyle = 'rgba(180,240,230,0.85)'; ctx.font = Math.max(6, sCELL * 0.11) + 'px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('终端', x, y - th / 2 + sh * 0.42);
          ctx.fillStyle = '#3a3a34'; ctx.fillRect(x - tw * 0.3, y + th / 2 - 2, tw * 0.6, 3);
          ctx.globalAlpha = 0.8;
        }
        // 角格标注文字
        if (cell.attached.label) {`,
  `        // 角格标注文字
        if (cell.attached.label) {`);

// ── 2. 展示位渲染改造：加对比度（深色衬底 + 提亮）+ 终端渲染移入 label 分支 ──
step('展示位对比度+终端入label',
  `        // 房间展示位：留白角落 6 + 桌面 3（物品装饰，不改变结构）
        const slot = isDisplaySlot(cell.space.col, cell.space.row);
        if (slot) {
          const d = (BR.getDisplaySlots ? BR.getDisplaySlots()[slot.id] : null);
          if (d) {
            ctx.fillStyle = 'rgba(200,180,140,0.35)'; round(ctx, x - sCELL * 0.32, y - sCELL * 0.32, sCELL * 0.64, sCELL * 0.64, 6); ctx.fill();
            ctx.strokeStyle = 'rgba(200,180,140,0.7)'; ctx.lineWidth = 1; ctx.stroke();
            ctx.fillStyle = '#e8dcc0'; ctx.font = Math.max(6, sCELL * 0.1) + 'px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(d.name.length > 3 ? d.name.substring(0, 3) : d.name, x, y - sCELL * 0.05);
          } else {
            ctx.setLineDash([3, 3]); ctx.strokeStyle = 'rgba(200,180,140,0.35)'; ctx.lineWidth = 1;
            round(ctx, x - sCELL * 0.3, y - sCELL * 0.3, sCELL * 0.6, sCELL * 0.6, 6); ctx.stroke(); ctx.setLineDash([]);
            ctx.fillStyle = 'rgba(200,180,140,0.3)'; ctx.font = Math.max(6, sCELL * 0.1) + 'px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('+', x, y + sCELL * 0.02);
          }
        }
        return;`,
  `        // 全息终端：工作面墙上的计算机（点击 → 二级展开）
        if (isTerminalCell(cell.space.col, cell.space.row)) {
          const tw = sCELL * 0.64, th = sCELL * 0.58;
          ctx.fillStyle = '#2a2a28'; round(ctx, x - tw / 2, y - th / 2, tw, th, 4); ctx.fill();
          ctx.strokeStyle = '#5a5a50'; ctx.lineWidth = 1; ctx.stroke();
          const sw = tw * 0.8, sh = th * 0.58;
          ctx.fillStyle = 'rgba(120,200,190,0.3)'; round(ctx, x - sw / 2, y - th / 2 + 3, sw, sh, 2); ctx.fill();
          ctx.strokeStyle = 'rgba(140,220,210,0.7)'; ctx.lineWidth = 0.8; ctx.stroke();
          ctx.fillStyle = 'rgba(190,245,235,0.95)'; ctx.font = Math.max(6, sCELL * 0.12) + 'px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('终端', x, y - th / 2 + sh * 0.42);
          ctx.fillStyle = '#3a3a34'; ctx.fillRect(x - tw * 0.3, y + th / 2 - 2, tw * 0.6, 3);
        }
        // 房间展示位：留白角落 6 + 桌面 3（物品装饰，不改变结构）
        const slot = isDisplaySlot(cell.space.col, cell.space.row);
        if (slot) {
          const d = (BR.getDisplaySlots ? BR.getDisplaySlots()[slot.id] : null);
          if (d) {
            ctx.fillStyle = 'rgba(30,25,20,0.35)'; round(ctx, x - sCELL * 0.34, y - sCELL * 0.34, sCELL * 0.68, sCELL * 0.68, 6); ctx.fill();
            ctx.fillStyle = 'rgba(200,180,140,0.4)'; round(ctx, x - sCELL * 0.32, y - sCELL * 0.32, sCELL * 0.64, sCELL * 0.64, 6); ctx.fill();
            ctx.strokeStyle = 'rgba(230,210,170,0.9)'; ctx.lineWidth = 1; ctx.stroke();
            ctx.fillStyle = '#f0e4c8'; ctx.font = Math.max(6, sCELL * 0.11) + 'px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(d.name.length > 3 ? d.name.substring(0, 3) : d.name, x, y - sCELL * 0.05);
          } else {
            ctx.fillStyle = 'rgba(30,25,20,0.3)'; round(ctx, x - sCELL * 0.3, y - sCELL * 0.3, sCELL * 0.6, sCELL * 0.6, 6); ctx.fill();
            ctx.setLineDash([3, 3]); ctx.strokeStyle = 'rgba(230,210,170,0.6)'; ctx.lineWidth = 1;
            round(ctx, x - sCELL * 0.3, y - sCELL * 0.3, sCELL * 0.6, sCELL * 0.6, 6); ctx.stroke(); ctx.setLineDash([]);
            ctx.fillStyle = 'rgba(240,225,190,0.65)'; ctx.font = Math.max(7, sCELL * 0.13) + 'px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('+', x, y + sCELL * 0.02);
          }
        }
        return;`);

// ── 3. 契约壁暗字随缩放（8px 固定 → sCELL 比例）──
step('契约壁暗字缩放',
  `          const contracts = (BR.getPlayerData && BR.getPlayerData().contracts) || [];
          const ci = cell.space.row - 4;
          const c = contracts[ci];
          if (c) {
            ctx.fillStyle = 'rgba(210,190,140,0.5)';
            ctx.font = '8px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(c.text.length > 8 ? c.text.substring(0, 8) + '…' : c.text, x, y + sCELL * 0.1);
          } else if (ci === 7 && !contracts.length) {
            ctx.fillStyle = 'rgba(180,160,120,0.25)';
            ctx.font = '8px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('——墙还空着——', x, y + sCELL * 0.1);
          }`,
  `          const contracts = (BR.getPlayerData && BR.getPlayerData().contracts) || [];
          const ci = cell.space.row - 4;
          const c = contracts[ci];
          // 暗字随缩放同步变化（sCELL 比例），固定像素会脱离格子大小
          const fsz = Math.max(6, sCELL * 0.13);
          if (c) {
            ctx.fillStyle = 'rgba(210,190,140,0.5)';
            ctx.font = fsz + 'px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(c.text.length > 8 ? c.text.substring(0, 8) + '…' : c.text, x, y + sCELL * 0.1);
          } else if (ci === 7 && !contracts.length) {
            ctx.fillStyle = 'rgba(180,160,120,0.25)';
            ctx.font = fsz + 'px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('——墙还空着——', x, y + sCELL * 0.1);
          }`);

for (const st of steps) {
  if (s.includes(st.oldText)) {
    s = s.replace(st.oldText, st.newText);
    done.push('✅ ' + st.name);
  } else {
    console.log('❌ FAIL: ' + st.name);
    const idx = s.indexOf(st.oldText.substring(0, 50));
    console.log('   prefix at:', idx);
    process.exit(1);
  }
}
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
done.forEach(d => console.log(d));
console.log('FIX BATCH1 OK (' + done.length + ')');
