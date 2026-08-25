// 阳台·房间展示位：数据层（摆进房间 = 安置闭环）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. BR initEmpty：displaySlots ──
step('BR.empty6',
  `      issues: {},            // 拾光板·世界议题：{ id: { ...pool, state:'voting'|'closed', result, closeAt } }`,
  `      displaySlots: {},      // 房间展示位：{ slotId: { relicId, name, from, placedAt, placedTime } }
      issues: {},            // 拾光板·世界议题：{ id: { ...pool, state:'voting'|'closed', result, closeAt } }`);

// ── 2. BR 方法：摆上/取回/查询 ──
step('BR.displayMethods',
  `  function save() { saveGameData(); }`,
  `  function save() { saveGameData(); }
  // 房间展示位：查询
  function getDisplaySlots() { return playerData ? (playerData.displaySlots || {}) : {}; }
  // 摆上：从持有列表移入房间（摆进房间 = 安置，失信时钟解除）
  function placeDisplay(slotId, relic) {
    if (!playerData || !relic) return null;
    if (!playerData.displaySlots) playerData.displaySlots = {};
    if (playerData.displaySlots[slotId]) return null;  // 已占用
    playerData.displaySlots[slotId] = { relicId: relic.id, name: relic.name, from: relic.from, placedAt: relic.placedAt || '', placedTime: CL.getTick() };
    const i = (playerData.heldRelics || []).findIndex(h => h.id === relic.id);
    if (i >= 0) playerData.heldRelics.splice(i, 1);
    saveGameData();
    return playerData.displaySlots[slotId];
  }
  // 取回：从房间回到持有列表（可继续流转回檐下）
  function takeDisplay(slotId) {
    if (!playerData || !playerData.displaySlots || !playerData.displaySlots[slotId]) return null;
    const d = playerData.displaySlots[slotId];
    if (!playerData.heldRelics) playerData.heldRelics = [];
    playerData.heldRelics.push({ id: d.relicId, name: d.name, from: d.from, placedAt: d.placedAt, takenTime: d.placedTime });
    delete playerData.displaySlots[slotId];
    saveGameData();
    return d;
  }`);

// ── 3. BR 导出 ──
step('BR.export7',
  `getActiveIssues, addDiary, addContract };`,
  `getActiveIssues, addDiary, addContract, getDisplaySlots, placeDisplay, takeDisplay };`);

for (const st of steps) {
  if (s.includes(st.oldText)) {
    s = s.replace(st.oldText, st.newText);
    done.push('✅ ' + st.name);
  } else {
    console.log('❌ FAIL: ' + st.name);
    const idx = s.indexOf(st.oldText.substring(0, 60));
    console.log('   prefix at:', idx);
    process.exit(1);
  }
}
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
done.forEach(d => console.log(d));
console.log('DISPLAY DATA OK (' + done.length + ')');
