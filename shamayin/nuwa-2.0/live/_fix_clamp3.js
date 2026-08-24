// clamp 职责分离：弹性(拖拽/惯性) / 硬锁(松手回正) / 自由(缩放聚焦)——修复弹性被 render 硬锁覆盖的 bug
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// 1. clampCamera 签名 + 横向三态
const old1 = `  // 弹性回弹：拖拽中允许越界半格，越界部分压缩（橡皮筋感）；松手后硬锁回正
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
const new1 = `  // 弹性回弹：拖拽中允许越界半格，越界部分压缩（橡皮筋感）；松手后硬锁回正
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
  // xMode：横向三态——'elastic'（拖拽/惯性：留白尽头橡皮筋）/'lock'（松手回正）/'free'（缩放聚焦：横向自由，锚点不失效）
  function clampCamera(elastic, xMode) {`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, new1);

// 2. 街道横向分支：三态
const old2 = `      // 横向：展开方向（向右滑）无限自由；回看方向（向左滑）到留白尽头（地标中心 - 4 格留白）
      // 卷轴意象：地标右侧是留白（将来放卷首说明）——留白有限，画卷外不能去
      const minX = 0.5 * STEP - 4 * STEP;
      if (viewX < minX) viewX = elastic ? elasticClamp(viewX, minX, Infinity) : minX;
    }`;
const new2 = `      // 横向：展开方向（向右滑）无限自由；回看方向（向左滑）到留白尽头（地标中心 - 4 格留白）
      // 卷轴意象：地标右侧是留白（将来放卷首说明）——留白有限，画卷外不能去
      // xMode 三态：拖拽弹性 / 松手硬锁 / 缩放聚焦自由（锚点不失效）
      const minX = 0.5 * STEP - 4 * STEP;
      if (xMode === 'elastic') {
        if (viewX < minX) viewX = elasticClamp(viewX, minX, Infinity);
      } else if (xMode === 'lock') {
        if (viewX < minX) viewX = minX;
      }
      // 'free'（默认）：横向不处理
    }`;
if (!s.includes(old2)) { console.log('FAIL 2'); process.exit(1); }
s = s.replace(old2, new2);

// 3. pan 街道：弹性 + 位移 0 时硬锁回正
const old3 = `      // 街道卷轴：方向翻转后 pan 反号（向左拖 → 内容左移 → 卷轴往左展开）
      viewX += dx / visualScale;
      viewY -= dy / visualScale;
      clampCamera(true);  // 拖拽中：弹性回弹（软）`;
const new3 = `      // 街道卷轴：方向翻转后 pan 反号（向左拖 → 内容左移 → 卷轴往左展开）
      viewX += dx / visualScale;
      viewY -= dy / visualScale;
      // 位移 0（松手回正帧）→ 硬锁；有位移（拖拽/惯性）→ 弹性
      clampCamera(dx !== 0 || dy !== 0, dx !== 0 || dy !== 0 ? 'elastic' : 'lock');`;
if (!s.includes(old3)) { console.log('FAIL 3'); process.exit(1); }
s = s.replace(old3, new3);

// 4. pan 阳台：同样处理（阳台横向 wrap 不受 xMode 影响）
const old4 = `        const totalPX = BALCONY_COLS * STEP;
        viewX = ((viewX % totalPX) + totalPX) % totalPX;
        clampCamera(true);  // 拖拽中：弹性回弹（软）`;
const new4 = `        const totalPX = BALCONY_COLS * STEP;
        viewX = ((viewX % totalPX) + totalPX) % totalPX;
        clampCamera(dx !== 0 || dy !== 0);  // 拖拽中弹性（阳台无横向边界，xMode 不影响）`;
if (!s.includes(old4)) { console.log('FAIL 4'); process.exit(1); }
s = s.replace(old4, new4);

// 5. render：横向自由（不破坏缩放锚点）
const old5 = `    if (sceneMode === 'balcony' || sceneMode === 'street') clampCamera();`;
const new5 = `    if (sceneMode === 'balcony' || sceneMode === 'street') clampCamera(false, 'free');  // 渲染帧：纵向硬锁，横向自由（缩放聚焦锚点不失效）`;
if (!s.includes(old5)) { console.log('FAIL 5'); process.exit(1); }
s = s.replace(old5, new5);

// 6. pullAnchor：横向自由
const old6 = `    clampCamera();  // 立即应用边界约束（防中间帧越界；横向自由不受影响）`;
const new6 = `    clampCamera(false, 'free');  // 立即应用边界约束（防中间帧越界；横向自由——缩放锚点不失效）`;
if (!s.includes(old6)) { console.log('FAIL 6'); process.exit(1); }
s = s.replace(old6, new6);

// 7. 惯性末帧：pan(0,0) 硬锁回正
const old7 = `function startInertia(){if(Math.abs(velX)<1&&Math.abs(velY)<1)return;const damp=('ontouchstart'in window)?0.92:0.97;function step(){FG.pan(velX,velY);velX*=damp;velY*=damp;if(Math.abs(velX)<0.3&&Math.abs(velY)<0.3){FG.pan(-velX*0.3,-velY*0.3);inertiaId=null;return}inertiaId=requestAnimationFrame(step)}inertiaId=requestAnimationFrame(step)}`;
const new7 = `function startInertia(){if(Math.abs(velX)<1&&Math.abs(velY)<1)return;const damp=('ontouchstart'in window)?0.92:0.97;function step(){FG.pan(velX,velY);velX*=damp;velY*=damp;if(Math.abs(velX)<0.3&&Math.abs(velY)<0.3){FG.pan(-velX*0.3,-velY*0.3);FG.pan(0,0);inertiaId=null;return}inertiaId=requestAnimationFrame(step)}inertiaId=requestAnimationFrame(step)}`;
if (!s.includes(old7)) { console.log('FAIL 7'); process.exit(1); }
s = s.replace(old7, new7);

// 8. mouseup/touchend：无惯性时回正（位移 0 硬锁）
const old8 = `cv.addEventListener('mouseup', () => { if(isDragging)startInertia(); isDragging = false; });`;
const new8 = `cv.addEventListener('mouseup', () => { if(isDragging){FG.pan(0,0);startInertia();} isDragging = false; });`;
if (!s.includes(old8)) { console.log('FAIL 8'); process.exit(1); }
s = s.replace(old8, new8);

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('CLAMP 三态 OK');
