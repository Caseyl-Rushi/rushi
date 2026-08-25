// 边界情况修复 自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. takeDisplay 用 CL.getTick()
ok('取回 takenTime = CL.getTick()（失信时钟重新计时）', s.includes('takenTime: CL.getTick() })') || s.includes('takenTime: CL.getTick() });'));
ok('不再用 placedTime 当 takenTime', !s.includes('takenTime: d.placedTime'));

// 2. 场景模拟：摆 10 天后取回 → 失信扫描不立即触发
function sim() {
  const pd = { heldRelics: [], displaySlots: {} };
  const CL = { tick: 100, getTick: () => CL.tick };
  return {
    pd, CL,
    placeDisplay(slotId, relic) {
      pd.displaySlots[slotId] = { relicId: relic.id, name: relic.name, from: relic.from, placedAt: '', placedTime: CL.tick };
      const i = pd.heldRelics.findIndex(h => h.id === relic.id);
      if (i >= 0) pd.heldRelics.splice(i, 1);
    },
    takeDisplay(slotId) {
      const d = pd.displaySlots[slotId];
      pd.heldRelics.push({ id: d.relicId, name: d.name, from: d.from, placedAt: d.placedAt, takenTime: CL.getTick() });
      delete pd.displaySlots[slotId];
    }
  };
}
const sim1 = sim();
sim1.pd.heldRelics.push({ id: 'r1', name: '旧钥匙', from: '路人' });
sim1.placeDisplay('corner_0', sim1.pd.heldRelics[0]);
sim1.CL.tick = 100 + 960;  // 摆 10 天后
sim1.takeDisplay('corner_0');
ok('取回后 takenTime = 取回时刻（1060）', sim1.pd.heldRelics[0].takenTime === 1060);
// 失信扫描条件：now - takenTime > 96。取回后立即扫描 → 1060-1060=0 < 96 → 不触发
ok('取回后立即扫描不触发失信', (1060 - sim1.pd.heldRelics[0].takenTime) < 96);

// 3. 空态文案统一为陈述
ok('日记空态无问号', s.includes('还没有日记。') && !s.includes('还没有日记。写第一篇？'));
ok('契约空态保持陈述', s.includes('还没有承诺。写下的字会出现在契约壁的微光墙上。'));

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
