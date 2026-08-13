// IME 焦点守护 自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

ok('守护 interval 存在', s.includes('setInterval'));
ok('守护周期 800ms', s.includes('}, 800);'));
ok('失焦补回聚焦', s.includes("document.activeElement !== h") && s.includes('h.focus()'));
ok('inWriteMode 覆盖三处写模式', s.includes("eavesPanel.mode === 'place_note'") && s.includes("ts.tab === 'diary'") && s.includes("ts.tab === 'contract'"));
ok('非写模式自动停守护', s.includes('clearInterval(imeGuardId); imeGuardId = null;'));
ok('blurIme 清守护', s.includes('if (imeGuardId) { clearInterval(imeGuardId); imeGuardId = null; }'));
ok('日记按键前补聚焦', s.includes("if (imeEl && document.activeElement !== imeEl) { try { imeEl.focus(); } catch(e) {} }"));
ok('契约按键前补聚焦', s.includes("if (imeEl2 && document.activeElement !== imeEl2) { try { imeEl2.focus(); } catch(e) {} }"));
// 回归：既有 IME 逻辑保留
ok('compositionend 转发保留', s.includes('FG.diaryType(txt)'));
ok('中转框仍在', s.includes('id="ime-helper"'));
ok('diaryStart 聚焦保留', s.includes("function diaryStart() { diaryMode = 'write'; diaryDraft = ''; focusIme();"));

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
