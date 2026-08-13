// 阳台·全息终端 ②：日记 tab（写/回看）+ 檐下 tab 汇总 + 契约 tab 占位
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. BR.addDiary ──
step('BR.addDiary',
  `  function save() { saveGameData(); }`,
  `  function save() { saveGameData(); }
  // 日记：写一篇（新的在前，上限 100 条）
  function addDiary(content) {
    if (!playerData) return null;
    if (!playerData.diary) playerData.diary = [];
    const d = { id: 'd_' + Date.now().toString(36), content: String(content || '').trim(), createdAt: Date.now() };
    if (!d.content) return null;
    playerData.diary.unshift(d);
    if (playerData.diary.length > 100) playerData.diary.pop();
    saveGameData();
    return d;
  }`);

step('BR.export4',
  `save, getIssues, getVotes, hasVoted, recordVote, issueHinted, markIssueHinted, getActiveIssues };`,
  `save, getIssues, getVotes, hasVoted, recordVote, issueHinted, markIssueHinted, getActiveIssues, addDiary };`);

// ── 2. FG：日记状态 + 函数（terminalClick 后）──
step('FG.diaryState',
  `    return null;  // 内容区：转发当前 tab（预留 onClick 接口）
  }`,
  `    // 内容区命中：diary tab 按钮（与渲染同款几何）
    const tabW2 = 76, tabH2 = 30, tabY2 = R.py + 38;
    const contentY2 = tabY2 + tabH2 + 10;
    if (terminalTab === 'diary') {
      if (diaryMode === 'list' && hit(R.px + 16, R.py + R.ph - 52, 100, 36)) return 'diary:new';
      if (diaryMode === 'write') {
        if (hit(R.px + 16, R.py + R.ph - 52, 80, 36)) return 'diary:cancel';
        if (hit(R.px + R.pw - 96, R.py + R.ph - 52, 80, 36)) return 'diary:save';
      }
    }
    return null;  // 内容区：转发当前 tab（预留 onClick 接口）
  }
  // 日记 tab：写/回看
  let diaryMode = 'list', diaryDraft = '';
  function diaryStart() { diaryMode = 'write'; diaryDraft = ''; render(); }
  function diaryCancel() { diaryMode = 'list'; diaryDraft = ''; render(); }
  function diarySave() {
    if (BR.addDiary) BR.addDiary(diaryDraft);
    diaryMode = 'list'; diaryDraft = ''; render();
  }
  function diaryType(ch) { if (diaryDraft.length < 60) { diaryDraft += ch; render(); } }
  function diaryBackspace() { diaryDraft = diaryDraft.slice(0, -1); render(); }
  function isDiaryWriting() { return diaryMode === 'write'; }`);

// ── 3. FG 导出 ──
step('FG.export4',
  `    openTerminal, closeTerminal, setTerminalTab, isTerminalCell, getTerminalState, terminalClick,`,
  `    openTerminal, closeTerminal, setTerminalTab, isTerminalCell, getTerminalState, terminalClick,
    diaryStart, diaryCancel, diarySave, diaryType, diaryBackspace, isDiaryWriting,`);

// ── 4. FG 终端内容区渲染：按 tab 分派（替换占位文案块）──
step('FG.tabRender',
  `      const cur = TERMINAL_TABS.find(t => t.id === terminalTab);
      ctx.fillStyle = '#8a8a6a'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('「' + (cur ? cur.label : '') + '」内容接入中——下一步挂进来。', R.px + R.pw / 2, contentY + (R.py + R.ph - contentY - 12) / 2);
      ctx.textBaseline = 'top';`,
  `      // 内容区按 tab 分派：日记（写/回看）/ 檐下（持有汇总）/ 契约（占位）
      if (terminalTab === 'diary') {
        const list = ((BR.getPlayerData && BR.getPlayerData().diary) || []).slice(0, 8);
        if (diaryMode === 'list') {
          if (!list.length) {
            ctx.fillStyle = '#8a8a6a'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('还没有日记。写第一篇？', R.px + R.pw / 2, contentY + 30);
          } else {
            list.forEach((d, i) => {
              const iy = contentY + 8 + i * 34;
              const dt = new Date(d.createdAt);
              const ds = (dt.getMonth() + 1) + '/' + dt.getDate() + ' ' + String(dt.getHours()).padStart(2, '0') + ':' + String(dt.getMinutes()).padStart(2, '0');
              ctx.fillStyle = '#5a5a4a'; ctx.font = '10px sans-serif'; ctx.textAlign = 'left';
              ctx.fillText(ds, R.px + 20, iy);
              ctx.fillStyle = '#c4c0b2'; ctx.font = '12px sans-serif';
              ctx.fillText(d.content.length > 26 ? d.content.substring(0, 26) + '…' : d.content, R.px + 20, iy + 16, R.pw - 40);
            });
          }
          ctx.fillStyle = 'rgba(138,186,138,0.16)'; round(ctx, R.px + 16, R.py + R.ph - 52, 100, 36, 8); ctx.fill();
          ctx.strokeStyle = '#8aba8a'; ctx.lineWidth = 1; ctx.stroke();
          ctx.fillStyle = '#b8dcb8'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('写一篇', R.px + 66, R.py + R.ph - 34);
          ctx.textBaseline = 'top';
        } else {
          ctx.fillStyle = '#8a8a6a'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left';
          ctx.fillText('写点什么（回车保存 · ESC 取消）', R.px + 16, contentY + 14);
          ctx.fillStyle = '#d4c8a8'; ctx.font = '13px sans-serif';
          ctx.fillText((diaryDraft || '……') + (diaryDraft.length < 60 ? '▍' : ''), R.px + 16, contentY + 40, R.pw - 32);
          ctx.fillStyle = 'rgba(60,60,44,0.9)'; round(ctx, R.px + 16, R.py + R.ph - 52, 80, 36, 8); ctx.fill();
          ctx.strokeStyle = '#5a5a44'; ctx.lineWidth = 1; ctx.stroke();
          ctx.fillStyle = '#8a8a6a'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('取消', R.px + 56, R.py + R.ph - 34);
          ctx.fillStyle = 'rgba(138,186,138,0.16)'; round(ctx, R.px + R.pw - 96, R.py + R.ph - 52, 80, 36, 8); ctx.fill();
          ctx.strokeStyle = '#8aba8a'; ctx.lineWidth = 1; ctx.stroke();
          ctx.fillStyle = '#b8dcb8'; ctx.font = '12px sans-serif';
          ctx.fillText('保存', R.px + R.pw - 56, R.py + R.ph - 34);
          ctx.textBaseline = 'top';
        }
      } else if (terminalTab === 'exchange') {
        const held = (BR.getHeldRelics ? BR.getHeldRelics() : []);
        ctx.textAlign = 'center';
        if (!held.length) {
          ctx.fillStyle = '#8a8a6a'; ctx.font = '12px sans-serif';
          ctx.fillText('檐下没有你接住的东西。', R.px + R.pw / 2, contentY + 30);
        } else {
          held.slice(0, 8).forEach((h, i) => {
            ctx.textAlign = 'left';
            ctx.fillStyle = '#c4c0b2'; ctx.font = '12px sans-serif';
            ctx.fillText(h.name, R.px + 20, contentY + 10 + i * 30);
            ctx.fillStyle = '#8a8a6a'; ctx.font = '10px sans-serif';
            ctx.fillText('来自 ' + (h.from || '？') + ' · 待安置（可放回檐下或摆进房间）', R.px + 20, contentY + 24 + i * 30);
          });
        }
        ctx.textBaseline = 'top';
      } else {
        ctx.fillStyle = '#8a8a6a'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('契约内容接入中——写下的承诺会显示在契约壁的微光墙上。', R.px + R.pw / 2, contentY + 30);
      }`);

// ── 5. 皮肤 click：diary 动作分派（tab: 分支后）──
step('P.diaryAction',
  `        if (act && act.startsWith('tab:')) { FG.setTerminalTab(act.substring(4)); return; }
        if (act === 'outside') { FG.closeTerminal(); return; }`,
  `        if (act && act.startsWith('tab:')) { FG.setTerminalTab(act.substring(4)); return; }
        if (act && act.startsWith('diary:')) {
          const sub = act.substring(6);
          if (sub === 'new') FG.diaryStart();
          else if (sub === 'cancel') FG.diaryCancel();
          else if (sub === 'save') FG.diarySave();
          return;
        }
        if (act === 'outside') { FG.closeTerminal(); return; }`);

// ── 6. ESC：写日记中先取消编辑 ──
step('P.esc4',
  `        if (FG.getTerminalState && FG.getTerminalState().open) { FG.closeTerminal(); return; }`,
  `        if (FG.getTerminalState && FG.getTerminalState().open) {
          if (FG.isDiaryWriting && FG.isDiaryWriting()) { FG.diaryCancel(); return; }
          FG.closeTerminal(); return;
        }`);

// ── 7. keydown：日记输入（eaves 分支后）──
step('P.diaryKey',
  `      const ep = FG.getEavesPanel && FG.getEavesPanel();
      if (ep && ep.mode === 'place_note') {
        e.preventDefault();
        if (e.key === 'Enter') {
          const name = FG.getEavesSel(), note = FG.getEavesNote();
          T.send({ type: 'command', from: '皮肤', to: '丹元', channel: 'eaves.place', payload: { key: ep.key, name, note } });
        } else if (e.key === 'Backspace') { FG.eavesBackspace(); }
        else if (e.key.length === 1) { FG.eavesType(e.key); }
      }
    });`,
  `      const ep = FG.getEavesPanel && FG.getEavesPanel();
      if (ep && ep.mode === 'place_note') {
        e.preventDefault();
        if (e.key === 'Enter') {
          const name = FG.getEavesSel(), note = FG.getEavesNote();
          T.send({ type: 'command', from: '皮肤', to: '丹元', channel: 'eaves.place', payload: { key: ep.key, name, note } });
        } else if (e.key === 'Backspace') { FG.eavesBackspace(); }
        else if (e.key.length === 1) { FG.eavesType(e.key); }
        return;
      }
      const tsK = FG.getTerminalState && FG.getTerminalState();
      if (tsK && tsK.open && tsK.tab === 'diary' && FG.isDiaryWriting && FG.isDiaryWriting()) {
        e.preventDefault();
        if (e.key === 'Enter') FG.diarySave();
        else if (e.key === 'Backspace') FG.diaryBackspace();
        else if (e.key.length === 1) FG.diaryType(e.key);
        return;
      }
    });`);

// ── 8. compositionend：中文输入支持终端日记 ──
step('P.ime4',
  `    window.addEventListener('compositionend', e => { composing = false; if (FG.getEavesPanel && FG.getEavesPanel() && FG.getEavesPanel().mode === 'place_note' && e.data) FG.eavesType(e.data); });`,
  `    window.addEventListener('compositionend', e => {
      composing = false;
      const tsI = FG.getTerminalState && FG.getTerminalState();
      if (tsI && tsI.open && tsI.tab === 'diary' && FG.isDiaryWriting && FG.isDiaryWriting() && e.data) { FG.diaryType(e.data); return; }
      if (FG.getEavesPanel && FG.getEavesPanel() && FG.getEavesPanel().mode === 'place_note' && e.data) FG.eavesType(e.data);
    });`);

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
console.log('DIARY TAB OK (' + done.length + ')');
