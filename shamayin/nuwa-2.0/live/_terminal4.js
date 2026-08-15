// 阳台·全息终端 ④：檐下 tab 完善（信物列表 + 详情 + 安置引导）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. FG：檐下 tab 状态 + 函数 ──
step('FG.exchangeState',
  `  function contractType(ch) { if (contractDraft.length < 60) { contractDraft += ch; render(); } }
  function contractBackspace() { contractDraft = contractDraft.slice(0, -1); render(); }
  function isContractWriting() { return contractMode === 'write'; }`,
  `  function contractType(ch) { if (contractDraft.length < 60) { contractDraft += ch; render(); } }
  function contractBackspace() { contractDraft = contractDraft.slice(0, -1); render(); }
  function isContractWriting() { return contractMode === 'write'; }
  // 檐下 tab：持有信物（列表 → 详情）——安置引导
  let exchangeMode = 'list', exchangeSel = -1;
  function exchangeOpen(i) { exchangeMode = 'detail'; exchangeSel = i; render(); }
  function exchangeBack() { exchangeMode = 'list'; exchangeSel = -1; render(); }
  function getExchangeSel() {
    const held = (BR.getHeldRelics ? BR.getHeldRelics() : []);
    return held[exchangeSel] || null;
  }`);

// ── 2. FG 导出 ──
step('FG.export6',
  `    contractStart, contractCancel, contractSave, contractType, contractBackspace, isContractWriting,`,
  `    contractStart, contractCancel, contractSave, contractType, contractBackspace, isContractWriting,
    exchangeOpen, exchangeBack, getExchangeSel,`);

// ── 3. 檐下 tab 渲染升级（替换现有 exchange 分支）──
step('FG.exchangeTab',
  `      } else if (terminalTab === 'exchange') {
        const held = (BR.getHeldRelics ? BR.getHeldRelics() : []);
        ctx.textAlign = 'center';
        if (!held.length) {
          ctx.fillStyle = '#8a8a6a'; ctx.font = '12px sans-serif';
          ctx.fillText('檐下没有你接住的东西。', R.px + R.pw / 2, contentY + 30);
        } else {
          held.slice(0, 8).forEach((h, i) => {
            ctx.textAlign = 'left';
            ctx.fillStyle = '#c4c0b2'; ctx.font = '12px sans-serif';
            ctx.fillText(h.name, R.px + 20, contentY + 10 + i * 30);
            ctx.fillStyle = '#8a8a6a'; ctx.font = '10px sans-serif';
            ctx.fillText('来自 ' + (h.from || '？') + ' · 待安置（可放回檐下或摆进房间）', R.px + 20, contentY + 24 + i * 30);
          });
        }
        ctx.textBaseline = 'top';
      }`,
  `      } else if (terminalTab === 'exchange') {
        const held = (BR.getHeldRelics ? BR.getHeldRelics() : []);
        if (exchangeMode === 'list') {
          if (!held.length) {
            ctx.textAlign = 'center';
            ctx.fillStyle = '#8a8a6a'; ctx.font = '12px sans-serif';
            ctx.fillText('檐下没有你接住的东西。', R.px + R.pw / 2, contentY + 30);
            ctx.fillStyle = '#5a5a4a'; ctx.font = '11px sans-serif';
            ctx.fillText('去街道找空着的檐下格，接住一件别人留下的信物。', R.px + R.pw / 2, contentY + 54);
          } else {
            held.slice(0, 10).forEach((h, i) => {
              const iy = contentY + 8 + i * 40;
              ctx.fillStyle = 'rgba(60,60,44,0.9)'; round(ctx, R.px + 12, iy, R.pw - 24, 36, 8); ctx.fill();
              ctx.strokeStyle = '#4a4a3a'; ctx.lineWidth = 1; ctx.stroke();
              ctx.textAlign = 'left';
              ctx.fillStyle = '#c4c0b2'; ctx.font = '12px sans-serif';
              ctx.fillText(h.name, R.px + 22, iy + 8);
              ctx.fillStyle = '#8a8a6a'; ctx.font = '10px sans-serif';
              const day = h.takenTime ? ('第' + (Math.floor(h.takenTime / 96) + 1) + '天接住') : '接住了';
              ctx.fillText('来自 ' + (h.from || '？') + ' · ' + day, R.px + 22, iy + 24);
            });
          }
          ctx.textAlign = 'left';
          ctx.fillStyle = '#5a5a4a'; ctx.font = '10px sans-serif';
          ctx.fillText('安置：放回街道空檐下 · 或摆进房间展示位（下一步）', R.px + 16, R.py + R.ph - 22);
        } else {
          // 详情
          const h = FG.getExchangeSel();
          if (!h) { exchangeMode = 'list'; exchangeSel = -1; }
          else {
            ctx.textAlign = 'left';
            ctx.fillStyle = '#8a8a6a'; ctx.font = '11px sans-serif';
            ctx.fillText('← 返回', R.px + 16, contentY + 14);
            ctx.fillStyle = '#d4c8a8'; ctx.font = '14px sans-serif';
            ctx.fillText(h.name, R.px + 16, contentY + 40);
            ctx.fillStyle = '#8a8a6a'; ctx.font = '11px sans-serif';
            ctx.fillText('来自 ' + (h.from || '？'), R.px + 16, contentY + 62);
            if (h.placedAt) { ctx.fillText('原在 ' + h.placedAt, R.px + 16, contentY + 80); }
            if (h.note) {
              ctx.fillStyle = '#a0a080'; ctx.font = '12px sans-serif';
              ctx.fillText('「' + h.note + '」', R.px + 16, contentY + 104, R.pw - 32);
            }
            ctx.fillStyle = '#5a5a4a'; ctx.font = '11px sans-serif';
            ctx.fillText('安置它：放回街道空着的檐下格（选"安置·"），它会继续等下一个路过的人。', R.px + 16, R.py + R.ph - 60, R.pw - 32);
          }
        }
        ctx.textBaseline = 'top';
      }`);

// ── 4. terminalClick：exchange 命中 ──
step('FG.exchangeHit',
  `    if (terminalTab === 'contract') {
      if (contractMode === 'list' && hit(R.px + 16, R.py + R.ph - 52, 100, 36)) return 'contract:new';
      if (contractMode === 'write') {
        if (hit(R.px + 16, R.py + R.ph - 52, 80, 36)) return 'contract:cancel';
        if (hit(R.px + R.pw - 96, R.py + R.ph - 52, 80, 36)) return 'contract:save';
      }
    }
    return null;`,
  `    if (terminalTab === 'contract') {
      if (contractMode === 'list' && hit(R.px + 16, R.py + R.ph - 52, 100, 36)) return 'contract:new';
      if (contractMode === 'write') {
        if (hit(R.px + 16, R.py + R.ph - 52, 80, 36)) return 'contract:cancel';
        if (hit(R.px + R.pw - 96, R.py + R.ph - 52, 80, 36)) return 'contract:save';
      }
    }
    if (terminalTab === 'exchange') {
      if (exchangeMode === 'list') {
        const held = (BR.getHeldRelics ? BR.getHeldRelics() : []);
        for (let i = 0; i < Math.min(10, held.length); i++) {
          if (hit(R.px + 12, contentY + 8 + i * 40, R.pw - 24, 36)) return 'exchange:open:' + i;
        }
      } else if (hit(R.px + 16, contentY + 14, 70, 24)) {
        return 'exchange:back';
      }
    }
    return null;`);

// ── 5. 皮肤 click：exchange 动作分派 ──
step('P.exchangeAction',
  `        if (act && act.startsWith('contract:')) {
          const sub = act.substring(9);
          if (sub === 'new') FG.contractStart();
          else if (sub === 'cancel') FG.contractCancel();
          else if (sub === 'save') FG.contractSave();
          return;
        }
        if (act === 'outside') { FG.closeTerminal(); return; }`,
  `        if (act && act.startsWith('contract:')) {
          const sub = act.substring(9);
          if (sub === 'new') FG.contractStart();
          else if (sub === 'cancel') FG.contractCancel();
          else if (sub === 'save') FG.contractSave();
          return;
        }
        if (act && act.startsWith('exchange:')) {
          const sub = act.substring(9);
          if (sub === 'back') FG.exchangeBack();
          else if (sub.startsWith('open:')) FG.exchangeOpen(parseInt(sub.substring(5), 10));
          return;
        }
        if (act === 'outside') { FG.closeTerminal(); return; }`);

for (const st of steps) {
  if (s.includes(st.oldText)) {
    s = s.replace(st.oldText, st.newText);
    done.push('✅ ' + st.name);
  } else {
    console.log('❌ FAIL: ' + st.name);
    const idx = s.indexOf(st.oldText.substring(0, 60));
    console.log('   prefix at:', idx);
    process.exit(1);
  }
}
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
done.forEach(d => console.log(d));
console.log('EXCHANGE TAB OK (' + done.length + ')');
