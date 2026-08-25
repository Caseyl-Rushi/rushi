// 彻底解决街道缩放露白：minVisual 按 44 行(36+8呼吸边)+溢出·街道暗色底色
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. minVisual：街道按 44 行 + 溢出 2 格（屏幕任何缩放被格子覆盖）──
step('minVisual44',
  `    const minVisual = Math.max(0.15, sceneMode === 'balcony'
      ? (vh + 2 * STEP) / (24 * STEP)
      : (vh - 60) / (gridRows * STEP));`,
  `    // 呼吸边宁可溢出不能留白：任何缩放屏幕都被格子覆盖
    // 街道：44 行（36 带 + 上下 8 呼吸边）+ 溢出 2 格；房间：24 行 + 溢出 2 格
    const minVisual = Math.max(0.15, sceneMode === 'balcony'
      ? (vh + 2 * STEP) / (24 * STEP)
      : (vh + 2 * STEP) / (44 * STEP));`);

// ── 2. 街道暗色底色（clearRect 后立即铺底，防任何残余透明露白）──
step('街道底色',
  `    ctx.clearRect(0, 0, vw, vh);
    // 时间海：占位深空背景`,
  `    ctx.clearRect(0, 0, vw, vh);
    // 街道：先铺暗色底（任何未被格子覆盖的区域都是暗色，不露白）
    if (sceneMode === 'street') { ctx.fillStyle = '#1e1c16'; ctx.fillRect(0, 0, vw, vh); }
    // 时间海：占位深空背景`);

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
console.log('FILL OK (' + done.length + ')');
