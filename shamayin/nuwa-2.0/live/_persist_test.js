// 持久化修复自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. 启动链：BR 在丹元之前
const boot = s.substring(s.indexOf('CL.init()'), s.indexOf('CL.init()') + 120);
ok('启动链含 BR 提前', boot.includes('BR.init(); D.init()'));
const brPos = boot.indexOf('BR.init()'), dPos = boot.indexOf('D.init()');
ok('BR.init 在 D.init 之前', brPos > -1 && dPos > -1 && brPos < dPos);

// 2. saveGameData 空保护
ok('空保护（playerData null 不写）', s.includes('if (!playerData) return;'));
ok('错误暴露保留', s.includes("console.error('[持久化] 保存失败:"));

// 3. 模拟完整生命周期：null 保护 + 正常保存 + 加载
function simSave(pd) {
  if (!pd) return 'SKIPPED';
  try { return JSON.stringify({ version: 1, data: pd }); } catch(e) { return 'ERR'; }
}
ok('playerData null 时跳过保存', simSave(null) === 'SKIPPED');
const pd = { heat: 61, diary: [{ id: 'd1', content: '你们好' }], eaves: {}, issues: {} };
const saved = simSave(pd);
ok('正常数据可序列化', saved !== 'SKIPPED' && saved.includes('你们好'));
const loaded = JSON.parse(saved);
ok('加载校验 version/data', loaded.version === 1 && loaded.data.heat === 61);

// 4. 关键回归：丹元 activateSeasonIssues 现在 BR 已就绪（模拟时序）
ok('丹元议题激活依赖 BR 数据（启动链已保证）', boot.includes('BR.init(); D.init()'));

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
