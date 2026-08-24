const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// ── 1-3 同上（clampCamera elastic + elasticClamp）──
const step1old = `  // 相机自适应锁边：中心行偏移正确（行中心 = row×STEP + 0.5×STEP）
  // 世界 ≤ 视口 → 居中；世界 > 视口 → 锁边界（按行中心计算）
  function clampCamera() {`;
const step1new = `  // 弹性回弹：拖拽中允许越界半格，越界部分压缩（橡皮筋感）；松手后硬锁回正
  function elasticClamp(v, min, max) {
    const over = 0.5 * STEP;  // 允许越界半格（视觉上像拉橡皮筋）
    v = Math.max(min - over, Math.min(max + over, v));
    if (v < min) return min + (v - min) * 0.3;  // 越界部分压缩
    if (v > max) return max + (v - max) * 0.3;
    return v;
  }

  // 相机自适应锁边：中心行偏移正确（行中心 = row×STEP + 0.5×STEP）
  // 世界 ≤ 视口 → 居中；世界 > 视口 → 锁边界（按行中心计算）
  // elastic=true（拖拽中）→ 软回弹；默认（松手/缩放/渲染）→ 硬锁回正
  function clampCamera(elastic) {`;
if (!s.includes(step1old)) { console.log('FAIL step1'); process.exit(1); }
s = s.replace(step1old, step1new);

const step2old = `      if (worldH <= visH) viewY = centerY;
      else {
        const minY = 0.5 * STEP + visH / 2;    // 首行中心 + 半视口
        const maxY = 23.5 * STEP - visH / 2;   // 末行中心 - 半视口
        viewY = Math.max(minY, Math.min(maxY, viewY));
      }
      // 阳台横向由环视（wrap）处理，无需额外限制`;
const step2new = `      if (worldH <= visH) viewY = centerY;
      else {
        const minY = 0.5 * STEP + visH / 2;    // 首行中心 + 半视口
        const maxY = 23.5 * STEP - visH / 2;   // 末行中心 - 半视口
        viewY = elastic ? elasticClamp(viewY, minY, maxY) : Math.max(minY, Math.min(maxY, viewY));
      }
      // 阳台横向由环视（wrap）处理，无需额外限制`;
if (!s.includes(step2old)) { console.log('FAIL step2'); process.exit(1); }
s = s.replace(step2old, step2new);

const step3old = `      if (worldH <= visH) viewY = centerY;
      else {
        const minY = (-18 * STEP) + 0.5 * STEP + visH / 2;
        const maxY = (17 * STEP) + 0.5 * STEP - visH / 2;
        viewY = Math.max(minY, Math.min(maxY, viewY));
      }`;
const step3new = `      if (worldH <= visH) viewY = centerY;
      else {
        const minY = (-18 * STEP) + 0.5 * STEP + visH / 2;
        const maxY = (17 * STEP) + 0.5 * STEP - visH / 2;
        viewY = elastic ? elasticClamp(viewY, minY, maxY) : Math.max(minY, Math.min(maxY, viewY));
      }`;
if (!s.includes(step3old)) { console.log('FAIL step3'); process.exit(1); }
s = s.replace(step3old, step3new);

// ── 4. getCell 改造（注意 2391 行是 2 空格缩进）──
const step4old = `  function getCell(ex, ey) {
  if (overlayMode) return null;
    const dpr = window.devicePixelRatio || 1; const vw = cv.width / dpr, vh = cv.height / dpr;
    // 屏幕坐标 → 世界像素坐标 → 世界格坐标
    // 街道卷轴翻转：col 大 → 屏幕左
    const worldPX = sceneMode === 'street'
      ? viewX - (ex - vw / 2) / visualScale
      : viewX + (ex - vw / 2) / visualScale;
    const worldPY = viewY + (ey - vh / 2) / visualScale;
    const col = Math.floor(worldPX / STEP);`;
const step4new = `  // 统一坐标变换（唯一公式来源）：渲染/点击/平移/缩放全部基于同一组互逆公式
  // 街道翻转：col 大 → 屏幕左（世界坐标"翻转"后渲染，地标 col 0 在右侧）
  function worldToScreenX(worldPX) {
    const dpr = window.devicePixelRatio || 1;
    const vw = cv.width / dpr;
    return sceneMode === 'street'
      ? (viewX - worldPX) * visualScale + vw / 2
      : (worldPX - viewX) * visualScale + vw / 2;
  }
  function worldToScreenY(worldPY) {
    const dpr = window.devicePixelRatio || 1;
    const vh = cv.height / dpr;
    return (worldPY - viewY) * visualScale + vh / 2;
  }
  function screenToWorldX(ex) {
    const dpr = window.devicePixelRatio || 1;
    const vw = cv.width / dpr;
    return sceneMode === 'street'
      ? viewX - (ex - vw / 2) / visualScale
      : viewX + (ex - vw / 2) / visualScale;
  }
  function screenToWorldY(ey) {
    const dpr = window.devicePixelRatio || 1;
    const vh = cv.height / dpr;
    return viewY + (ey - vh / 2) / visualScale;
  }

  function getCell(ex, ey) {
  if (overlayMode) return null;
    // 屏幕坐标 → 世界像素坐标 → 世界格坐标（统一公式：与渲染互逆）
    const worldPX = screenToWorldX(ex);
    const worldPY = screenToWorldY(ey);
    const col = Math.floor(worldPX / STEP);`;
if (!s.includes(step4old)) { console.log('FAIL step4'); process.exit(1); }
s = s.replace(step4old, step4new);

// ── 5. pan 阳台弹性 ──
const step5old = `        const totalPX = BALCONY_COLS * STEP;
        viewX = ((viewX % totalPX) + totalPX) % totalPX;
        clampCamera();  // 自适应锁边（世界>视口可环视，≤视口居中）`;
const step5new = `        const totalPX = BALCONY_COLS * STEP;
        viewX = ((viewX % totalPX) + totalPX) % totalPX;
        clampCamera(true);  // 拖拽中：弹性回弹（软）`;
if (!s.includes(step5old)) { console.log('FAIL step5'); process.exit(1); }
s = s.replace(step5old, step5new);

// ── 6. pan 街道弹性 ──
const step6old = `      // 街道卷轴：方向翻转后 pan 反号（向左拖 → 内容左移 → 卷轴往左展开）
      viewX += dx / visualScale;
      viewY -= dy / visualScale;
      clampCamera();`;
const step6new = `      // 街道卷轴：方向翻转后 pan 反号（向左拖 → 内容左移 → 卷轴往左展开）
      viewX += dx / visualScale;
      viewY -= dy / visualScale;
      clampCamera(true);  // 拖拽中：弹性回弹（软）`;
if (!s.includes(step6old)) { console.log('FAIL step6'); process.exit(1); }
s = s.replace(step6old, step6new);

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('UNIFY+ELASTIC OK (6)');
