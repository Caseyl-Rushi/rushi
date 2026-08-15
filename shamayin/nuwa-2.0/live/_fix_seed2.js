// 修复：种子信物随季节生成 + 占用檐下格视觉暗示
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. time.pulse isDawn：每日检查补种子（幂等·跨季自动生成当季种子）──
step('D.seedSeason',
  `          // 新天/新季/新年 → 刷新一次地形注入（地貌外观随季节微变）
          if (tp.isDawn) {
            T.send({ type: 'event', from: '丹元', to: '浮光', channel: 'render.refresh', payload: {} });
          }`,
  `          // 新天/新季/新年 → 刷新一次地形注入（地貌外观随季节微变）
          if (tp.isDawn) {
            T.send({ type: 'event', from: '丹元', to: '浮光', channel: 'render.refresh', payload: {} });
            // 檐下·物候：每日补种子（幂等）——跨季后当季种子格自动出现新信物（物候：东西有自己的时令）
            try { if (BR.seedRelics) BR.seedRelics(); } catch(e) {}
          }`);

// ── 2. 占用檐下格视觉暗示：暖色小亮点（信物在檐下）──
step('FG.eavesOccupied',
  `        const ek = cell.space.col + '_' + cell.space.row;
        const ee = (BR.getEaves ? BR.getEaves(ek) : null);
        if (!ee || ee.state === 'empty') {
          const breath = (Math.sin(Date.now() / 500) + 1) / 2;  // 0~1 呼吸
          const bp = y - sCELL * 0.24, bs = sCELL * 0.09;
          ctx.strokeStyle = 'rgba(138,186,138,' + (0.3 + breath * 0.5).toFixed(2) + ')';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(x - bs, bp); ctx.lineTo(x + bs, bp);
          ctx.moveTo(x, bp - bs); ctx.lineTo(x, bp + bs);
          ctx.stroke();
        }`,
  `        const ek = cell.space.col + '_' + cell.space.row;
        const ee = (BR.getEaves ? BR.getEaves(ek) : null);
        if (!ee || ee.state === 'empty') {
          const breath = (Math.sin(Date.now() / 500) + 1) / 2;  // 0~1 呼吸
          const bp = y - sCELL * 0.24, bs = sCELL * 0.09;
          ctx.strokeStyle = 'rgba(138,186,138,' + (0.3 + breath * 0.5).toFixed(2) + ')';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(x - bs, bp); ctx.lineTo(x + bs, bp);
          ctx.moveTo(x, bp - bs); ctx.lineTo(x, bp + bs);
          ctx.stroke();
        } else if (ee.state === 'occupied') {
          // 占用：檐下有东西——暖色小亮点呼吸（信物的存在感）
          const ob = (Math.sin(Date.now() / 700) + 1) / 2;
          ctx.fillStyle = 'rgba(240,220,150,' + (0.55 + ob * 0.35).toFixed(2) + ')';
          ctx.beginPath(); ctx.arc(x, y - sCELL * 0.12, Math.max(2.5, sCELL * 0.08), 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(240,220,150,0.2)';
          ctx.beginPath(); ctx.arc(x, y - sCELL * 0.12, Math.max(5, sCELL * 0.17), 0, Math.PI * 2); ctx.fill();
        }`);

for (const st of steps) {
  if (s.includes(st.oldText)) {
    s = s.replace(st.oldText, st.newText);
    done.push('✅ ' + st.name);
  } else {
    console.log('❌ FAIL: ' + st.name);
    process.exit(1);
  }
}
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
done.forEach(d => console.log(d));
console.log('SEED FIX OK (' + done.length + ')');
