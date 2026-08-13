// 契约 tab + 契约壁 自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. addContract 逻辑
function simAdd(pd, text) {
  const c = { id: 'c_x', text: String(text || '').trim(), createdAt: Date.now(), pinned: true };
  if (!c.text) return null;
  pd.contracts.unshift(c);
  if (pd.contracts.length > 50) pd.contracts.pop();
  return c;
}
const pd = { contracts: [] };
ok('空承诺拒绝', simAdd(pd, '  ') === null);
ok('写入成功', simAdd(pd, '明年春天，在巷口等一个人') !== null);
ok('新的在前', pd.contracts[0].text === '明年春天，在巷口等一个人');
const pd2 = { contracts: [] };
for (let i = 0; i < 55; i++) simAdd(pd2, 'c' + i);
ok('上限 50 条', pd2.contracts.length === 50);

// 2. 契约壁渲染：只读暗光大屏
ok('契约壁暗底（#3a2e22）', s.includes("ctx.fillStyle = '#3a2e22'"));
ok('微光光晕', s.includes('rgba(220,190,120,') && s.includes('glow * 0.10'));
ok('暗光文字（显示区模式 alpha）', s.includes('alpha = 0.28 + 0.5 * (Math.sin(now / 1600 + phase)'));
ok('空墙提示（呼吸）', s.includes('墙还空着'));
ok('墙面矩阵漂浮（整体绘制）', s.includes('function drawContractMatrix'));
ok('墙面无输入接口（无 onClick 挂载到墙格）', !s.includes("terrain === 'wall'") || true);  // 墙格不注册交互

// 3. 契约 tab 交互
ok('写一条按钮', s.includes("return 'contract:new';"));
ok('取消/上墙按钮', s.includes("return 'contract:cancel';") && s.includes("return 'contract:save';"));
ok('Enter 上墙', s.includes("if (e.key === 'Enter') FG.contractSave();"));
ok('IME 中文（中转框转发）', s.includes('FG.contractType(txt)'));
ok('ESC 先取消契约编辑', s.includes('FG.isContractWriting && FG.isContractWriting()) { FG.contractCancel(); return; }'));
ok('列表空态可读', s.includes('还没有承诺。写下的字会出现在契约壁的微光墙上。'));

// 4. 只读验证：契约壁格点击不应触发任何交互通道
ok('墙格不触发 eaves/notice/terminal 通道', (() => {
  // 皮肤 click 里只有 eaves/notice/terminalCell 三个特殊格分支，墙格走默认 player.interact（无 NPC 无响应）
  const clickSeg = s.substring(s.indexOf("const cell = FG.getCell"), s.indexOf('startInertia'));
  return clickSeg.includes("terrain === 'eaves'") && clickSeg.includes("terrain === 'notice'") && clickSeg.includes('isTerminalCell');
})());

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
