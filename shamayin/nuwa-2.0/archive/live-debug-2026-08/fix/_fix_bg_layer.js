const fs = require('fs');
const p = 'shamayin/nuwa-2.0/live/integrated.html';
let s = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

// ========== 1) 预加载 4 张背景图 + 背景绘制函数 ==========
const preloadBlock = `
  // ===== 背景图资产（2026-08-21 接入，61-64 长卷背景） =====
  const BG_ASSETS = {
    day:   { path: 'assets/bg/61-day.png',   img: null },
    dusk:  { path: 'assets/bg/62-dusk.png',  img: null },
    night: { path: 'assets/bg/63-night.png', img: null },
    far:   { path: 'assets/bg/64-far.png',   img: null }
  };
  function loadBgAssets() {
    for (const k in BG_ASSETS) {
      const a = BG_ASSETS[k];
      const img = new Image();
      img.onload = () => { a.img = img; render(); };   // 加载完成即重绘（背景浮现）
      img.onerror = () => { a.img = null; };           // 加载失败降级纯色，不阻塞
      img.src = a.path;
    }
  }
  // 按 gameHour 返回当前应显示的背景图（与昼夜滤镜时段一致：0-5夜 / 6-8晨 / 9-16昼 / 17-19黄昏 / 20-23夜）
  function bgForHour(h) {
    if (h >= 6 && h < 17) return BG_ASSETS.day.img;    // 清晨+白天
    if (h >= 17 && h < 20) return BG_ASSETS.dusk.img;  // 黄昏
    return BG_ASSETS.night.img;                        // 夜间（20-23 / 0-5）
  }
  // 街道场景背景绘制：天空铺满（视差 0.15x 循环平铺）+ 远景带（0.3x 循环平铺）
  function drawStreetBackground() {
    if (sceneMode !== 'street') return;
    const dpr2 = window.devicePixelRatio || 1;
    const vw2 = cv.width / dpr2, vh2 = cv.height / dpr2;
    const bg = bgForHour(gameHour || 12);
    if (bg) {
      // 天空：等比放大铺满（cover），视差 0.15x——双图循环平铺，绝不露白
      const scale = Math.max(vw2 / bg.width, vh2 / bg.height) * 1.15;  // 1.15 倍余量
      const bw = bg.width * scale, bh = bg.height * scale;
      const off = ((viewX * 0.15) % bw + bw) % bw;      // 正数模，防露白
      ctx.drawImage(bg, -off, (vh2 - bh) / 2, bw, bh);
      ctx.drawImage(bg, -off + bw, (vh2 - bh) / 2, bw, bh);
    }
    // 远景层 64：压在地平线（纵向 62% 起），视差 0.3x，双图循环平铺
    if (BG_ASSETS.far.img) {
      const fw = vw2 * 1.5, fh = vh2 * 0.36;
      const foff = ((viewX * 0.3) % fw + fw) % fw;
      const fy = vh2 * 0.62;
      ctx.drawImage(BG_ASSETS.far.img, -foff, fy, fw, fh);
      ctx.drawImage(BG_ASSETS.far.img, -foff + fw, fy, fw, fh);
    }
  }
`;

// 插入到 FG 模块头部（gameHour 定义之后，模块作用域内）
const anchor1 = '  let gameHour = 0;  // 当前游戏时间·时（0-23），由 time.pulse 更新，控制昼夜色调';
if (s.includes(anchor1)) {
  s = s.replace(anchor1, anchor1 + preloadBlock);
} else {
  console.log('ANCHOR1 NOT FOUND');
  process.exit(1);
}

// ========== 2) render() 中插入背景绘制 ==========
// 位置：时间海 early return 之后、clampCamera 之前（街道暗底之上盖背景）
const anchor2 = `    // 相机自适应锁边（每帧兜底：世界≤视口居中，>视口锁边界——白边与漂移的根治）`;
if (s.includes(anchor2)) {
  s = s.replace(anchor2, `    // ===== 背景层：街道天空/远景（61-64 贴图，视差循环平铺）=====
    drawStreetBackground();
    // 相机自适应锁边（每帧兜底：世界≤视口居中，>视口锁边界——白边与漂移的根治）`);
} else {
  console.log('ANCHOR2 NOT FOUND');
  process.exit(1);
}

// ========== 3) FG.init 里启动预加载 ==========
const anchor3 = `    requestAnimationFrame(() => { resize(); });  // 二次校准：确保 DOM 布局完成后 canvas 尺寸精确`;
if (s.includes(anchor3)) {
  s = s.replace(anchor3, `    requestAnimationFrame(() => { resize(); });  // 二次校准：确保 DOM 布局完成后 canvas 尺寸精确
    loadBgAssets();  // 预加载背景贴图（61-64），失败降级纯色`);
} else {
  console.log('ANCHOR3 NOT FOUND');
  process.exit(1);
}

fs.writeFileSync(p, s.replace(/\n/g, '\r\n'));
console.log('PATCHED OK');
