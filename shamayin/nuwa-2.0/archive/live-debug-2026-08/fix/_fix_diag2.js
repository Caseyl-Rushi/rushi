const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. 诊断：render 里每秒输出缩放参数（debug=1）──
step('诊断',
  `    visualScale = Math.max(currentScale, minVisual);
    // 统一坐标：世界像素以 scale=1 为基础`,
  `    visualScale = Math.max(currentScale, minVisual);
    // 运行时诊断（debug=1）：每秒输出缩放关键参数——定位白边/漂移
    if (window.location.search.includes('debug=1')) {
      if (!window.__dbgT) window.__dbgT = 0;
      const _now = Date.now();
      if (_now - window.__dbgT > 1000) {
        window.__dbgT = _now;
        const _dpr = window.devicePixelRatio || 1;
        console.log('[视图] ' + JSON.stringify({
          scene: sceneMode, cur: +currentScale.toFixed(2), vis: +visualScale.toFixed(2),
          minV: +minVisual.toFixed(2), CELL: +CELL.toFixed(1), STEP: +STEP.toFixed(1),
          sCELL: +(CELL * visualScale).toFixed(1),
          vw: +(cv.width / _dpr).toFixed(0), vh: +(cv.height / _dpr).toFixed(0),
          viewX: +viewX.toFixed(0), viewY: +viewY.toFixed(0)
        }));
      }
    }
    // 统一坐标：世界像素以 scale=1 为基础`);

// ── 2. 查清屏背景色 ──
// 找 render 开头的清屏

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
console.log('DIAG OK (' + done.length + ')');
