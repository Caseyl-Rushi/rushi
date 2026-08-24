// 街道重构第一步：getMinVisual 提取 + requestViewport 动态化 + 横向回看 clamp
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// ── 1. 提取 getMinVisual（render 与 requestViewport 共用）──
const old1 = `    const minVisual = Math.max(0.05, (() => {
      if (sceneMode === 'balcony') {
        const worldW = BALCONY_COLS * STEP, worldH = BALCONY_ROWS * STEP;
        const ultra = vw / vh > 2 || vw / vh < 0.5;  // 极端比例：超宽横屏或超窄竖屏 → 全可见
        if (ultra) return Math.min(vw / worldW, vh / worldH);  // 全可见：四面墙完整（留艺术窄边）
        return Math.max(vw / worldW, vh / worldH);  // 全覆盖：恰好填满，不裁边缘
      }
      return vh / (36 * STEP);  // 街道：36 行恰好纵向填满（呼吸边是视觉延伸，不占世界尺寸）
    })());
    visualScale = Math.max(currentScale, minVisual);`;
const new1 = `    const minVisual = getMinVisual(vw, vh);
    visualScale = Math.max(currentScale, minVisual);`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, new1);

// 在 getMinVisual 定义前插入函数（放在 clampCamera 前的 elasticClamp 附近）
const anchor = `  // 弹性回弹：拖拽中允许越界半格，越界部分压缩（橡皮筋感）；松手后硬锁回正`;
const fn = `  // 最小视觉比例（唯一公式来源）：render 与 requestViewport 共用——任何屏幕比例下世界不露白
  // 阳台：常规全覆盖（cover，恰好填满不裁边缘）；极端比例（超宽/超窄）全可见（contain）
  // 街道：36 行恰好纵向填满（呼吸边是视觉延伸，不占世界尺寸）
  function getMinVisual(vw, vh) {
    return Math.max(0.05, (() => {
      if (sceneMode === 'balcony') {
        const worldW = BALCONY_COLS * STEP, worldH = BALCONY_ROWS * STEP;
        const ultra = vw / vh > 2 || vw / vh < 0.5;
        if (ultra) return Math.min(vw / worldW, vh / worldH);
        return Math.max(vw / worldW, vh / worldH);
      }
      return vh / (36 * STEP);
    })());
  }

  // 弹性回弹：拖拽中允许越界半格，越界部分压缩（橡皮筋感）；松手后硬锁回正`;
if (!s.includes(anchor)) { console.log('FAIL 1b'); process.exit(1); }
s = s.replace(anchor, fn);

// ── 2. requestViewport 动态化：展开范围 = 当前缩放下可见格数 + 缓冲 ──
const old2 = `    // 街道场景：正常展开
    const c = Math.floor(viewX / STEP), r = Math.floor(viewY / STEP);
    if (!force && c === lastReqCol && r === lastReqRow) return;
    lastReqCol = c; lastReqRow = r;
    // 视口缓冲层：屏可见区外四周各 3 格预加载（解决快拖露底色）
    const viewW = COLS + 8, viewH = ROWS + 5;
    const preloadMargin = 3;`;
const new2 = `    // 街道场景：正常展开
    const c = Math.floor(viewX / STEP), r = Math.floor(viewY / STEP);
    if (!force && c === lastReqCol && r === lastReqRow) return;
    lastReqCol = c; lastReqRow = r;
    // 展开范围动态化（白边根治）：可见格数 = 屏幕 / 当前缩放后的格距（含最小缩放托底）
    // 全景时展开 ~59 列、近观时展开 ~10 列——展开范围永远 ≥ 可见范围 + 缓冲
    const dprR = window.devicePixelRatio || 1;
    const vwR = cv.width / dprR, vhR = cv.height / dprR;
    const visScale = Math.max(currentScale, getMinVisual(vwR, vhR));
    const visCols = Math.ceil(vwR / (STEP * visScale));
    const visRows = Math.ceil(vhR / (STEP * visScale));
    const viewW = visCols + 8, viewH = visRows + 5;
    const preloadMargin = 3;`;
if (!s.includes(old2)) { console.log('FAIL 2'); process.exit(1); }
s = s.replace(old2, new2);

// ── 3. 横向回看 clamp（地标中心 - 4 格留白，弹性）──
const old3 = `      // 横向：完全自由（街道无限延伸，地标只是参考点不是边界——用户有权拖出视野探索左侧）
    }`;
const new3 = `      // 横向：展开方向（向右滑）无限自由；回看方向（向左滑）到留白尽头（地标中心 - 4 格留白）
      // 卷轴意象：地标右侧是留白（将来放卷首说明）——留白有限，画卷外不能去
      const minX = 0.5 * STEP - 4 * STEP;
      if (viewX < minX) viewX = elastic ? elasticClamp(viewX, minX, Infinity) : minX;
    }`;
if (!s.includes(old3)) { console.log('FAIL 3'); process.exit(1); }
s = s.replace(old3, new3);

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('重构第一步 OK');
