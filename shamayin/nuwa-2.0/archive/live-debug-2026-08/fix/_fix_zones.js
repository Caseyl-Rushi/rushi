// 契约壁显示区重构：3 个固定显示区（3/5/7 格宽）·呼吸/掉落/浮现·场景内位置固定·不贴边
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. FG 状态：contractZones + 场景进入时间 ──
step('zones.state',
  `  // 契约壁矩阵文字：整面墙整体绘制（跨格），承诺以字块漂浮
  // 位置/数量确定性随机（同一天内稳定，跨天变化——墙上的字每天都在呼吸）
  function drawContractMatrix(c, vw, vh) {
    try {`,
  `  // 契约壁显示区：3 个固定区（3/5/7 格宽）·场景进入时随机生成·本场景内位置不切换
  // 模式：0 呼吸 / 1 掉落 / 2 浮现；颜色将来可由玩家选择（现预置三档暖色）
  let contractZones = null, contractEnter = 0;
  function ensureContractZones() {
    if (sceneMode !== 'balcony') { contractZones = null; return; }
    if (contractZones) return;
    contractEnter = Date.now();
    const widths = [3, 5, 7].sort(() => Math.random() - 0.5);
    const modes = [0, 1, 2].sort(() => Math.random() - 0.5);
    const colors = ['rgba(210,190,140,', 'rgba(225,205,160,', 'rgba(200,178,128,'];
    contractZones = [];
    for (let i = 0; i < 3; i++) {
      // 不贴边：起始列 1~（15-宽-1），起始行 5~14（墙面 4-19 行）
      const w = widths[i];
      const x = 1 + Math.random() * Math.max(1, 15 - w - 2);
      const y = 5 + Math.random() * 10;
      contractZones.push({ x, y, w, mode: modes[i], color: colors[i] });
    }
  }
  // 契约壁矩阵文字：3 个显示区整体绘制（跨格）
  function drawContractMatrix(c, vw, vh) {
    try {
    ensureContractZones();`);

// ── 2. 重写矩阵渲染（显示区模式）──
step('zones.render',
  `      // 数量随机（3~10，游戏日做种子：同一天稳定，跨天变化）
      const daySeed = Math.floor((CL.getTick ? CL.getTick() : 0) / 96);
      const count = Math.min(contracts.length, 3 + Math.floor(((hsh(daySeed, 0, 33) % 1000) / 1000) * Math.min(8, contracts.length)));  // clamp：不超过实际条数
      const wallW = wx1 - wx0, wallH = wy1 - wy0;
      const now = Date.now();
      for (let i = 0; i < count; i++) {
        const ct = contracts[i];
        // 确定性随机位置（同一条承诺永远同一片区域）
        const px = ((hsh(ct.id.length, i, 41) % 1000) / 1000);           // 0~1 横向
        const py = ((hsh(i, ct.id.length, 42) % 1000) / 1000);           // 0~1 纵向
        const phase = ((hsh(ct.id.length, i, 43) % 1000) / 1000) * Math.PI * 2;
        const size = 7 + ((hsh(i, 5, 44) % 1000) / 1000) * 5;            // 字号 7~12px
        // 呼吸：若隐若现（0.22 ~ 0.75）
        const alpha = 0.22 + 0.53 * (Math.sin(now / 1500 + phase) + 1) / 2;
        // 漂移：缓慢上下浮动（字块在呼吸，不是横幅）
        const drift = Math.sin(now / 2600 + phase * 1.7) * wallH * 0.05;
        const tx = wx0 + wallW * (0.06 + px * 0.88);
        const ty = wy0 + wallH * (0.10 + py * 0.80) + drift;
        c.fillStyle = 'rgba(210,190,140,' + alpha.toFixed(2) + ')';
        c.font = size + 'px "Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        // 完整一句话（不截断）；超宽时缩小字号适配
        let fsize = size;
        c.font = fsize + 'px "Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif';
        while (c.measureText(ct.text).width > wallW * 0.85 && fsize > 6) {
          fsize -= 0.5;
          c.font = fsize + 'px "Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif';
        }
        c.fillText(ct.text, tx, ty);
      }`,
  `      // 3 个显示区：显示最新 3 条（不够则全部），每个区一种模式
      const wallW = wx1 - wx0, wallH = wy1 - wy0;
      const now = Date.now();
      const zoneW = (wx1 - wx0) / 16;   // 每格屏幕宽
      const zoneH = (wy1 - wy0) / 16;   // 每格屏幕高
      const shown = contracts.slice(0, Math.min(3, contracts.length));
      shown.forEach((ct, i) => {
        const z = contractZones[i];
        if (!z) return;
        // 区屏幕矩形（不贴边已由生成保证）
        const zx0 = wx0 + z.x * zoneW, zy0 = wy0 + (z.y - 4) * zoneH;
        const zw = z.w * zoneW, zh = zoneH * 1.8;
        const cx = zx0 + zw / 2;
        // 字号按区宽适配（完整一句话）
        let fsize = Math.max(6, zw * 0.16);
        c.font = fsize + 'px "Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif';
        while (c.measureText(ct.text).width > zw * 0.92 && fsize > 5) {
          fsize -= 0.5;
          c.font = fsize + 'px "Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif';
        }
        const phase = i * 2.1;
        let alpha = 0.6, cy = zy0 + zh / 2;
        if (z.mode === 0) {
          // 呼吸：原地若隐若现
          alpha = 0.28 + 0.5 * (Math.sin(now / 1600 + phase) + 1) / 2;
        } else if (z.mode === 1) {
          // 掉落：进入场景时从区顶缓缓落定，落定后轻呼吸
          const tEl = (now - contractEnter) / 1000;
          const prog = Math.min(1, tEl / 2.2);
          const ease = 1 - Math.pow(1 - prog, 3);
          cy = zy0 + zh / 2 - (zh * 0.8) * (1 - ease);
          alpha = 0.35 + 0.4 * (Math.sin(now / 1800 + phase) + 1) / 2;
        } else {
          // 浮现：淡入→保持→淡出（长周期，像墙慢慢记起）
          const cyc = ((now / 1000 + phase) % 9) / 9;
          alpha = cyc < 0.3 ? cyc / 0.3 * 0.8 : (cyc < 0.75 ? 0.8 : (1 - (cyc - 0.75) / 0.25) * 0.8);
        }
        c.fillStyle = z.color + alpha.toFixed(2) + ')';
        c.fillText(ct.text, cx, cy);
      });`);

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
console.log('ZONES OK (' + done.length + ')');
