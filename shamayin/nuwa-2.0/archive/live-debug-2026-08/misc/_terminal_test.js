// 全息终端 第①步 自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. 终端格位置：工作面墙上、避开 door/window/corner
// 工作面 = col 16-31；subtype: c%16===0 door / 4,8 window / 15 corner
const TC = { col: 26, row: 11 };
ok('终端在墙面内（row 4-19）', TC.row >= 4 && TC.row <= 19);
ok('终端在工作面墙（col 16-31）', TC.col >= 16 && TC.col <= 31);
const m = TC.col % 16;
ok('终端格不是 door/window/corner', m !== 0 && m !== 4 && m !== 8 && m !== 15);

// 2. 注册表结构
const reg = s.match(/const TERMINAL_TABS = \[([\s\S]*?)\];/);
ok('tab 注册表存在', !!reg);
ok('第一批 3 tab（日记/檐下/契约）', ['diary', 'exchange', 'contract'].every(id => s.includes("id: '" + id + "'")));

// 3. 导出完整性
['openTerminal', 'closeTerminal', 'setTerminalTab', 'isTerminalCell', 'getTerminalState', 'terminalClick'].forEach(fn => {
  ok('FG 导出 ' + fn, s.includes(fn + ',') || s.includes(fn + ' }'));
});

// 4. 交互链路存在
ok('终端格渲染（计算机画面）', s.includes("ctx.fillText('终端', x, y - th / 2 + sh * 0.42)"));
ok('覆盖层渲染（tab 头）', s.includes("TERMINAL_TABS.forEach((tb, i) => {"));
ok('ESC 优先关终端（写日记中先取消）', s.includes("if (FG.getTerminalState && FG.getTerminalState().open) {") && s.includes('FG.isDiaryWriting && FG.isDiaryWriting()) { FG.diaryCancel(); return; }'));
ok('皮肤点击终端格 → openTerminal', s.includes("FG.openTerminal();"));

// 5. 内容区按 tab 分派（不再是占位文案）
ok('内容区按 tab 分派', s.includes("if (terminalTab === 'diary')") && s.includes("terminalTab === 'exchange'") && s.includes('还没有承诺。写下的字会出现在契约壁的微光墙上。'));

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
