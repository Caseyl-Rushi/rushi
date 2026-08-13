const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. 真 bug：取回后 takenTime 用取回时刻（失信时钟重新计时）──
step('takeDisplay.takenTime',
  `    if (!playerData.heldRelics) playerData.heldRelics = [];
    playerData.heldRelics.push({ id: d.relicId, name: d.name, from: d.from, placedAt: d.placedAt, takenTime: d.placedTime });
    delete playerData.displaySlots[slotId];`,
  `    if (!playerData.heldRelics) playerData.heldRelics = [];
    // 取回 = 重新持有：失信时钟从取回时刻重新计时（不能用摆进房间的旧时间，否则摆久的物品取回即触发失信）
    playerData.heldRelics.push({ id: d.relicId, name: d.name, from: d.from, placedAt: d.placedAt, takenTime: CL.getTick() });
    delete playerData.displaySlots[slotId];`);

// ── 2. 风格统一：日记空态改陈述（不催促）──
step('diary.emptyText',
  `            ctx.fillStyle = '#8a8a6a'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('还没有日记。写第一篇？', R.px + R.pw / 2, contentY + 30);`,
  `            ctx.fillStyle = '#8a8a6a'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('还没有日记。', R.px + R.pw / 2, contentY + 30);`);

for (const st of steps) {
  if (s.includes(st.oldText)) {
    s = s.replace(st.oldText, st.newText);
    done.push('✅ ' + st.name);
  } else {
    console.log('❌ FAIL: ' + st.name);
    process.exit(1);
  }
}
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
done.forEach(d => console.log(d));
console.log('FIX OK (' + done.length + ')');
