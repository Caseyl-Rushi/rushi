// 契约壁矩阵文字：随机位置/数量 + 呼吸 + 漂移（替代横幅式逐行）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. 契约壁分支：删除逐行文字渲染（保留暗底+微光），文字交给整体绘制 ──
step('移除横幅式',
  `          // 暗光文字：每行一条承诺（墙区 row 4-19 → 索引 0-15），发暗光不刺眼
          const contracts = (BR.getPlayerData && BR.getPlayerData().contracts) || [];
          const ci = cell.space.row - 4;
          const c = contracts[ci];
          // 暗字随缩放同步变化（sCELL 比例），固定像素会脱离格子大小
          const fsz = Math.max(6, sCELL * 0.13);
          if (c) {
            ctx.fillStyle = 'rgba(210,190,140,0.5)';
            ctx.font = fsz + 'px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(c.text.length > 8 ? c.text.substring(0, 8) + '…' : c.text, x, y + sCELL * 0.1);
          } else if (ci === 7 && !contracts.length) {
            ctx.fillStyle = 'rgba(180,160,120,0.25)';
            ctx.font = fsz + 'px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('——墙还空着——', x, y + sCELL * 0.1);
          }
          return;`,
  `          // 暗光文字由整体绘制（drawContractMatrix：矩阵式漂浮，见 render 末尾）
          return;`);

// ── 2. render 末尾：契约壁矩阵文字（阳台模式）──
step('矩阵绘制',
  `    // 拾光板面板：点击拾光板后显示（议题列表 → 详情投票 → 已决纸条）`,
  `    // 契约壁矩阵文字：随机位置/数量，呼吸 + 漂移（黑客帝国数字矩阵的安静版）
    if (sceneMode === 'balcony') drawContractMatrix(ctx, vw, vh);
    // 拾光板面板：点击拾光板后显示（议题列表 → 详情投票 → 已决纸条）`);

// ── 3. drawContractMatrix 函数（FG 内，render 后定义）──
step('矩阵函数',
  `  function getCell(ex, ey) {`,
  `  // 契约壁矩阵文字：整面墙整体绘制（跨格），承诺以字块漂浮
  // 位置/数量确定性随机（同一天内稳定，跨天变化——墙上的字每天都在呼吸）
  function drawContractMatrix(c, vw, vh) {
    // 墙 0（契约壁）屏幕矩形：col 0-15, row 4-19
    const wx0 = (0 - viewX) * visualScale + vw / 2;
    const wx1 = (16 * STEP - viewX) * visualScale + vw / 2;
    const wy0 = (4 * STEP - viewY) * visualScale + vh / 2;
    const wy1 = (20 * STEP - viewY) * visualScale + vh / 2;
    if (wx1 < 0 || wx0 > vw || wy1 < 0 || wy0 > vh) return;  // 墙面不在屏幕内
    const contracts = (BR.getPlayerData && BR.getPlayerData().contracts) || [];
    c.save();
    c.beginPath(); c.rect(wx0, wy0, wx1 - wx0, wy1 - wy0); c.clip();
    if (!contracts.length) {
      // 空墙：极暗的呼吸提示
      const a = 0.18 + 0.10 * (Math.sin(Date.now() / 1800) + 1) / 2;
      c.fillStyle = 'rgba(180,160,120,' + a.toFixed(2) + ')';
      c.font = Math.max(8, (wx1 - wx0) * 0.018) + 'px "Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('—— 墙还空着 ——', (wx0 + wx1) / 2, (wy0 + wy1) / 2);
    } else {
      // 数量随机（3~10，游戏日做种子：同一天稳定，跨天变化）
      const daySeed = Math.floor((CL.getTick ? CL.getTick() : 0) / 96);
      const count = 3 + Math.floor(dr(daySeed, 0, 33) * Math.min(8, contracts.length));
      const wallW = wx1 - wx0, wallH = wy1 - wy0;
      const now = Date.now();
      for (let i = 0; i < count; i++) {
        const ct = contracts[i];
        // 确定性随机位置（同一条承诺永远同一片区域）
        const px = dr(ct.id.length, i, 41);           // 0~1 横向
        const py = dr(i, ct.id.length, 42);           // 0~1 纵向
        const phase = dr(ct.id.length, i, 43) * Math.PI * 2;
        const size = 7 + dr(i, 5, 44) * 5;            // 字号 7~12px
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
      }
    }
    c.restore();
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
console.log('MATRIX OK (' + done.length + ')');
