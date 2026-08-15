// Casey 精确修复：minVisual 去 +2STEP · clampCamera 36 行 · 初始 viewX 世界坐标
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. minVisual：去掉 +2*STEP（精确填满，不强制放大裁剪）──
step('minVisual精确',
  `    // 三态尺寸适配：任何屏幕比例下世界都不露白（细长屏全可见·常规全覆盖）
    const minVisual = Math.max(0.15, (() => {
      if (sceneMode === 'balcony') {
        const worldW = BALCONY_COLS * STEP, worldH = BALCONY_ROWS * STEP;
        const ultra = vw / vh > 2 || vw / vh < 0.5;  // 极端比例：超宽横屏（21:9）或超窄竖屏（手机竖持）→ 全可见
        if (ultra) return Math.min(vw / worldW, vh / worldH);  // 全可见：四面墙完整（留艺术窄边）
        return Math.max((vw + 2 * STEP) / worldW, (vh + 2 * STEP) / worldH);  // 全覆盖：呼吸边承接裁剪
      }
      return (vh + 2 * STEP) / (44 * STEP);  // 街道：纵向填满（36 带 + 8 呼吸边 + 溢出）
    })());`,
  `    // 三态尺寸适配：精确填满（不加额外偏移——呼吸边只是视觉延伸，不参与世界边界）
    const minVisual = Math.max(0.15, (() => {
      if (sceneMode === 'balcony') {
        const worldW = BALCONY_COLS * STEP, worldH = BALCONY_ROWS * STEP;
        const ultra = vw / vh > 2 || vw / vh < 0.5;  // 极端比例：超宽横屏或超窄竖屏 → 全可见
        if (ultra) return Math.min(vw / worldW, vh / worldH);  // 全可见：四面墙完整（留艺术窄边）
        return Math.max(vw / worldW, vh / worldH);  // 全覆盖：恰好填满，不裁边缘
      }
      return vh / (36 * STEP);  // 街道：36 行恰好纵向填满（呼吸边是视觉延伸，不占世界尺寸）
    })());`);

// ── 2. clampCamera 街道：36 行 + 横向滑动范围 [地标中心, 地标+一屏] ──
step('clampCamera街道',
  `    } else if (sceneMode === 'street') {
      const worldH = 44 * STEP;  // 36 带 + 8 呼吸边
      const visH = vhC / visualScale;
      if (worldH <= visH) viewY = worldH / 2;  // 全带可见 → 居中
      else viewY = Math.max(visH / 2, Math.min(worldH - visH / 2, viewY));  // 锁边界
      // 横向：右端回卷锚定（地标不丢），左端无限（卷轴往左展开）
      const c0 = 0.5 * STEP;
      const lo = c0 + (vwC * 0.7 - vwC / 2) / visualScale;
      if (viewX < lo) viewX = lo;
    }`,
  `    } else if (sceneMode === 'street') {
      const worldH = 36 * STEP;  // 仅实际街道行数（呼吸边是视觉延伸，不参与世界边界）
      const visH = vhC / visualScale;
      if (worldH <= visH) viewY = worldH / 2;  // 全可见 → 居中
      else viewY = Math.max(visH / 2, Math.min(worldH - visH / 2, viewY));  // 锁边界
      // 横向：地标（col 0）不消失，滑动范围 = 一屏世界宽
      const minX = 0.5 * STEP;  // 地标中心
      const halfScreenW = (vwC / 2) / visualScale;
      viewX = Math.max(minX, Math.min(minX + halfScreenW * 2, viewX));
    }`);

// ── 3. 街道初始 viewX：世界坐标（除以 tempScale）──
step('初始viewX',
  `    if (sceneMode === 'street') {
      // 首次进入：地标（卷轴第一列·最右）在屏幕右 1/4 处——从右往左拉开的第一幕
      viewX = streetLastViewX !== null ? streetLastViewX : (0.5 * STEP + (cv.width / (window.devicePixelRatio || 1)) * 0.25);
      viewY = streetLastViewY !== null ? streetLastViewY : 0.5 * STEP;
    }`,
  `    if (sceneMode === 'street') {
      // 首次进入：地标在屏幕右 2/3 处（世界坐标，先算 tempScale 再换算）
      const dprS = window.devicePixelRatio || 1;
      const vwS = cv.width / dprS, vhS = cv.height / dprS;
      const tempMin = vhS / (36 * STEP);
      const tempScale = Math.max(currentScale, tempMin);
      const halfW = (vwS / 2) / tempScale;
      viewX = streetLastViewX !== null ? streetLastViewX : (0.5 * STEP + halfW * 0.3);
      viewY = streetLastViewY !== null ? streetLastViewY : 0.5 * STEP;
    }`);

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
console.log('CASEY FIX OK (' + done.length + ')');
