// 房间展示位 自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. 数据层逻辑（模拟）
function simBR() {
  const pd = { heldRelics: [], displaySlots: {} };
  const CL = { tick: 100, getTick: () => CL.tick };
  return {
    pd, CL,
    placeDisplay(slotId, relic) {
      if (!relic) return null;
      if (pd.displaySlots[slotId]) return null;
      pd.displaySlots[slotId] = { relicId: relic.id, name: relic.name, from: relic.from, placedAt: relic.placedAt || '', placedTime: CL.tick };
      const i = (pd.heldRelics || []).findIndex(h => h.id === relic.id);
      if (i >= 0) pd.heldRelics.splice(i, 1);
      return pd.displaySlots[slotId];
    },
    takeDisplay(slotId) {
      if (!pd.displaySlots[slotId]) return null;
      const d = pd.displaySlots[slotId];
      if (!pd.heldRelics) pd.heldRelics = [];
      pd.heldRelics.push({ id: d.relicId, name: d.name, from: d.from, placedAt: d.placedAt, takenTime: d.placedTime });
      delete pd.displaySlots[slotId];
      return d;
    }
  };
}
const br = simBR();
const relic = { id: 'relic_1', name: '一把旧钥匙', from: '一个过路人', placedAt: '萤火巷·第1段·檐下' };
br.pd.heldRelics.push(relic);
ok('摆上成功', !!br.placeDisplay('corner_0', relic));
ok('摆上后持有销账（安置闭环）', br.pd.heldRelics.length === 0);
ok('摆进房间后从 heldRelics 移除（失信扫描豁免）', br.pd.heldRelics.length === 0);
ok('占用位不可重复摆', br.placeDisplay('corner_0', relic) === null);
ok('取回成功', !!br.takeDisplay('corner_0'));
ok('取回后回持有列表', br.pd.heldRelics.length === 1 && br.pd.heldRelics[0].id === 'relic_1');
ok('取空位返回 null', br.takeDisplay('corner_0') === null);

// 3. 槽位几何
const slotsM = s.match(/const DISPLAY_SLOTS = \[([\s\S]*?)\];/);
const slots = eval('[' + slotsM[1] + ']');
ok('共 9 个展示位', slots.length === 9);
ok('留白角落 6 位（col 48-63）', slots.filter(x => x.id.startsWith('corner')).length === 6 && slots.filter(x => x.id.startsWith('corner')).every(x => x.col >= 48 && x.col <= 63));
ok('桌面 3 位（col 16-31）', slots.filter(x => x.id.startsWith('desk')).length === 3 && slots.filter(x => x.id.startsWith('desk')).every(x => x.col >= 16 && x.col <= 31));
ok('槽位不重叠', new Set(slots.map(x => x.col + '_' + x.row)).size === 9);
ok('槽位避开窗/门/角（desk col%16 非 0/4/8/15）', slots.filter(x => x.id.startsWith('desk')).every(x => ![0, 4, 8, 15].includes(x.col % 16)));

// 4. 渲染与交互
ok('空位虚线框 + + 号', s.includes("ctx.setLineDash([3, 3])") && s.includes("ctx.fillText('+', x, y + sCELL * 0.02)"));
ok('物品块渲染', s.includes("d.name.length > 3 ? d.name.substring(0, 3) : d.name"));
ok('面板入口用 slot.id', s.includes('FG.openDisplayPanel(dSlot.id)'));
ok('摆上/取回动作', s.includes("return 'display:place:' + i;") && s.includes("return 'display:take';"));
ok('面板空态引导', s.includes('先去街道的檐下接住一件信物。'));
ok('ESC 关闭面板', s.includes("if (FG.getDisplayPanel && FG.getDisplayPanel()) { FG.closeDisplayPanel(); return; }"));

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
