// 修复：中文输入（IME 中转框）——纯 canvas 无可编辑元素，输入法不激活
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. HTML：隐藏 IME 中转框（透明、1px、不抢焦点视觉）──
step('HTML.ime',
  `  <div id="view"><canvas id="c"></canvas><div id="popup"></div></div>`,
  `  <div id="view"><canvas id="c"></canvas><div id="popup"></div><input id="ime-helper" style="position:fixed;opacity:0;width:1px;height:1px;left:0;top:0;border:0;padding:0;pointer-events:none" autocomplete="off"></div>`);

// ── 2. FG：聚焦/失焦 IME 中转框（写模式激活时聚焦，否则输入法不弹）──
step('FG.imeFn',
  `  function diaryStart() { diaryMode = 'write'; diaryDraft = ''; render(); }
  function diaryCancel() { diaryMode = 'list'; diaryDraft = ''; render(); }
  function diarySave() {
    if (BR.addDiary) BR.addDiary(diaryDraft);
    diaryMode = 'list'; diaryDraft = ''; render();
  }`,
  `  // IME 中转：写模式激活时聚焦隐藏输入框（否则浏览器不启动中文输入法）
  function focusIme() { const el = document.getElementById('ime-helper'); if (el) { el.value = ''; try { el.focus(); } catch(e) {} } }
  function blurIme() { const el = document.getElementById('ime-helper'); if (el) { try { el.blur(); } catch(e) {} } }
  function diaryStart() { diaryMode = 'write'; diaryDraft = ''; focusIme(); render(); }
  function diaryCancel() { diaryMode = 'list'; diaryDraft = ''; blurIme(); render(); }
  function diarySave() {
    if (BR.addDiary) BR.addDiary(diaryDraft);
    diaryMode = 'list'; diaryDraft = ''; blurIme(); render();
  }`);

step('FG.imeFn2',
  `  function contractStart() { contractMode = 'write'; contractDraft = ''; render(); }
  function contractCancel() { contractMode = 'list'; contractDraft = ''; render(); }
  function contractSave() {
    if (BR.addContract) BR.addContract(contractDraft);
    contractMode = 'list'; contractDraft = ''; render();
  }`,
  `  function contractStart() { contractMode = 'write'; contractDraft = ''; focusIme(); render(); }
  function contractCancel() { contractMode = 'list'; contractDraft = ''; blurIme(); render(); }
  function contractSave() {
    if (BR.addContract) BR.addContract(contractDraft);
    contractMode = 'list'; contractDraft = ''; blurIme(); render();
  }`);

// ── 3. eavesSetMode：place_note 聚焦 / 其他失焦 ──
step('FG.imeEaves',
  `  function eavesSetMode(mode, selItem) { if (!eavesPanel) return; eavesPanel.mode = mode; if (selItem) eavesSelItem = selItem; if (mode === 'view') { eavesSelItem = null; eavesNote = ''; } render(); }`,
  `  function eavesSetMode(mode, selItem) {
    if (!eavesPanel) return;
    eavesPanel.mode = mode;
    if (selItem) eavesSelItem = selItem;
    if (mode === 'place_note') focusIme();
    else blurIme();
    if (mode === 'view') { eavesSelItem = null; eavesNote = ''; }
    render();
  }`);

// ── 4. FG 导出 ──
step('FG.imeExport',
  `    openTerminal, closeTerminal, setTerminalTab, isTerminalCell, getTerminalState, terminalClick,`,
  `    openTerminal, closeTerminal, setTerminalTab, isTerminalCell, getTerminalState, terminalClick,
    focusIme, blurIme,`);

// ── 5. 皮肤 compositionend：用 helper.value（比 e.data 可靠）+ 终端关闭时失焦 ──
step('P.imeComposition',
  `    window.addEventListener('compositionend', e => {
      composing = false;
      const tsI = FG.getTerminalState && FG.getTerminalState();
      if (tsI && tsI.open && tsI.tab === 'diary' && FG.isDiaryWriting && FG.isDiaryWriting() && e.data) { FG.diaryType(e.data); return; }
      if (tsI && tsI.open && tsI.tab === 'contract' && FG.isContractWriting && FG.isContractWriting() && e.data) { FG.contractType(e.data); return; }
      if (FG.getEavesPanel && FG.getEavesPanel() && FG.getEavesPanel().mode === 'place_note' && e.data) FG.eavesType(e.data);
    });`,
  `    window.addEventListener('compositionend', e => {
      composing = false;
      // IME 组合文本从中转框读取（比 e.data 可靠，兼容各输入法/浏览器）
      const helper = document.getElementById('ime-helper');
      const txt = helper && helper.value ? helper.value : (e.data || '');
      if (helper) helper.value = '';
      const tsI = FG.getTerminalState && FG.getTerminalState();
      if (tsI && tsI.open && tsI.tab === 'diary' && FG.isDiaryWriting && FG.isDiaryWriting() && txt) { FG.diaryType(txt); return; }
      if (tsI && tsI.open && tsI.tab === 'contract' && FG.isContractWriting && FG.isContractWriting() && txt) { FG.contractType(txt); return; }
      if (FG.getEavesPanel && FG.getEavesPanel() && FG.getEavesPanel().mode === 'place_note' && txt) FG.eavesType(txt);
    });`);

// ── 6. ESC 链：关闭终端/面板时失焦 ──
step('P.escIme',
  `        if (FG.getTerminalState && FG.getTerminalState().open) {
          if (FG.isDiaryWriting && FG.isDiaryWriting()) { FG.diaryCancel(); return; }
          if (FG.isContractWriting && FG.isContractWriting()) { FG.contractCancel(); return; }
          FG.closeTerminal(); return;
        }`,
  `        if (FG.getTerminalState && FG.getTerminalState().open) {
          if (FG.isDiaryWriting && FG.isDiaryWriting()) { FG.diaryCancel(); return; }
          if (FG.isContractWriting && FG.isContractWriting()) { FG.contractCancel(); return; }
          FG.closeTerminal(); FG.blurIme(); return;
        }`);

step('P.escIme2',
  `        if (FG.getEavesPanel && FG.getEavesPanel()) { FG.closeEavesPanel(); return; }`,
  `        if (FG.getEavesPanel && FG.getEavesPanel()) { FG.closeEavesPanel(); FG.blurIme(); return; }`);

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
console.log('IME FIX OK (' + done.length + ')');
