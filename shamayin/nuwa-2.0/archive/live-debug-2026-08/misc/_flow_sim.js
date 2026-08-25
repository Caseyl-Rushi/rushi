// 取回全流程数据模拟：检查"一件信物填满所有格子"是否数据层污染
const fs = require('fs');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 与 integrated.html 同款逻辑（提取关键函数）
function makeSim() {
  const pd = { eaves: {}, heldRelics: [], displaySlots: {} };
  const CL = { tick: 100, getTick: () => CL.tick };
  const BR = {
    pd, CL,
    getEaves: k => pd.eaves[k] || null,
    setEaves: (k, d) => { pd.eaves[k] = d; },
    takeRelic(key) {
      const e = this.getEaves(key);
      if (!e || e.state !== 'occupied' || !e.relic) return null;
      const relic = e.relic, now = CL.tick;
      if (relic.from === '旅人') { this.setEaves(key, { state: 'cooling', relic: null, cooldownUntil: now + 48 }); return { self: true }; }
      relic.takenBy = '旅人'; relic.takenTime = now;
      this.setEaves(key, { state: 'cooling', relic: null, cooldownUntil: now + 48 });
      pd.heldRelics.push(relic);
      return { self: false };
    },
    placeDisplay(slotId, relic) {
      if (!relic) return null;
      if (pd.displaySlots[slotId]) return null;
      pd.displaySlots[slotId] = { relicId: relic.id, name: relic.name, from: relic.from, placedAt: '', placedTime: CL.tick };
      const i = pd.heldRelics.findIndex(h => h.id === relic.id);
      if (i >= 0) pd.heldRelics.splice(i, 1);
      return pd.displaySlots[slotId];
    },
    takeDisplay(slotId) {
      if (!pd.displaySlots[slotId]) return null;
      const d = pd.displaySlots[slotId];
      pd.heldRelics.push({ id: d.relicId, name: d.name, from: d.from, placedAt: d.placedAt, takenTime: CL.tick });
      delete pd.displaySlots[slotId];
      return d;
    }
  };
  return BR;
}

// 场景：种子格 → 取走 → 摆展示位 → 取回
const sim = makeSim();
sim.pd.eaves['0_-18'] = { state: 'occupied', relic: { id: 'relic_s', name: '一把旧钥匙', from: '一个过路人', placedAt: 'x', placedTime: 50, takenBy: null, takenTime: null, season: '春', heatAtPlace: 60, lastViewer: null, viewedAt: null } };

// 取走
const t = sim.takeRelic('0_-18');
ok('取走成功（非自取）', t && !t.self);
ok('取走后仅该格 cooling', sim.getEaves('0_-18').state === 'cooling');
// 检查所有格子：只列有记录的
const eavesKeys = Object.keys(sim.pd.eaves);
ok('eaves 仅 1 条记录（无污染）', eavesKeys.length === 1 && eavesKeys[0] === '0_-18');
ok('持有 1 件', sim.pd.heldRelics.length === 1);

// 摆到展示位 corner_0
sim.placeDisplay('corner_0', sim.pd.heldRelics[0]);
ok('摆上后持有清空', sim.pd.heldRelics.length === 0);
ok('仅 corner_0 有物品', Object.keys(sim.pd.displaySlots).length === 1 && !!sim.pd.displaySlots['corner_0']);

// 取回
sim.takeDisplay('corner_0');
ok('取回后 displaySlots 全空', Object.keys(sim.pd.displaySlots).length === 0);
ok('持有回到 1 件', sim.pd.heldRelics.length === 1);
// 检查 9 个展示位渲染输入：全部 null
const slots = ['corner_0','corner_1','corner_2','corner_3','corner_4','corner_5','desk_0','desk_1','desk_2'];
ok('9 个展示位渲染输入全为 null（无"填满"）', slots.every(s2 => !sim.pd.displaySlots[s2]));

// 关键检查：heldRelics 与展示位互斥
ok('物品要么持有要么上架（无重复出现）', (() => {
  const all = [];
  sim.pd.heldRelics.forEach(h => all.push(h.id));
  Object.values(sim.pd.displaySlots).forEach(d => all.push(d.relicId));
  return all.length === 1;  // 只有 1 个实例
})());

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
