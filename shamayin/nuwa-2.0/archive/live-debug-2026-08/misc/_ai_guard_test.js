// 女娲 AI 回调 · 氛围守护 自检
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 与 integrated.html 同款逻辑
function aiGuard(heat, aiText, greeting, closing, sends) {
  if (!aiText) return;
  if (heat < 20) return;  // 寂灭：保持沉默
  if (heat < 40) aiText = aiText.split('，')[0] + '。';  // 冬藏：截半句
  const aiQuote = (greeting ? greeting + ' ' : '') + aiText + closing;
  sends.push(aiQuote);
}

const sends = [];
aiGuard(10, '今天天气不错，适合出门走走。', '', '', sends);
ok('寂灭 10：AI 被拦截，不替换', sends.length === 0);

aiGuard(30, '今天天气不错，适合出门走走。', '', '', sends);
ok('冬藏 30：截成半句', sends.length === 1 && sends[0] === '今天天气不错。');

aiGuard(60, '今天天气不错，适合出门走走。', '', '', sends);
ok('夏长 60：原样通过', sends.length === 2 && sends[0] === '今天天气不错。' && sends[1] === '今天天气不错，适合出门走走。');

aiGuard(80, '今天天气不错，适合出门走走。', '(他/她笑着向你走来)', '——你来了。', sends);
ok('春生 80：带开场收尾', sends.length === 3 && sends[2] === '(他/她笑着向你走来) 今天天气不错，适合出门走走。——你来了。');

// 边界
const s2 = [];
aiGuard(19, '话', '', '', s2);
ok('寂灭 19：拦截', s2.length === 0);
aiGuard(20, '话，长了点', '', '', s2);
ok('冬藏 20：截断生效', s2.length === 1 && s2[0] === '话。');
aiGuard(40, '话，长了点', '', '', s2);
ok('秋敛 40：不截断', s2.length === 2 && s2[1] === '话，长了点');
aiGuard(39, '没有逗号的话', '', '', s2);
ok('冬藏 39：无逗号也不报错', s2.length === 3 && s2[2] === '没有逗号的话。');

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
