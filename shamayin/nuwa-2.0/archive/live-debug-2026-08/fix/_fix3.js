const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 修复 1：女娲 AI 回调 · 氛围守护（寂灭沉默不被覆盖 / 冬藏截半句）──
step('女娲.AI守护',
  `        callAI(npc, level, hour, memCount).then(aiText => {
          if (aiText) {
            // 用 AI 回复替换核心话语（本地 fallback 只是占位）
            const aiQuote = (greeting ? greeting + ' ' : '') + aiText + closing;
            // 通知呼吸更新记忆 fullText（AI 版本）
            T.send({ type: 'response', from: '女娲', to: '丹元', channel: 'npc.dialogue', payload: { npc, quote: aiQuote, style, replace: true }, replyTo: p.id });
          }
        }).catch(() => {});`,
  `        callAI(npc, level, hour, memCount).then(aiText => {
          if (!aiText) return;
          // 回响氛围守护：AI 不能覆盖世界的沉默
          // 寂灭（<20）：放弃替换，保持"……"；冬藏（20-39）：AI 完整的话也要截成半句
          const heatAi = (BR && BR.getHeat) ? BR.getHeat() : 60;
          if (heatAi < 20) return;
          if (heatAi < 40) aiText = aiText.split('，')[0] + '。';
          // 用 AI 回复替换核心话语（本地 fallback 只是占位）
          const aiQuote = (greeting ? greeting + ' ' : '') + aiText + closing;
          // 通知呼吸更新记忆 fullText（AI 版本）
          T.send({ type: 'response', from: '女娲', to: '丹元', channel: 'npc.dialogue', payload: { npc, quote: aiQuote, style, replace: true }, replyTo: p.id });
        }).catch(() => {});`);

// ── 修复 2：ESC 分级——view 态关闭面板 / 编辑态退回预览 ──
step('皮肤.ESC',
  `      if (e.key === 'Escape') {
        if (FG.getEavesPanel && FG.getEavesPanel()) { FG.eavesSetMode('view'); return; }
        if (FG.overlayMode) { FG.overlayMode = null; FG.overlayCells = []; FG.overlayScale = 1; FG.render(); }
        return;
      }`,
  `      if (e.key === 'Escape') {
        const ep = FG.getEavesPanel && FG.getEavesPanel();
        if (ep) {
          if (ep.mode === 'view') FG.closeEavesPanel();  // 预览态：直接关闭
          else FG.eavesSetMode('view');                  // 编辑态：退回预览
          return;
        }
        if (FG.overlayMode) { FG.overlayMode = null; FG.overlayCells = []; FG.overlayScale = 1; FG.render(); }
        return;
      }`);

// ── 修复 3：空檐下格 · 呼吸"＋"暗示可交互 ──
step('浮光.呼吸提示',
  `      if (t === 'eaves') { ctx.fillStyle = 'rgba(138,186,138,0.12)'; round(ctx, x - sCELL/2 + 3, y - sCELL/2 + 3, sCELL - 6, sCELL - 6, 8); ctx.fill(); ctx.setLineDash([4, 3]); ctx.strokeStyle = 'rgba(138,186,138,0.7)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#8aba8a'; ctx.font = '9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('檐下', x, y + sCELL*0.3); }`,
  `      if (t === 'eaves') {
        ctx.fillStyle = 'rgba(138,186,138,0.12)'; round(ctx, x - sCELL/2 + 3, y - sCELL/2 + 3, sCELL - 6, sCELL - 6, 8); ctx.fill(); ctx.setLineDash([4, 3]); ctx.strokeStyle = 'rgba(138,186,138,0.7)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.setLineDash([]);
        // 空态：呼吸"＋"暗示可交互（淡入淡出，占用/冷却时不显示）
        const ek = cell.space.col + '_' + cell.space.row;
        const ee = (BR.getEaves ? BR.getEaves(ek) : null);
        if (!ee || ee.state === 'empty') {
          const breath = (Math.sin(Date.now() / 500) + 1) / 2;  // 0~1 呼吸
          const bp = y - sCELL * 0.24, bs = sCELL * 0.09;
          ctx.strokeStyle = 'rgba(138,186,138,' + (0.3 + breath * 0.5).toFixed(2) + ')';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(x - bs, bp); ctx.lineTo(x + bs, bp);
          ctx.moveTo(x, bp - bs); ctx.lineTo(x, bp + bs);
          ctx.stroke();
        }
        ctx.fillStyle = '#8aba8a'; ctx.font = '9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('檐下', x, y + sCELL*0.3);
      }`);

for (const st of steps) {
  if (s.includes(st.oldText)) {
    s = s.replace(st.oldText, st.newText);
    done.push('✅ ' + st.name);
  } else {
    console.log('❌ FAIL: ' + st.name);
    process.exit(1);
  }
}
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
done.forEach(d => console.log(d));
console.log('ALL OK (' + done.length + ')');
