// 修复：切换输入法后中文失效——写模式焦点守护（IME 重新绑定）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// 1. focusIme/blurIme 升级：interval 守护 + 强制重新绑定
const oldFn = `  // IME 中转：写模式激活时聚焦隐藏输入框（否则浏览器不启动中文输入法）
  function focusIme() { const el = document.getElementById('ime-helper'); if (el) { el.value = ''; try { el.focus(); } catch(e) {} } }
  function blurIme() { const el = document.getElementById('ime-helper'); if (el) { try { el.blur(); } catch(e) {} } }`;
const newFn = `  // IME 中转：写模式激活时聚焦隐藏输入框（否则浏览器不启动中文输入法）
  // 焦点守护：切换系统输入法会丢焦点/刷新 IME 绑定，定期补回聚焦
  let imeGuardId = null;
  function inWriteMode() {
    const ts = getTerminalState();
    if (ts.open) {
      if (ts.tab === 'diary' && isDiaryWriting()) return true;
      if (ts.tab === 'contract' && isContractWriting()) return true;
    }
    if (eavesPanel && eavesPanel.mode === 'place_note') return true;
    return false;
  }
  function focusIme() {
    const el = document.getElementById('ime-helper');
    if (el) { el.value = ''; try { el.focus(); } catch(e) {} }
    if (!imeGuardId) {
      imeGuardId = setInterval(() => {
        const h = document.getElementById('ime-helper');
        if (!inWriteMode()) { clearInterval(imeGuardId); imeGuardId = null; return; }
        // 失焦（输入法切换/系统抢焦点）→ 补回聚焦，让 IME 重新绑定当前输入法
        if (h && document.activeElement !== h) { try { h.focus(); } catch(e) {} }
      }, 800);
    }
  }
  function blurIme() {
    const el = document.getElementById('ime-helper');
    if (el) { try { el.blur(); } catch(e) {} }
    if (imeGuardId) { clearInterval(imeGuardId); imeGuardId = null; }
  }`;

if (s.includes(oldFn)) {
  s = s.replace(oldFn, newFn);
  console.log('✅ 焦点守护');
} else {
  console.log('❌ focusIme 未找到');
  process.exit(1);
}

// 2. keydown 写模式：按键前确保 helper 聚焦（切完输入法第一个键不丢）
const oldKey = `      const tsK = FG.getTerminalState && FG.getTerminalState();
      if (tsK && tsK.open && tsK.tab === 'diary' && FG.isDiaryWriting && FG.isDiaryWriting()) {`;
const newKey = `      const tsK = FG.getTerminalState && FG.getTerminalState();
      if (tsK && tsK.open && tsK.tab === 'diary' && FG.isDiaryWriting && FG.isDiaryWriting()) {
        const imeEl = document.getElementById('ime-helper');
        if (imeEl && document.activeElement !== imeEl) { try { imeEl.focus(); } catch(e) {} }`;
if (s.includes(oldKey)) {
  s = s.replace(oldKey, newKey);
  console.log('✅ 按键前补聚焦(日记)');
} else {
  console.log('❌ key-diary 未找到');
  process.exit(1);
}

const oldKey2 = `      if (tsK && tsK.open && tsK.tab === 'contract' && FG.isContractWriting && FG.isContractWriting()) {`;
const newKey2 = `      if (tsK && tsK.open && tsK.tab === 'contract' && FG.isContractWriting && FG.isContractWriting()) {
        const imeEl2 = document.getElementById('ime-helper');
        if (imeEl2 && document.activeElement !== imeEl2) { try { imeEl2.focus(); } catch(e) {} }`;
if (s.includes(oldKey2)) {
  s = s.replace(oldKey2, newKey2);
  console.log('✅ 按键前补聚焦(契约)');
} else {
  console.log('❌ key-contract 未找到');
  process.exit(1);
}

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('IME GUARD OK');
