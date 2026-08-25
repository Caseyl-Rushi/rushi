const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. ensureContractZones：通道绑定 textIdx（第1=最新0，第2/3=其余随机）──
step('textIdx生成',
  `    contractEnter = Date.now();
    // 持续渲染循环：停止交互后契约壁流动仍流畅（以及檐下亮点等呼吸动画）
    if (!contractAnimId) {
      const loop = () => { render(); contractAnimId = requestAnimationFrame(loop); };
      contractAnimId = requestAnimationFrame(loop);
    }
    const colors = ['rgba(210,190,140,', 'rgba(225,205,160,', 'rgba(200,178,128,'];
    contractZones = [];
    for (let i = 0; i < 3; i++) {
      contractZones.push({
        type: Math.random() < 0.5 ? 'h' : 'v',  // 横/竖随机
        pos: 0.12 + Math.random() * 0.76,       // 通道位置（不贴边 0.12~0.88）
        speed: 40 + Math.random() * 40,         // 流动速度（像素/秒，流畅可见）
        color: colors[i],
        offset: Math.random() * 100             // 初始相位（三通道不同步）
      });
    }
  }`,
  `    contractEnter = Date.now();
    // 持续渲染循环：停止交互后契约壁流动仍流畅（以及檐下亮点等呼吸动画）
    if (!contractAnimId) {
      const loop = () => { render(); contractAnimId = requestAnimationFrame(loop); };
      contractAnimId = requestAnimationFrame(loop);
    }
    const colors = ['rgba(210,190,140,', 'rgba(225,205,160,', 'rgba(200,178,128,'];
    // 内容选择：第 1 通道固定显示最新（索引 0）；第 2/3 通道从其余契约随机选（每次进入阳台重选）
    const contracts = (BR.getPlayerData && BR.getPlayerData().contracts) || [];
    const others = [];
    for (let k = 1; k < contracts.length; k++) others.push(k);
    const picks = [];
    while (picks.length < 2 && others.length) picks.push(others.splice(Math.floor(Math.random() * others.length), 1)[0]);
    contractZones = [];
    for (let i = 0; i < 3; i++) {
      contractZones.push({
        type: Math.random() < 0.5 ? 'h' : 'v',  // 横/竖随机
        pos: 0.12 + Math.random() * 0.76,       // 通道位置（不贴边 0.12~0.88）
        speed: 40 + Math.random() * 40,         // 流动速度（像素/秒，流畅可见）
        color: colors[i],
        offset: Math.random() * 100,            // 初始相位（三通道不同步）
        textIdx: i === 0 ? 0 : picks[i - 1]     // 通道绑定的契约索引（undefined = 空通道）
      });
    }
  }`);

// ── 2. 渲染：按 textIdx 取契约（不再 slice 前 3 条）──
step('textIdx渲染',
  `      const contracts = (BR.getPlayerData && BR.getPlayerData().contracts) || [];
      c.save();
      c.beginPath(); c.rect(wx0, wy0, wx1 - wx0, wy1 - wy0); c.clip();
      const wallW = wx1 - wx0, wallH = wy1 - wy0;
      const elapsed = (Date.now() - contractEnter) / 1000;
      const shown = contracts.slice(0, Math.min(3, contracts.length));
      if (!shown.length) {`,
  `      const contracts = (BR.getPlayerData && BR.getPlayerData().contracts) || [];
      c.save();
      c.beginPath(); c.rect(wx0, wy0, wx1 - wx0, wy1 - wy0); c.clip();
      const wallW = wx1 - wx0, wallH = wy1 - wy0;
      const elapsed = (Date.now() - contractEnter) / 1000;
      // 按通道绑定的 textIdx 取契约（第 1 通道=最新，其余=进入时随机选定）
      const shown = contractZones.map(z => contracts[z.textIdx]).filter(Boolean);
      if (!shown.length || !contracts.length) {`);

step('textIdx循环',
  `        shown.forEach((ct, i) => {
          const z = contractZones[i];
          if (!z || !ct) return;`,
  `        shown.forEach((ct, i) => {
          const z = contractZones[contractZones.findIndex(zz => zz.textIdx === (contracts.indexOf(ct)))];
          if (!z || !ct) return;`);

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
console.log('TEXTIDX OK (' + done.length + ')');
