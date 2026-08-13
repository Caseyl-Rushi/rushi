// 拾光板（陪审）· 提交3：皮肤点击路由 + 面板渲染 + env 环境暗示
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. 皮肤 click：拾光板面板优先 + notice 格入口 ──
step('P.click3',
  `      // 檐下面板打开时：面板内点击命中按钮，面板外点击关闭
      if (FG.getEavesPanel && FG.getEavesPanel()) {`,
  `      // 拾光板面板打开时：面板内点击命中，面板外关闭
      if (FG.getIssuePanel && FG.getIssuePanel()) {
        const act = FG.issueClick(e.clientX - rect.left, e.clientY - rect.top);
        if (act && act !== 'outside') {
          if (act === 'back') { FG.issueSetMode('list'); return; }
          if (act.startsWith('open:')) { FG.issueOpen(act.substring(5)); return; }
          if (act.startsWith('vote:')) {
            const rest = act.substring(5); const ci = rest.lastIndexOf(':');
            T.send({ type: 'command', from: '皮肤', to: '丹元', channel: 'issue.vote', payload: { id: rest.substring(0, ci), option: rest.substring(ci + 1) } });
            return;
          }
          return;
        }
        FG.closeIssuePanel();
        return;
      }
      // 檐下面板打开时：面板内点击命中按钮，面板外点击关闭
      if (FG.getEavesPanel && FG.getEavesPanel()) {`);

step('P.click3b',
  `      const cell = FG.getCell(e.clientX - rect.left, e.clientY - rect.top);
      if (cell) {
        // 檐下格：进入物候交互（再次点击刷新/关闭）
        if (cell.attached && cell.attached.terrain === 'eaves') {`,
  `      const cell = FG.getCell(e.clientX - rect.left, e.clientY - rect.top);
      if (cell) {
        // 拾光板：进入陪审交互（世界问你一个问题）
        if (cell.attached && cell.attached.terrain === 'notice') {
          if (FG.closeEavesPanel) FG.closeEavesPanel();
          T.send({ type: 'query', from: '皮肤', to: '丹元', channel: 'issue.interact', payload: { cell } });
          return;
        }
        // 檐下格：进入物候交互（再次点击刷新/关闭）
        if (cell.attached && cell.attached.terrain === 'eaves') {`);

// ── 2. FG envHintAt + 渲染暗示 ──
step('FG.hintfn',
  `  function getCell(ex, ey) {`,
  `  // env 议题环境暗示：路过相关格位时的一行小字（世界自己会说话）
  function envHintAt(col, row) {
    const acts = (BR.getActiveIssues ? BR.getActiveIssues() : []);
    for (const it of acts) {
      if (it.source === 'env' && it.hintAt && it.hintAt.col === col && it.hintAt.row === row) return it.hintText;
    }
    return null;
  }

  function getCell(ex, ey) {`);

step('FG.hintrender',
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
      }`,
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
      }
      // env 议题环境暗示：相关格位一行小字
      {
        const hintTxt = envHintAt(cell.space.col, cell.space.row);
        if (hintTxt) {
          ctx.fillStyle = 'rgba(210,200,170,0.55)';
          ctx.font = '8px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(hintTxt, x, y + sCELL * 0.48);
        }
      }`);

// ── 3. FG 拾光板面板渲染（eavesPanel 渲染块后）──
step('FG.panelrender',
  `updateSidebar();
  }`,
  `    // 拾光板面板：点击拾光板后显示（议题列表 → 详情投票 → 已决纸条）
    if (issuePanel) {
      const R = issueRect(); const px = R.px, py = R.py, pw = R.pw, ph = R.ph;
      ctx.fillStyle = 'rgba(22,20,14,0.95)'; round(ctx, px, py, pw, ph, 12); ctx.fill();
      ctx.strokeStyle = '#c8a878'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#c8a878'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('拾光板 · 巷中议事', px + 16, py + 12);
      if (issuePanel.mode === 'list') {
        if (!issuePanel.issues.length) {
          ctx.fillStyle = '#8a8a6a'; ctx.font = '13px sans-serif';
          ctx.fillText('木板上还没有纸。', px + 16, py + 52);
        }
        issuePanel.issues.forEach((it, i) => {
          const iy = py + 44 + i * 38;
          ctx.fillStyle = 'rgba(60,60,44,0.9)'; round(ctx, px + 12, iy, pw - 24, 34, 8); ctx.fill();
          ctx.strokeStyle = '#5a5a44'; ctx.lineWidth = 1; ctx.stroke();
          ctx.fillStyle = it.state === 'voting' ? '#b8dcb8' : '#8a8a6a';
          ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.fillText((it.state === 'voting' ? '投票中' : '已决') + ' · ' + it.season, px + 22, iy + 12);
          ctx.fillStyle = '#c4c0b2'; ctx.font = '12px sans-serif';
          ctx.fillText(it.issueText.length > 14 ? it.issueText.substring(0, 14) + '…' : it.issueText, px + 22, iy + 26, pw - 44);
          if (it.voted) { ctx.fillStyle = '#8aba8a'; ctx.font = '10px sans-serif'; ctx.fillText('已投', px + pw - 48, iy + 17); }
        });
      } else {
        const it = issuePanel.current;
        ctx.fillStyle = '#8a8a6a'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left';
        ctx.fillText('← 返回', px + 16, py + 46);
        ctx.fillStyle = '#c4c0b2'; ctx.font = '13px sans-serif';
        ctx.fillText(it ? it.issueText : '', px + 16, py + 74, pw - 32);
        if (it && it.state === 'voting' && !it.voted) {
          const btn = (by, label) => {
            ctx.fillStyle = 'rgba(138,186,138,0.14)'; round(ctx, px + 16, by, pw - 32, 36, 8); ctx.fill();
            ctx.strokeStyle = '#8aba8a'; ctx.lineWidth = 1; ctx.stroke();
            ctx.fillStyle = '#b8dcb8'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(label, px + 16 + (pw - 32) / 2, by + 18);
          };
          btn(py + 96, 'A · ' + (it.options.A || ''));
          btn(py + 140, 'B · ' + (it.options.B || ''));
        } else if (it && it.state === 'voting' && it.voted) {
          ctx.fillStyle = '#8aba8a'; ctx.font = '12px sans-serif'; ctx.textAlign = 'left';
          ctx.fillText('你投了：' + (it.options[it.voted] || ''), px + 16, py + 104);
          ctx.fillStyle = '#8a8a6a'; ctx.font = '11px sans-serif';
          ctx.fillText('投票还有 ' + Math.ceil(it.closeIn / 96) + ' 游戏天结束。', px + 16, py + 128);
        } else if (it && it.state === 'closed') {
          ctx.fillStyle = '#a0a080'; ctx.font = '12px sans-serif'; ctx.textAlign = 'left';
          ctx.fillText(it.resultText ? (it.resultText[it.result] || '……') : '……', px + 16, py + 104);
        }
      }
    }
updateSidebar();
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
console.log('PART3 OK (' + done.length + ')');
