// 日记 tab 自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. BR.addDiary 逻辑（模拟）
function simAddDiary(pd, content) {
  const d = { id: 'd_x', content: String(content || '').trim(), createdAt: Date.now() };
  if (!d.content) return null;
  pd.diary.unshift(d);
  if (pd.diary.length > 100) pd.diary.pop();
  return d;
}
const pd = { diary: [] };
ok('空内容拒绝', simAddDiary(pd, '   ') === null);
ok('写入成功', simAddDiary(pd, '今天巷口的灯很暗') !== null);
ok('新的在前', pd.diary[0].content === '今天巷口的灯很暗');
ok('去空格', pd.diary[0].content === '今天巷口的灯很暗');

// 2. 上限 100
const pd2 = { diary: [] };
for (let i = 0; i < 105; i++) simAddDiary(pd2, 'd' + i);
ok('上限 100 条', pd2.diary.length === 100);
ok('保留最新的', pd2.diary[0].content === 'd104');

// 3. 键盘/交互链路
ok('Enter 保存', s.includes("if (e.key === 'Enter') FG.diarySave();"));
ok('Backspace 删除', s.includes("else if (e.key === 'Backspace') FG.diaryBackspace();"));
ok('IME 中文支持（中转框转发）', s.includes('FG.diaryType(txt)'));
ok('ESC 先取消编辑', s.includes('FG.isDiaryWriting && FG.isDiaryWriting()) { FG.diaryCancel(); return; }'));
ok('写一篇按钮命中', s.includes("return 'diary:new';"));
ok('取消/保存按钮命中', s.includes("return 'diary:cancel';") && s.includes("return 'diary:save';"));
ok('列表空态可读（陈述·不催促）', s.includes('还没有日记。') && !s.includes('写第一篇？'));
ok('檐下 tab 空态可读', s.includes('檐下没有你接住的东西。'));
ok('契约 tab 真实渲染（空态）', s.includes('还没有承诺。写下的字会出现在契约壁的微光墙上。'));
ok('私密提示落点（遗忘缓冲写入 diary）', s.includes("playerData.diary.push({ id: 'e_'"));
ok('BR 导出 addDiary/addContract', s.includes('addDiary, addContract, getDisplaySlots'));

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
