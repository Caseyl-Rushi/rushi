// IME 修复自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. HTML 中转框存在
ok('IME 中转框存在', s.includes('id="ime-helper"'));
ok('中转框隐藏样式', s.includes('opacity:0') && s.includes('pointer-events:none'));

// 2. FG 聚焦/失焦函数 + 导出
ok('focusIme/blurIme 定义', s.includes('function focusIme()') && s.includes('function blurIme()'));
ok('focusIme/blurIme 导出', s.includes('focusIme, blurIme,'));
ok('focusIme 聚焦 + 清空', s.includes("el.value = ''") && s.includes('el.focus()'));

// 3. 各写模式激活时聚焦
ok('日记写模式聚焦', s.includes("function diaryStart() { diaryMode = 'write'; diaryDraft = ''; focusIme();"));
ok('日记保存/取消失焦', s.includes("blurIme(); render();") );
ok('契约写模式聚焦', s.includes("function contractStart() { contractMode = 'write'; contractDraft = ''; focusIme();"));
ok('檐下写话模式聚焦', s.includes("if (mode === 'place_note') focusIme();"));

// 4. compositionend 用中转框
ok('compositionend 读 helper.value', s.includes("const txt = helper && helper.value ? helper.value : (e.data || '');"));
ok('转发后清空中转框', s.includes("if (helper) helper.value = '';"));

// 5. ESC 失焦
ok('ESC 关终端失焦', s.includes("FG.closeTerminal(); FG.blurIme();"));
ok('ESC 关檐下失焦', s.includes("FG.closeEavesPanel(); FG.blurIme();"));

// 6. 回归：核心链路仍在
ok('diarySave 逻辑保留', s.includes('if (BR.addDiary) BR.addDiary(diaryDraft);'));
ok('eavesSetMode 逻辑保留', s.includes("if (mode === 'view') { eavesSelItem = null; eavesNote = ''; }"));

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
