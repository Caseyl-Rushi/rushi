// 阳台·房间展示位：渲染 + 面板 + 交互
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. FG：展示位几何 + 面板状态 ──
step('FG.displayState',
  `  function getExchangeSel() {
    const held = (BR.getHeldRelics ? BR.getHeldRelics() : []);
    return held[exchangeSel] || null;
  }`,
  `  function getExchangeSel() {
    const held = (BR.getHeldRelics ? BR.getHeldRelics() : []);
    return held[exchangeSel] || null;
  }
  // 房间展示位：留白角落 6 + 桌面 3（终端旁一排）
  const DISPLAY_SLOTS = [
    { id: 'corner_0', col: 51, row: 11 }, { id: 'corner_1', col: 53, row: 11 },
    { id: 'corner_2', col: 55, row: 11 }, { id: 'corner_3', col: 57, row: 11 },
    { id: 'corner_4', col: 59, row: 11 }, { id: 'corner_5', col: 61, row: 11 },
    { id: 'desk_0', col: 20, row: 14 }, { id: 'desk_1', col: 22, row: 14 }, { id: 'desk_2', col: 24, row: 14 }
  ];
  function isDisplaySlot(col, row) { return DISPLAY_SLOTS.find(sl => sl.col === col && sl.row === row) || null; }
  let displayPanel = null;  // { slotId, mode:'list'|'detail', item }
  function displayRect() {
    const dpr = window.devicePixelRatio || 1; const vw = cv.width / dpr, vh = cv.height / dpr;
    const pw = Math.min(vw * 0.72, 420);
    let ph = 120;
    if (displayPanel) ph = displayPanel.mode === 'list' ? 70 + Math.min(10, (BR.getHeldRelics ? BR.getHeldRelics().length : 0) || 1) * 40 : 170;
    return { pw, ph, px: vw / 2 - pw / 2, py: vh * 0.3 };
  }
  function openDisplayPanel(slotId) {
    const slots = (BR.getDisplaySlots ? BR.getDisplaySlots() : {});
    const item = slots[slotId] || null;
    if (eavesPanel) closeEavesPanel();
    if (issuePanel) closeIssuePanel();
    displayPanel = item ? { slotId, mode: 'detail', item } : { slotId, mode: 'list', item: null };
    render();
  }
  function closeDisplayPanel() { displayPanel = null; render(); }
  function getDisplayPanel() { return displayPanel; }
  function displayClick(ex, ey) {
    if (!displayPanel) return null;
    const R = displayRect();
    if (ex < R.px || ex > R.px + R.pw || ey < R.py || ey > R.py + R.ph) return 'outside';
    const hit = (bx, by, bw, bh) => ex >= bx && ex <= bx + bw && ey >= by && ey <= by + bh;
    if (displayPanel.mode === 'list') {
      const held = (BR.getHeldRelics ? BR.getHeldRelics() : []);
      for (let i = 0; i < Math.min(10, held.length); i++) {
        if (hit(R.px + 12, R.py + 44 + i * 40, R.pw - 24, 36)) return 'display:place:' + i;
      }
      return null;
    }
    if (hit(R.px + 16, R.py + R.ph - 52, 90, 36)) return 'display:take';
    return null;
  }`);

// ── 2. FG 导出 ──
step('FG.export8',
  `    exchangeOpen, exchangeBack, getExchangeSel,`,
  `    exchangeOpen, exchangeBack, getExchangeSel,
    isDisplaySlot, openDisplayPanel, closeDisplayPanel, getDisplayPanel, displayClick,`);

// ── 3. 展示位渲染（label 分支通用墙色绘制后、return 前）──
step('FG.displayRender',
  `        const WALL_COLORS = ['#b08968', '#9a8a6a', '#7a9a8a', '#8a8a8a'];
        ctx.fillStyle = WALL_COLORS[wallIdx]; round(ctx, x - sCELL / 2 + 2, y - sCELL / 2 + 2, sCELL - 4, sCELL - 4, 5); ctx.fill();
        ctx.strokeStyle = 'rgba(60,50,40,0.5)'; ctx.lineWidth = 1; ctx.stroke();
        return;
      }`,
  `        const WALL_COLORS = ['#b08968', '#9a8a6a', '#7a9a8a', '#8a8a8a'];
        ctx.fillStyle = WALL_COLORS[wallIdx]; round(ctx, x - sCELL / 2 + 2, y - sCELL / 2 + 2, sCELL - 4, sCELL - 4, 5); ctx.fill();
        ctx.strokeStyle = 'rgba(60,50,40,0.5)'; ctx.lineWidth = 1; ctx.stroke();
        // 房间展示位：留白角落 6 + 桌面 3（物品装饰，不改变结构）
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
        return;
      }`);

// ── 4. 展示位面板渲染（终端覆盖层前）──
step('FG.displayPanelRender',
  `    // 全息终端：二级展开覆盖层（tab 容器）
    if (terminalOpen) {`,
  `    // 房间展示位面板：摆一件 / 查看取回
    if (displayPanel) {
      const R = displayRect(); const px = R.px, py = R.py, pw = R.pw, ph = R.ph;
      ctx.fillStyle = 'rgba(18,22,14,0.95)'; round(ctx, px, py, pw, ph, 12); ctx.fill();
      ctx.strokeStyle = '#c8a878'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#c8a878'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('房间展示位', px + 16, py + 12);
      if (displayPanel.mode === 'list') {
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
      } else {
        const it = displayPanel.item;
        ctx.textAlign = 'left';
        ctx.fillStyle = '#d4c8a8'; ctx.font = '14px sans-serif';
        ctx.fillText(it.name, px + 16, py + 44);
        ctx.fillStyle = '#8a8a6a'; ctx.font = '11px sans-serif';
        ctx.fillText('来自 ' + (it.from || '？'), px + 16, py + 66);
        if (it.placedAt) ctx.fillText('原在 ' + it.placedAt, px + 16, py + 84);
        ctx.fillStyle = 'rgba(60,60,44,0.9)'; round(ctx, px + 16, py + ph - 52, 90, 36, 8); ctx.fill();
        ctx.strokeStyle = '#5a5a44'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#b8a878'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('取回', px + 61, py + ph - 34);
        ctx.textBaseline = 'top';
      }
    }
    // 全息终端：二级展开覆盖层（tab 容器）
    if (terminalOpen) {`);

// ── 5. 皮肤 click：展示位面板优先 + 展示位格入口 ──
step('P.displayClick',
  `      // 全息终端打开时：窗口内命中（关闭/tab），窗口外点击关闭
      if (FG.getTerminalState && FG.getTerminalState().open) {`,
  `      // 展示位面板打开时：面板内命中，面板外关闭
      if (FG.getDisplayPanel && FG.getDisplayPanel()) {
        const act = FG.displayClick(e.clientX - rect.left, e.clientY - rect.top);
        if (act && act !== 'outside') {
          if (act.startsWith('display:place:')) {
            const idx = parseInt(act.substring(14), 10);
            const held = (BR.getHeldRelics ? BR.getHeldRelics() : []);
            const h = held[idx];
            if (h) { BR.placeDisplay(FG.getDisplayPanel().slotId, h); FG.closeDisplayPanel(); }
            return;
          }
          if (act === 'display:take') {
            const panel = FG.getDisplayPanel();
            BR.takeDisplay(panel.slotId);
            FG.closeDisplayPanel();
            return;
          }
          return;
        }
        FG.closeDisplayPanel();
        return;
      }
      // 全息终端打开时：窗口内命中（关闭/tab），窗口外点击关闭
      if (FG.getTerminalState && FG.getTerminalState().open) {`);

step('P.displayCell',
  `        // 全息终端：工作面计算机（二级展开入口）
        if (FG.isTerminalCell && FG.isTerminalCell(cell.space.col, cell.space.row)) {
          FG.openTerminal();
          return;
        }`,
  `        // 全息终端：工作面计算机（二级展开入口）
        if (FG.isTerminalCell && FG.isTerminalCell(cell.space.col, cell.space.row)) {
          FG.openTerminal();
          return;
        }
        // 房间展示位：摆一件 / 查看取回
        if (FG.isDisplaySlot && FG.isDisplaySlot(cell.space.col, cell.space.row)) {
          FG.openDisplayPanel(cell.space.col + '_' + cell.space.row);
          return;
        }`);

// ── 6. ESC：展示位面板优先关闭 ──
step('P.esc6',
  `      if (e.key === 'Escape') {
        if (FG.getTerminalState && FG.getTerminalState().open) {`,
  `      if (e.key === 'Escape') {
        if (FG.getDisplayPanel && FG.getDisplayPanel()) { FG.closeDisplayPanel(); return; }
        if (FG.getTerminalState && FG.getTerminalState().open) {`);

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
console.log('DISPLAY UI OK (' + done.length + ')');
