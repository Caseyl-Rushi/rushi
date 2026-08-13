// 拾光板（陪审）· 提交1：格位 + 渲染 + 数据结构 + 调度 + 投票通道
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. terrainFor：拾光板格位（每段一个，段起点右边一格 = 地标 (0,0) 的正右方）──
step('terrain.notice',
  `    if (col === 0 && row === 0) return 'landmark';  // 萤火巷地标
    if (isEavesCell(col, row)) return 'eaves';  // 檐下格（交换·物候）`,
  `    if (col === 0 && row === 0) return 'landmark';  // 萤火巷地标
    if (row === 0 && col > 0 && (col - 1) % 108 === 0) return 'notice';  // 拾光板：每段一块，段起点右边一格
    if (isEavesCell(col, row)) return 'eaves';  // 檐下格（交换·物候）`);

// ── 2. 渲染：notice 木色板 + 纸条（活跃议题亮）──
step('render.notice',
  `      if (t === 'eaves') {`,
  `      if (t === 'notice') {
        // 拾光板：暖木色板 + 纸条。有活跃议题时纸条亮（世界在问问题），无议题时空板
        ctx.fillStyle = 'rgba(150,110,70,0.28)'; round(ctx, x - sCELL/2 + 3, y - sCELL/2 + 3, sCELL - 6, sCELL - 6, 6); ctx.fill();
        ctx.strokeStyle = 'rgba(190,150,95,0.85)'; ctx.lineWidth = 1.5; ctx.stroke();
        const activeCnt = (BR.getActiveIssues ? BR.getActiveIssues().length : 0);
        const paperOn = activeCnt > 0;
        ctx.fillStyle = paperOn ? 'rgba(240,230,200,0.92)' : 'rgba(120,110,90,0.35)';
        ctx.fillRect(x - sCELL*0.30, y - sCELL*0.30, sCELL*0.60, sCELL*0.15);
        ctx.fillStyle = paperOn ? 'rgba(235,220,190,0.85)' : 'rgba(110,100,80,0.3)';
        ctx.fillRect(x - sCELL*0.24, y - sCELL*0.13, sCELL*0.54, sCELL*0.15);
        ctx.fillStyle = '#c8a878'; ctx.font = '9px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('拾光板', x, y + sCELL*0.38);
      }
      if (t === 'eaves') {`);

// ── 3. BR initEmpty：议题状态 ──
step('BR.empty',
  `      heldRelics: [],       // 持有的信物（取走但未安置）：失信时钟在跑
      name: '旅人',          // 玩家名（原型占位）`,
  `      heldRelics: [],       // 持有的信物（取走但未安置）：失信时钟在跑
      name: '旅人',          // 玩家名（原型占位）
      issues: {},            // 拾光板·世界议题：{ id: { ...pool, state:'voting'|'closed', result, closeAt } }
      votes: {},             // 拾光板·玩家投票：{ id: { selected, votedAt } }
      issueHints: {},        // 拾光板·提醒记录：{ id: tick }（每玩家每议题限 1 次）`);

// ── 4. BR 方法：议题读写 + 投票 + 提醒记录 + 保存 ──
step('BR.methods',
  `  function getPlayerName() { return (playerData && playerData.name) || '旅人'; }
  function getHeldRelics() { return (playerData && playerData.heldRelics) || []; }`,
  `  function getPlayerName() { return (playerData && playerData.name) || '旅人'; }
  function getHeldRelics() { return (playerData && playerData.heldRelics) || []; }
  function save() { saveGameData(); }
  function getIssues() { return playerData ? (playerData.issues || {}) : {}; }
  function getVotes() { return playerData ? (playerData.votes || {}) : {}; }
  function hasVoted(issueId) { return !!(playerData && playerData.votes && playerData.votes[issueId]); }
  function recordVote(issueId, opt) {
    if (!playerData) return null;
    if (!playerData.votes) playerData.votes = {};
    playerData.votes[issueId] = { selected: opt, votedAt: CL.getTick() };
    saveGameData();
    return playerData.votes[issueId];
  }
  function issueHinted(issueId) { return !!(playerData && playerData.issueHints && playerData.issueHints[issueId]); }
  function markIssueHinted(issueId) {
    if (!playerData) return;
    if (!playerData.issueHints) playerData.issueHints = {};
    playerData.issueHints[issueId] = CL.getTick();
    saveGameData();
  }
  // 活跃议题（投票中）——浮光渲染纸条亮度用
  function getActiveIssues() {
    const iss = getIssues();
    return Object.values(iss).filter(i => i.state === 'voting');
  }`);

// ── 5. BR 导出 ──
step('BR.export',
  `getPlayerName, getHeldRelics, placeRelic, markViewed, takeRelic, scanBreach, tickEavesCooldown, seedRelics };`,
  `getPlayerName, getHeldRelics, placeRelic, markViewed, takeRelic, scanBreach, tickEavesCooldown, seedRelics,
  save, getIssues, getVotes, hasVoted, recordVote, issueHinted, markIssueHinted, getActiveIssues };`);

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
console.log('PART1 OK (' + done.length + ')');
