const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. render 末尾：契约壁通道流调用（阳台模式）──
step('render调用',
  `    // 拾光板面板：点击拾光板后显示（议题列表 → 详情投票 → 已决纸条）`,
  `    // 契约壁三通道信息流：3 条贯通通道（横/竖随机），契约文字沿通道流动
    if (sceneMode === 'balcony') drawContractMatrix(ctx, vw, vh);
    // 拾光板面板：点击拾光板后显示（议题列表 → 详情投票 → 已决纸条）`);

// ── 2. 状态 + 生成 + 渲染函数（插在 getCell 前）──
step('通道实现',
  `  function getCell(ex, ey) {`,
  `  // ── 契约壁 · 三通道信息流 ──
  // 3 条贯通通道（横贯左右 / 纵贯上下）·进入阳台时随机生成·场景内固定不变
  // 随机 3 条契约文字各占一条通道，沿通道流动（跑马灯回绕）；小字号暗光
  let contractZones = null, contractEnter = 0;
  function ensureContractZones() {
    if (sceneMode !== 'balcony') { contractZones = null; return; }
    if (contractZones) return;
    contractEnter = Date.now();
    const colors = ['rgba(210,190,140,', 'rgba(225,205,160,', 'rgba(200,178,128,'];
    contractZones = [];
    for (let i = 0; i < 3; i++) {
      contractZones.push({
        type: Math.random() < 0.5 ? 'h' : 'v',  // 横/竖随机
        pos: 0.12 + Math.random() * 0.76,       // 通道位置（不贴边 0.12~0.88）
        speed: 14 + Math.random() * 18,         // 流动速度（像素/秒，肉眼可读）
        color: colors[i],
        offset: Math.random() * 100             // 初始相位（三通道不同步）
      });
    }
  }
  function drawContractMatrix(c, vw, vh) {
    try {
      ensureContractZones();
      // 墙 0（契约壁）屏幕矩形：col 0-15, row 4-19
      const wx0 = (0 - viewX) * visualScale + vw / 2;
      const wx1 = (16 * STEP - viewX) * visualScale + vw / 2;
      const wy0 = (4 * STEP - viewY) * visualScale + vh / 2;
      const wy1 = (20 * STEP - viewY) * visualScale + vh / 2;
      if (wx1 < 0 || wx0 > vw || wy1 < 0 || wy0 > vh) return;
      const contracts = (BR.getPlayerData && BR.getPlayerData().contracts) || [];
      c.save();
      c.beginPath(); c.rect(wx0, wy0, wx1 - wx0, wy1 - wy0); c.clip();
      const wallW = wx1 - wx0, wallH = wy1 - wy0;
      const elapsed = (Date.now() - contractEnter) / 1000;
      const shown = contracts.slice(0, Math.min(3, contracts.length));
      if (!shown.length) {
        // 空墙：极暗呼吸提示
        const a = 0.18 + 0.10 * (Math.sin(Date.now() / 1800) + 1) / 2;
        c.fillStyle = 'rgba(180,160,120,' + a.toFixed(2) + ')';
        c.font = Math.max(8, wallH * 0.04) + 'px "Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('—— 墙还空着 ——', wx0 + wallW / 2, wy0 + wallH / 2);
      } else {
        shown.forEach((ct, i) => {
          const z = contractZones[i];
          if (!z || !ct) return;
          // 小字号：肉眼可见即可，不大
          const fsize = Math.max(8, Math.min(13, wallH * 0.045));
          c.font = fsize + 'px "Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif';
          const travel = elapsed * z.speed + z.offset;
          if (z.type === 'h') {
            // 横向通道：文字左右流动，贯通整墙（墙左外流入 → 右外流出 → 回绕）
            const textW = c.measureText(ct.text).width;
            const cy = wy0 + z.pos * wallH;
            const span = wallW + textW;
            const tx = wx0 - textW + (travel % span);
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
            for (let k = 0; k < ct.text.length; k++) {
              c.fillText(ct.text[k], cx, ty + k * charH);
            }
          }
        });
      }
      c.restore();
    } catch(e) { try { c.restore(); } catch(e2) {} if (window.location.search.includes('debug=1')) console.error('[契约壁]', e && e.message ? e.message : e); }
  }

  function getCell(ex, ey) {`);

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
console.log('CHANNELS OK (' + done.length + ')');
