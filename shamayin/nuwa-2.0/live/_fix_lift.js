const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. 渲染：固定 40px 上移 → 剩余空间一半（最小缩放对称）──
step('render.lift',
  `      const y = (worldPY - viewY) * visualScale + vh / 2 - (sceneMode === 'balcony' ? Math.min(40, vh * 0.05) : 0);  // 画面整体上移：封顶 40px（大屏不过分、小屏够用）`,
  `      // 视觉上移 = 未撑满空间的一半（封顶 40px）：最小缩放时剩余空间小 → 上移趋 0，上下对称不飞出
      const liftY = sceneMode === 'balcony' ? Math.max(0, Math.min(40, (vh - 24 * STEP * visualScale) * 0.5)) : 0;
      const y = (worldPY - viewY) * visualScale + vh / 2 - liftY;`);

// ── 2. getCell：同步 liftY 公式（点击不偏移）──
step('getCell.lift',
  `    // 阳台渲染时画面整体上移 40px（视觉居中），点击换算必须同步补偿，否则整墙点击错位
    const liftY = sceneMode === 'balcony' ? Math.min(40, vh * 0.05) : 0;
    const worldPX = viewX + (ex - vw / 2) / visualScale;
    const worldPY = viewY + (ey - vh / 2 + liftY) / visualScale;`,
  `    // 阳台渲染的画面上移 = 未撑满空间的一半（与渲染同一公式），点击换算同步补偿
    const liftY = sceneMode === 'balcony' ? Math.max(0, Math.min(40, (vh - 24 * STEP * visualScale) * 0.5)) : 0;
    const worldPX = viewX + (ex - vw / 2) / visualScale;
    const worldPY = viewY + (ey - vh / 2 + liftY) / visualScale;`);

for (const st of steps) {
  if (s.includes(st.oldText)) {
    s = s.replace(st.oldText, st.newText);
    done.push('✅ ' + st.name);
  } else {
    console.log('❌ FAIL: ' + st.name);
    const idx = s.indexOf(st.oldText.substring(0, 50));
    console.log('   prefix at:', idx);
    process.exit(1);
  }
}
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
done.forEach(d => console.log(d));
console.log('LIFT FIX OK (' + done.length + ')');
