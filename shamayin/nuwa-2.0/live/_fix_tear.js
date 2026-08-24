// 撕裂+卡顿根治：兜底地形（缺失格即时画底色）+ 展开异步化（滑动帧不阻塞）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// ── 1. FG 侧兜底地形（确定性公式复制：hash/TERRAINS/baseTerrain + 简版 edge 判定）──
// 插在统一变换函数前
const anchor = `  // 统一坐标变换（唯一公式来源）：渲染/点击/平移/缩放全部基于同一组互逆公式`;
const fallback = `  // 兜底地形（撕裂感根治）：展开滞后时，缺失格用确定性公式即时画底色——画面永不空白
  // 与阵元（S）侧同种子同公式——展开完成后内容自动覆盖，无跳变
  const FB_TERRAINS = ['road', 'road', 'road', 'building', 'building', 'shop', 'empty', 'crossroad', 'park', 'teahouse', 'library'];
  function fbHash(col, row, salt) { return ((col * 0x45d9f3b + row * 0x9e3779b9 + 0x72757368 + salt) >>> 0); }
  function fbTerrainFor(col, row) {
    if (col < 0 || col > STREET_END_COL) return 'edge';  // 卷首/卷终呼吸边
    if (row < -18 || row >= 18) return 'edge';           // 上下呼吸边
    if (col === 0 && row === 0) return 'landmark';
    return FB_TERRAINS[Math.abs(fbHash(col, row, 0)) % FB_TERRAINS.length];
  }
  const FB_COLORS = { 'road': '#3A3220', 'building': '#222018', 'crossroad': '#443A28', 'shop': '#2A2218', 'teahouse': '#281E16', 'library': '#1E1A2A', 'park': '#1E2A16', 'empty': '#1A1812', 'landmark': '#3A3220', 'edge': 'rgba(32,30,26,0.92)' };

  // 统一坐标变换（唯一公式来源）：渲染/点击/平移/缩放全部基于同一组互逆公式`;
if (!s.includes(anchor)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(anchor, fallback);

// ── 2. 渲染循环：cells 缺失格补画兜底地形 ──
// 在 cells.forEach 之前插入：构建 Set 索引 + 兜底绘制
const old2 = `    // 统一坐标：世界像素以 scale=1 为基础
    // 屏幕坐标 = (世界坐标 − 世界中心) × scale + 屏幕中心
    cells.forEach((cell) => {`;
const new2 = `    // 统一坐标：世界像素以 scale=1 为基础
    // 屏幕坐标 = (世界坐标 − 世界中心) × scale + 屏幕中心
    // 兜底地形（撕裂根治）：先画视口内缺失格（展开滞后时画面不空白），cells 覆盖后自然替换
    if (sceneMode === 'street') {
      const cs = new Set(cells.map(c => c.space.col + '_' + c.space.row));
      const fcol0 = Math.floor((viewX - vw / 2 / visualScale) / STEP), fcol1 = Math.floor((viewX + vw / 2 / visualScale) / STEP);
      const frow0 = Math.floor((viewY - vh / 2 / visualScale) / STEP), frow1 = Math.floor((viewY + vh / 2 / visualScale) / STEP);
      for (let fc = fcol0; fc <= fcol1; fc++) {
        for (let fr = frow0; fr <= frow1; fr++) {
          if (cs.has(fc + '_' + fr)) continue;  // cells 已有（正常渲染覆盖）
          const ft = fbTerrainFor(fc, fr);
          const fx = (viewX - (fc * STEP + STEP / 2)) * visualScale + vw / 2;
          const fy = ((fr * STEP + STEP / 2) - viewY) * visualScale + vh / 2;
          const fs2 = STEP * visualScale;
          if (fx < -fs2 || fx > vw + fs2 || fy < -fs2 || fy > vh + fs2) continue;
          ctx.fillStyle = FB_COLORS[ft] || '#1A1812';
          ctx.fillRect(fx - fs2 / 2, fy - fs2 / 2, fs2, fs2);
        }
      }
    }
    cells.forEach((cell) => {`;
if (!s.includes(old2)) { console.log('FAIL 2'); process.exit(1); }
s = s.replace(old2, new2);

// ── 3. requestViewport 异步化（展开不阻塞滑动帧）──
const old3 = `    const viewW = visCols + 8, viewH = visRows + 5;
    const preloadMargin = 3;
    T.send({ type: 'query', from: '浮光', to: '阵元', channel: 'grid.expand', payload: { space: { x: viewX / STEP, y: viewY / STEP, scale: currentScale }, viewport: { width: viewW + preloadMargin * 2, height: viewH + preloadMargin * 2 } } });`;
const new3 = `    const viewW = visCols + 8, viewH = visRows + 5;
    const preloadMargin = 3;
    // 异步展开（卡顿根治）：请求延后到空闲执行——滑动帧不被上千 cells 生成阻塞（兜底地形保证画面不空白）
    const _px = { x: viewX / STEP, y: viewY / STEP, scale: currentScale }, _pv = { width: viewW + preloadMargin * 2, height: viewH + preloadMargin * 2 };
    setTimeout(() => { T.send({ type: 'query', from: '浮光', to: '阵元', channel: 'grid.expand', payload: { space: _px, viewport: _pv } }); }, 0);`;
if (!s.includes(old3)) { console.log('FAIL 3'); process.exit(1); }
s = s.replace(old3, new3);

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('撕裂+卡顿根治 OK');
