// 阳台·全息终端 第①步：工作面计算机物件 + 二级展开框架 + tab 注册表
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. FG 状态 + tab 注册表（issuePanel 声明后）──
step('FG.state3',
  `  // 拾光板面板：{ issues, mode:'list'|'detail', current }
  let issuePanel = null;`,
  `  // 拾光板面板：{ issues, mode:'list'|'detail', current }
  let issuePanel = null;
  // 全息终端：工作面计算机 · 二级展开（tab 容器，注册表预留接口）
  let terminalOpen = false, terminalTab = 'diary';
  const TERMINAL_TABS = [
    { id: 'diary', label: '日记', render: null },    // 下一步接入：写/回看 + 私密提示落点
    { id: 'exchange', label: '檐下', render: null },  // 下一步接入：持有信物汇总/安置引导
    { id: 'contract', label: '契约', render: null }   // 下一步接入：写承诺/贴经历（输入侧）
  ];
  function terminalRect() {
    const dpr = window.devicePixelRatio || 1; const vw = cv.width / dpr, vh = cv.height / dpr;
    const pw = Math.min(vw * 0.8, 520), ph = Math.min(vh * 0.72, 420);
    return { pw, ph, px: vw / 2 - pw / 2, py: vh / 2 - ph / 2 };
  }
  function isTerminalCell(col, row) { return col === 26 && row === 11; }  // 工作面墙上（避开窗/门/角）
  function openTerminal() { terminalOpen = true; terminalTab = 'diary'; if (eavesPanel) closeEavesPanel(); if (issuePanel) closeIssuePanel(); render(); }
  function closeTerminal() { terminalOpen = false; render(); }
  function setTerminalTab(id) { if (TERMINAL_TABS.some(t => t.id === id)) { terminalTab = id; render(); } }
  function getTerminalState() { return { open: terminalOpen, tab: terminalTab }; }
  function terminalClick(ex, ey) {
    if (!terminalOpen) return null;
    const R = terminalRect();
    if (ex < R.px || ex > R.px + R.pw || ey < R.py || ey > R.py + R.ph) return 'outside';
    const hit = (bx, by, bw, bh) => ex >= bx && ex <= bx + bw && ey >= by && ey <= by + bh;
    if (hit(R.px + R.pw - 34, R.py + 6, 26, 26)) return 'close';
    const tabW = 76, tabH = 30, tabY = R.py + 38;
    for (let i = 0; i < TERMINAL_TABS.length; i++) {
      if (hit(R.px + 16 + i * (tabW + 8), tabY, tabW, tabH)) return 'tab:' + TERMINAL_TABS[i].id;
    }
    return null;  // 内容区：转发当前 tab（预留 onClick 接口）
  }`);

// ── 2. FG 终端格渲染（wall 分支内，竖纹后、角格标注前）──
step('FG.terminalCell',
  `        // 角格标注文字
        if (cell.attached.label) {`,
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
        if (cell.attached.label) {`);

// ── 3. FG 终端覆盖层渲染（issuePanel 块后）──
step('FG.terminalUI',
  `updateSidebar();
  }`,
  `    // 全息终端：二级展开覆盖层（tab 容器）
    if (terminalOpen) {
      const R = terminalRect();
      ctx.fillStyle = 'rgba(10,12,10,0.55)'; ctx.fillRect(0, 0, vw, vh);
      ctx.fillStyle = 'rgba(20,22,16,0.97)'; round(ctx, R.px, R.py, R.pw, R.ph, 12); ctx.fill();
      ctx.strokeStyle = '#5a8a6a'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#8aba8a'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('全息终端', R.px + 16, R.py + 12);
      ctx.fillStyle = '#8a8a6a'; ctx.font = '16px sans-serif'; ctx.textAlign = 'right';
      ctx.fillText('✕', R.px + R.pw - 20, R.py + 8);
      const tabW = 76, tabH = 30, tabY = R.py + 38;
      TERMINAL_TABS.forEach((tb, i) => {
        const bx = R.px + 16 + i * (tabW + 8);
        const active = tb.id === terminalTab;
        ctx.fillStyle = active ? 'rgba(138,186,138,0.18)' : 'rgba(60,60,44,0.8)';
        round(ctx, bx, tabY, tabW, tabH, 6); ctx.fill();
        ctx.strokeStyle = active ? '#8aba8a' : '#4a4a3a'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = active ? '#b8dcb8' : '#8a8a6a'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(tb.label, bx + tabW / 2, tabY + tabH / 2);
      });
      const contentY = tabY + tabH + 10;
      ctx.strokeStyle = '#2a2a20'; ctx.lineWidth = 1;
      ctx.strokeRect(R.px + 12, contentY, R.pw - 24, R.py + R.ph - contentY - 12);
      const cur = TERMINAL_TABS.find(t => t.id === terminalTab);
      ctx.fillStyle = '#8a8a6a'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('「' + (cur ? cur.label : '') + '」内容接入中——下一步挂进来。', R.px + R.pw / 2, contentY + (R.py + R.ph - contentY - 12) / 2);
      ctx.textBaseline = 'top';
    }
updateSidebar();
  }`);

// ── 4. FG 导出 ──
step('FG.export3',
  `    issueOpen, issueSetMode, closeIssuePanel, getIssuePanel, issueClick,`,
  `    issueOpen, issueSetMode, closeIssuePanel, getIssuePanel, issueClick,
    openTerminal, closeTerminal, setTerminalTab, isTerminalCell, getTerminalState, terminalClick,`);

// ── 5. 皮肤 click：终端打开时优先命中 + 终端格入口 ──
step('P.terminalClick',
  `      // 拾光板面板打开时：面板内点击命中，面板外关闭
      if (FG.getIssuePanel && FG.getIssuePanel()) {`,
  `      // 全息终端打开时：窗口内命中（关闭/tab），窗口外点击关闭
      if (FG.getTerminalState && FG.getTerminalState().open) {
        const act = FG.terminalClick(e.clientX - rect.left, e.clientY - rect.top);
        if (act === 'close') { FG.closeTerminal(); return; }
        if (act && act.startsWith('tab:')) { FG.setTerminalTab(act.substring(4)); return; }
        if (act === 'outside') { FG.closeTerminal(); return; }
        return;  // 窗口内其他点击不穿透
      }
      // 拾光板面板打开时：面板内点击命中，面板外关闭
      if (FG.getIssuePanel && FG.getIssuePanel()) {`);

step('P.terminalCell',
  `        // 拾光板：进入陪审交互（世界问你一个问题）
        if (cell.attached && cell.attached.terrain === 'notice') {`,
  `        // 全息终端：工作面计算机（二级展开入口）
        if (FG.isTerminalCell && FG.isTerminalCell(cell.space.col, cell.space.row)) {
          FG.openTerminal();
          return;
        }
        // 拾光板：进入陪审交互（世界问你一个问题）
        if (cell.attached && cell.attached.terrain === 'notice') {`);

// ── 6. ESC：终端优先关闭 ──
step('P.esc3',
  `      if (e.key === 'Escape') {
        const ep = FG.getEavesPanel && FG.getEavesPanel();
        if (ep) {`,
  `      if (e.key === 'Escape') {
        if (FG.getTerminalState && FG.getTerminalState().open) { FG.closeTerminal(); return; }
        const ep = FG.getEavesPanel && FG.getEavesPanel();
        if (ep) {`);

for (const st of steps) {
  if (s.includes(st.oldText)) {
    s = s.replace(st.oldText, st.newText);
    done.push('✅ ' + st.name);
  } else {
    console.log('❌ FAIL: ' + st.name);
    const idx = s.indexOf(st.oldText.substring(0, 60));
    console.log('   prefix at:', idx);
    process.exit(1);
  }
}
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
done.forEach(d => console.log(d));
console.log('TERMINAL OK (' + done.length + ')');
