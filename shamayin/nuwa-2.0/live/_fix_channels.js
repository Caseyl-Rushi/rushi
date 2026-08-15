// 契约壁三通道信息流：3 条贯通通道（横/竖随机）·3 条契约文字流动·场景内固定
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. 契约壁分支：横幅式逐行渲染移除（文字交给通道流整体绘制）──
step('去横幅',
  `          // 暗光文字由整体绘制（drawContractMatrix：矩阵式漂浮，见 render 末尾）
          return;`,
  `          // 暗光文字由整体绘制（drawContractMatrix：三通道信息流，见 render 末尾）
          return;`);

// 找当前横幅式渲染的实际文本（回退后是逐行渲染）
const oldRow = s.indexOf('const ci = cell.space.row - 4;');
if (oldRow >= 0) {
  // 找到横幅式渲染块并替换
  const segStart = s.lastIndexOf('          // 暗光文字', oldRow - 300);
  const segEnd = s.indexOf('return;', oldRow) + 8;
  if (segStart >= 0 && segEnd > segStart) {
    const oldSeg = s.substring(segStart, segEnd);
    const newSeg = `          // 暗光文字由整体绘制（drawContractMatrix：三通道信息流，见 render 末尾）
          return;`;
    s = s.replace(oldSeg, newSeg);
    console.log('✅ 横幅式渲染块已替换');
  } else {
    console.log('❌ 横幅块定位失败');
  }
} else {
  console.log('ℹ️ 未找到逐行渲染（可能已是占位）');
}

// ── 2. 通道流状态 + 生成（替换 contractZones 相关）──
step('通道状态',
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
      const y = 5 + Math.random() * 9;  // 5~14（不贴边）
      contractZones.push({ x, y, w, mode: modes[i], color: colors[i] });
    }
  }`,
  `  // 契约壁三通道信息流：3 条贯通通道（横/竖随机）·场景进入时生成·场景内固定不变
  // 每条通道：type 'h'(横贯左右) / 'v'(纵贯上下)，pos = 通道在墙上的位置（0~1），speed 流动速度
  let contractZones = null, contractEnter = 0;
  function ensureContractZones() {
    if (sceneMode !== 'balcony') { contractZones = null; return; }
    if (contractZones) return;
    contractEnter = Date.now();
    const colors = ['rgba(210,190,140,', 'rgba(225,205,160,', 'rgba(200,178,128,'];
    contractZones = [];
    for (let i = 0; i < 3; i++) {
      contractZones.push({
        type: Math.random() < 0.5 ? 'h' : 'v',   // 横/竖随机
        pos: 0.12 + Math.random() * 0.76,         // 通道位置（不贴边：0.12~0.88）
        speed: 14 + Math.random() * 18,           // 流动速度（像素/秒，肉眼可读）
        color: colors[i],
        offset: Math.random() * 100               // 初始相位（不同步）
      });
    }
  }`);

// ── 3. 通道流渲染（替换矩阵渲染主体）──
step('通道渲染',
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
        } else if (z.mode === 2) {
          // 浮现：淡入→保持→淡出（长周期，像墙慢慢记起）
          const cyc = ((now / 1000 + phase) % 9) / 9;
          alpha = cyc < 0.3 ? cyc / 0.3 * 0.8 : (cyc < 0.75 ? 0.8 : (1 - (cyc - 0.75) / 0.25) * 0.8);
        }
        c.fillStyle = z.color + alpha.toFixed(2) + ')';
        c.fillText(ct.text, cx, cy);
      });`,
  `      // 三通道信息流：随机 3 条契约，各占一条通道，沿通道流动（跑马灯回绕）
      const wallW = wx1 - wx0, wallH = wy1 - wy0;
      const now = Date.now();
      const elapsed = (now - contractEnter) / 1000;   // 进入场景以来的秒数
      const shown = contracts.slice(0, Math.min(3, contracts.length));
      shown.forEach((ct, i) => {
        const z = contractZones[i];
        if (!z) return;
        // 小字号（肉眼可见即可，不大）
        let fsize = Math.max(8, Math.min(13, wallH * 0.045));
        c.font = fsize + 'px "Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif';
        const textW = c.measureText(ct.text).width;
        // 流动偏移（回绕循环）
        const travel = elapsed * z.speed + z.offset;
        if (z.type === 'h') {
          // 横向通道：文字左右流动，贯通整墙
          const cy = wy0 + z.pos * wallH;
          const span = wallW + textW;                  // 完整行程（文字出墙到另一端）
          const tx = wx0 - textW + (travel % span);    // 从墙左外流入 → 右外流出 → 回绕
          c.fillStyle = z.color + '0.6)';
          c.textAlign = 'left'; c.textBaseline = 'middle';
          c.fillText(ct.text, tx, cy);
        } else {
          // 纵向通道：文字上下流动（竖排），贯通整墙
          const cx = wx0 + z.pos * wallW;
          const charH = fsize * 1.4;
          const textH = ct.text.length * charH;
          const span = wallH + textH;
          const ty = wy0 - textH + (travel % span);
          c.fillStyle = z.color + '0.6)';
          c.textAlign = 'center'; c.textBaseline = 'top';
          // 竖排逐字
          for (let k = 0; k < ct.text.length; k++) {
            c.fillText(ct.text[k], cx, ty + k * charH);
          }
        }
      });`);

for (const st of steps) {
  if (s.includes(st.oldText)) {
    s = s.replace(st.oldText, st.newText);
    done.push('✅ ' + st.name);
  } else {
    console.log('⚠️ 跳过(可能已被替换): ' + st.name);
  }
}
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
done.forEach(d => console.log(d));
console.log('CHANNELS OK');
