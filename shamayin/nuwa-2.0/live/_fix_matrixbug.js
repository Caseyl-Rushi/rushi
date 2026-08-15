// 修复：契约壁矩阵崩溃（count 超过 contracts.length）+ 渲染异常保护
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. count clamp 到实际条数（1 条契约不再越界）──
step('count.clamp',
  `      const count = 3 + Math.floor(dr(daySeed, 0, 33) * Math.min(8, contracts.length));`,
  `      const count = Math.min(contracts.length, 3 + Math.floor(dr(daySeed, 0, 33) * Math.min(8, contracts.length)));  // clamp：不超过实际条数`);

// ── 2. drawContractMatrix 整体 try/catch（渲染函数绝不抛异常——崩渲染=卡界面）──
step('渲染保护',
  `  function drawContractMatrix(c, vw, vh) {
    // 墙 0（契约壁）屏幕矩形：col 0-15, row 4-19
    const wx0 = (0 - viewX) * visualScale + vw / 2;
    const wx1 = (16 * STEP - viewX) * visualScale + vw / 2;
    const wy0 = (4 * STEP - viewY) * visualScale + vh / 2;
    const wy1 = (20 * STEP - viewY) * visualScale + vh / 2;
    if (wx1 < 0 || wx0 > vw || wy1 < 0 || wy0 > vh) return;  // 墙面不在屏幕内
    const contracts = (BR.getPlayerData && BR.getPlayerData().contracts) || [];
    c.save();
    c.beginPath(); c.rect(wx0, wy0, wx1 - wx0, wy1 - wy0); c.clip();`,
  `  function drawContractMatrix(c, vw, vh) {
    try {
    // 墙 0（契约壁）屏幕矩形：col 0-15, row 4-19
    const wx0 = (0 - viewX) * visualScale + vw / 2;
    const wx1 = (16 * STEP - viewX) * visualScale + vw / 2;
    const wy0 = (4 * STEP - viewY) * visualScale + vh / 2;
    const wy1 = (20 * STEP - viewY) * visualScale + vh / 2;
    if (wx1 < 0 || wx0 > vw || wy1 < 0 || wy0 > vh) return;  // 墙面不在屏幕内
    const contracts = (BR.getPlayerData && BR.getPlayerData().contracts) || [];
    c.save();
    c.beginPath(); c.rect(wx0, wy0, wx1 - wx0, wy1 - wy0); c.clip();`);

step('渲染保护2',
  `        c.fillText(ct.text, tx, ty);
      }
    }
    c.restore();
  }`,
  `        c.fillText(ct.text, tx, ty);
      }
    }
    c.restore();
    } catch(e) { try { c.restore(); } catch(e2) {} if (window.location.search.includes('debug=1')) console.error('[契约壁矩阵]', e && e.message ? e.message : e); }
  }`);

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
console.log('MATRIX FIX OK (' + done.length + ')');
