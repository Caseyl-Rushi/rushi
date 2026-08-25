// 阳台·全息终端 ③：契约 tab（写承诺）+ 契约壁微光墙面（只读暗光大屏）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. BR.addContract ──
step('BR.addContract',
  `  // 日记：写一篇（新的在前，上限 100 条）`,
  `  // 契约：写承诺/贴经历（新的在前，上限 50 条，全部上墙显示）
  function addContract(text) {
    if (!playerData) return null;
    if (!playerData.contracts) playerData.contracts = [];
    const c = { id: 'c_' + Date.now().toString(36), text: String(text || '').trim(), createdAt: Date.now(), pinned: true };
    if (!c.text) return null;
    playerData.contracts.unshift(c);
    if (playerData.contracts.length > 50) playerData.contracts.pop();
    saveGameData();
    return c;
  }
  // 日记：写一篇（新的在前，上限 100 条）`);

step('BR.export5',
  `getActiveIssues, addDiary };`,
  `getActiveIssues, addDiary, addContract };`);

// ── 2. FG：契约状态 + 函数 ──
step('FG.contractState',
  `  function diaryBackspace() { diaryDraft = diaryDraft.slice(0, -1); render(); }
  function isDiaryWriting() { return diaryMode === 'write'; }`,
  `  function diaryBackspace() { diaryDraft = diaryDraft.slice(0, -1); render(); }
  function isDiaryWriting() { return diaryMode === 'write'; }
  // 契约 tab：写承诺（输入走终端，墙面只读展示）
  let contractMode = 'list', contractDraft = '';
  function contractStart() { contractMode = 'write'; contractDraft = ''; render(); }
  function contractCancel() { contractMode = 'list'; contractDraft = ''; render(); }
  function contractSave() {
    if (BR.addContract) BR.addContract(contractDraft);
    contractMode = 'list'; contractDraft = ''; render();
  }
  function contractType(ch) { if (contractDraft.length < 60) { contractDraft += ch; render(); } }
  function contractBackspace() { contractDraft = contractDraft.slice(0, -1); render(); }
  function isContractWriting() { return contractMode === 'write'; }`);

// ── 3. FG 导出 ──
step('FG.export5',
  `    diaryStart, diaryCancel, diarySave, diaryType, diaryBackspace, isDiaryWriting,`,
  `    diaryStart, diaryCancel, diarySave, diaryType, diaryBackspace, isDiaryWriting,
    contractStart, contractCancel, contractSave, contractType, contractBackspace, isContractWriting,`);

// ── 4. 契约壁墙面渲染（label 分支：wallIdx 0 特殊化）──
step('FG.wallContract',
  `      if (sceneMode === 'balcony' && cell.attached.label) {
        const wallIdx = { '契约壁': 0, '工作面': 1, '阳台面': 2, '留白角落': 3 }[cell.attached.label] || 0;
        const WALL_COLORS = ['#b08968', '#9a8a6a', '#7a9a8a', '#8a8a8a'];
        ctx.fillStyle = WALL_COLORS[wallIdx]; round(ctx, x - sCELL / 2 + 2, y - sCELL / 2 + 2, sCELL - 4, sCELL - 4, 5); ctx.fill();
        ctx.strokeStyle = 'rgba(60,50,40,0.5)'; ctx.lineWidth = 1; ctx.stroke();
        return;
      }`,
  `      if (sceneMode === 'balcony' && cell.attached.label) {
        const wallIdx = { '契约壁': 0, '工作面': 1, '阳台面': 2, '留白角落': 3 }[cell.attached.label] || 0;
        if (wallIdx === 0) {
          // 契约壁：泛微光的墙（暗底），只输出暗光文字——无输入接口
          ctx.fillStyle = '#3a2e22'; round(ctx, x - sCELL / 2 + 2, y - sCELL / 2 + 2, sCELL - 4, sCELL - 4, 5); ctx.fill();
          ctx.strokeStyle = 'rgba(60,50,40,0.5)'; ctx.lineWidth = 1; ctx.stroke();
          // 微光：离墙中心越近越亮（双层光晕，无渐变开销）
          const gd = Math.hypot(cell.space.col - 7.5, cell.space.row - 11.5);
          const glow = Math.max(0, 1 - gd / 11);
          if (glow > 0) {
            ctx.fillStyle = 'rgba(220,190,120,' + (glow * 0.10).toFixed(3) + ')';
            round(ctx, x - sCELL / 2 + 2, y - sCELL / 2 + 2, sCELL - 4, sCELL - 4, 5); ctx.fill();
          }
          // 暗光文字：每行一条承诺（墙区 row 4-19 → 索引 0-15），发暗光不刺眼
          const contracts = (BR.getPlayerData && BR.getPlayerData().contracts) || [];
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
          }
          return;
        }
        const WALL_COLORS = ['#b08968', '#9a8a6a', '#7a9a8a', '#8a8a8a'];
        ctx.fillStyle = WALL_COLORS[wallIdx]; round(ctx, x - sCELL / 2 + 2, y - sCELL / 2 + 2, sCELL - 4, sCELL - 4, 5); ctx.fill();
        ctx.strokeStyle = 'rgba(60,50,40,0.5)'; ctx.lineWidth = 1; ctx.stroke();
        return;
      }`);

// ── 5. 契约 tab 渲染（替换占位块）──
step('FG.contractTab',
  `      } else {
        ctx.fillStyle = '#8a8a6a'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('契约内容接入中——写下的承诺会显示在契约壁的微光墙上。', R.px + R.pw / 2, contentY + 30);
      }`,
  `      } else {
        const cl = ((BR.getPlayerData && BR.getPlayerData().contracts) || []).slice(0, 8);
        if (contractMode === 'list') {
          if (!cl.length) {
            ctx.fillStyle = '#8a8a6a'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('还没有承诺。写下的字会出现在契约壁的微光墙上。', R.px + R.pw / 2, contentY + 30);
          } else {
            cl.forEach((c, i) => {
              const iy = contentY + 8 + i * 34;
              const dt = new Date(c.createdAt);
              const ds = (dt.getMonth() + 1) + '/' + dt.getDate();
              ctx.fillStyle = '#5a5a4a'; ctx.font = '10px sans-serif'; ctx.textAlign = 'left';
              ctx.fillText(ds, R.px + 20, iy);
              ctx.fillStyle = '#d4c8a8'; ctx.font = '12px sans-serif';
              ctx.fillText(c.text.length > 26 ? c.text.substring(0, 26) + '…' : c.text, R.px + 20, iy + 16, R.pw - 40);
            });
          }
          ctx.fillStyle = 'rgba(138,186,138,0.16)'; round(ctx, R.px + 16, R.py + R.ph - 52, 100, 36, 8); ctx.fill();
          ctx.strokeStyle = '#8aba8a'; ctx.lineWidth = 1; ctx.stroke();
          ctx.fillStyle = '#b8dcb8'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('写一条', R.px + 66, R.py + R.ph - 34);
          ctx.textBaseline = 'top';
        } else {
          ctx.fillStyle = '#8a8a6a'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left';
          ctx.fillText('写下承诺（回车上墙 · ESC 取消）', R.px + 16, contentY + 14);
          ctx.fillStyle = '#d4c8a8'; ctx.font = '13px sans-serif';
          ctx.fillText((contractDraft || '……') + (contractDraft.length < 60 ? '▍' : ''), R.px + 16, contentY + 40, R.pw - 32);
          ctx.fillStyle = 'rgba(60,60,44,0.9)'; round(ctx, R.px + 16, R.py + R.ph - 52, 80, 36, 8); ctx.fill();
          ctx.strokeStyle = '#5a5a44'; ctx.lineWidth = 1; ctx.stroke();
          ctx.fillStyle = '#8a8a6a'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('取消', R.px + 56, R.py + R.ph - 34);
          ctx.fillStyle = 'rgba(138,186,138,0.16)'; round(ctx, R.px + R.pw - 96, R.py + R.ph - 52, 80, 36, 8); ctx.fill();
          ctx.strokeStyle = '#8aba8a'; ctx.lineWidth = 1; ctx.stroke();
          ctx.fillStyle = '#b8dcb8'; ctx.font = '12px sans-serif';
          ctx.fillText('上墙', R.px + R.pw - 56, R.py + R.ph - 34);
          ctx.textBaseline = 'top';
        }
      }`);

// ── 6. terminalClick：contract 按钮命中 ──
step('FG.contractHit',
  `    if (terminalTab === 'diary') {
      if (diaryMode === 'list' && hit(R.px + 16, R.py + R.ph - 52, 100, 36)) return 'diary:new';
      if (diaryMode === 'write') {
        if (hit(R.px + 16, R.py + R.ph - 52, 80, 36)) return 'diary:cancel';
        if (hit(R.px + R.pw - 96, R.py + R.ph - 52, 80, 36)) return 'diary:save';
      }
    }
    return null;`,
  `    if (terminalTab === 'diary') {
      if (diaryMode === 'list' && hit(R.px + 16, R.py + R.ph - 52, 100, 36)) return 'diary:new';
      if (diaryMode === 'write') {
        if (hit(R.px + 16, R.py + R.ph - 52, 80, 36)) return 'diary:cancel';
        if (hit(R.px + R.pw - 96, R.py + R.ph - 52, 80, 36)) return 'diary:save';
      }
    }
    if (terminalTab === 'contract') {
      if (contractMode === 'list' && hit(R.px + 16, R.py + R.ph - 52, 100, 36)) return 'contract:new';
      if (contractMode === 'write') {
        if (hit(R.px + 16, R.py + R.ph - 52, 80, 36)) return 'contract:cancel';
        if (hit(R.px + R.pw - 96, R.py + R.ph - 52, 80, 36)) return 'contract:save';
      }
    }
    return null;`);

// ── 7. 皮肤 click：contract 动作分派 ──
step('P.contractAction',
  `        if (act && act.startsWith('diary:')) {
          const sub = act.substring(6);
          if (sub === 'new') FG.diaryStart();
          else if (sub === 'cancel') FG.diaryCancel();
          else if (sub === 'save') FG.diarySave();
          return;
        }
        if (act === 'outside') { FG.closeTerminal(); return; }`,
  `        if (act && act.startsWith('diary:')) {
          const sub = act.substring(6);
          if (sub === 'new') FG.diaryStart();
          else if (sub === 'cancel') FG.diaryCancel();
          else if (sub === 'save') FG.diarySave();
          return;
        }
        if (act && act.startsWith('contract:')) {
          const sub = act.substring(9);
          if (sub === 'new') FG.contractStart();
          else if (sub === 'cancel') FG.contractCancel();
          else if (sub === 'save') FG.contractSave();
          return;
        }
        if (act === 'outside') { FG.closeTerminal(); return; }`);

// ── 8. ESC：契约写态先取消 ──
step('P.esc5',
  `        if (FG.getTerminalState && FG.getTerminalState().open) {
          if (FG.isDiaryWriting && FG.isDiaryWriting()) { FG.diaryCancel(); return; }
          FG.closeTerminal(); return;
        }`,
  `        if (FG.getTerminalState && FG.getTerminalState().open) {
          if (FG.isDiaryWriting && FG.isDiaryWriting()) { FG.diaryCancel(); return; }
          if (FG.isContractWriting && FG.isContractWriting()) { FG.contractCancel(); return; }
          FG.closeTerminal(); return;
        }`);

// ── 9. keydown：契约输入（diary 分支后加）──
step('P.contractKey',
  `      const tsK = FG.getTerminalState && FG.getTerminalState();
      if (tsK && tsK.open && tsK.tab === 'diary' && FG.isDiaryWriting && FG.isDiaryWriting()) {
        e.preventDefault();
        if (e.key === 'Enter') FG.diarySave();
        else if (e.key === 'Backspace') FG.diaryBackspace();
        else if (e.key.length === 1) FG.diaryType(e.key);
        return;
      }
    });`,
  `      const tsK = FG.getTerminalState && FG.getTerminalState();
      if (tsK && tsK.open && tsK.tab === 'diary' && FG.isDiaryWriting && FG.isDiaryWriting()) {
        e.preventDefault();
        if (e.key === 'Enter') FG.diarySave();
        else if (e.key === 'Backspace') FG.diaryBackspace();
        else if (e.key.length === 1) FG.diaryType(e.key);
        return;
      }
      if (tsK && tsK.open && tsK.tab === 'contract' && FG.isContractWriting && FG.isContractWriting()) {
        e.preventDefault();
        if (e.key === 'Enter') FG.contractSave();
        else if (e.key === 'Backspace') FG.contractBackspace();
        else if (e.key.length === 1) FG.contractType(e.key);
        return;
      }
    });`);

// ── 10. compositionend：契约中文输入 ──
step('P.ime5',
  `      const tsI = FG.getTerminalState && FG.getTerminalState();
      if (tsI && tsI.open && tsI.tab === 'diary' && FG.isDiaryWriting && FG.isDiaryWriting() && e.data) { FG.diaryType(e.data); return; }`,
  `      const tsI = FG.getTerminalState && FG.getTerminalState();
      if (tsI && tsI.open && tsI.tab === 'diary' && FG.isDiaryWriting && FG.isDiaryWriting() && e.data) { FG.diaryType(e.data); return; }
      if (tsI && tsI.open && tsI.tab === 'contract' && FG.isContractWriting && FG.isContractWriting() && e.data) { FG.contractType(e.data); return; }`);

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
console.log('CONTRACT OK (' + done.length + ')');
