// 修复：「查看」按钮视觉反馈（viewed 态）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. 丹元：统一 eaves payload（带 viewed 标记）──
step('D.eavesPayload',
  `  let pendingConnection = null;  // 模块级：等待连接度响应`,
  `  // 檐下格面板数据：带 viewed 标记（当前玩家是否已看过——「查看」按钮据此变灰）
  function eavesPayload(key) {
    const e = BR.getEaves(key) || { state: 'empty', relic: null, cooldownUntil: null };
    return { key, state: e.state, relic: e.relic, viewed: !!(e.relic && e.relic.lastViewer === BR.getPlayerName()) };
  }
  let pendingConnection = null;  // 模块级：等待连接度响应`);

// ── 2. 丹元：4 处 response 改用 eavesPayload ──
step('D.interactPayload',
  `        const e = BR.getEaves(key) || { state: 'empty', relic: null, cooldownUntil: null };
        // 冷却检查：游戏 tick 数（CL 提供）
        if (e.state === 'cooling' && e.cooldownUntil && CL.now && CL.getTick) {
          // 占位：冷却状态简化处理，后续用游戏时间
        }
        T.send({ type: 'response', from: '丹元', to: '浮光', channel: 'eaves.interact', payload: { key, state: e.state, relic: e.relic }, replyTo: p.id });`,
  `        const e = BR.getEaves(key) || { state: 'empty', relic: null, cooldownUntil: null };
        // 冷却检查：游戏 tick 数（CL 提供）
        if (e.state === 'cooling' && e.cooldownUntil && CL.now && CL.getTick) {
          // 占位：冷却状态简化处理，后续用游戏时间
        }
        T.send({ type: 'response', from: '丹元', to: '浮光', channel: 'eaves.interact', payload: eavesPayload(key), replyTo: p.id });`);

// place/view/take 三处响应（同模式：payload: { key, state: e.state, relic: e.relic }）
step('D.placeViewTake',
  `          const e = BR.getEaves(key) || { state: 'empty', relic: null, cooldownUntil: null };
          T.send({ type: 'response', from: '丹元', to: '浮光', channel: 'eaves.interact', payload: { key, state: e.state, relic: e.relic } });`,
  `          const e = BR.getEaves(key) || { state: 'empty', relic: null, cooldownUntil: null };
          T.send({ type: 'response', from: '丹元', to: '浮光', channel: 'eaves.interact', payload: eavesPayload(key) });`);

// ── 3. FG：占用态按钮渲染（viewed → 灰色"已看过"）+ 提示行 ──
step('FG.viewedBtn',
  `        if (eavesPanel.mode === 'view') {
          btn(px+16, py+130, 92, 34, '查看', false);
          btn(px+122, py+130, 92, 34, '取走', true);
        } else if (eavesPanel.mode === 'place_note') {`,
  `        if (eavesPanel.mode === 'view') {
          if (eavesPanel.viewed) {
            // 已看过：灰色不可再点（只看一次，礼只在第一次）
            ctx.fillStyle = 'rgba(50,50,44,0.9)'; round(ctx, px+16, py+130, 92, 34, 8); ctx.fill();
            ctx.strokeStyle = '#4a4a3a'; ctx.lineWidth = 1; ctx.stroke();
            ctx.fillStyle = '#6a6a5a'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('已看过', px+62, py+147);
            ctx.textBaseline = 'top';
          } else {
            btn(px+16, py+130, 92, 34, '查看', false);
          }
          btn(px+122, py+130, 92, 34, '取走', true);
        } else if (eavesPanel.mode === 'place_note') {`);

step('FG.viewedNote',
  `        if (r.note) { ctx.fillStyle = '#a0a080'; ctx.font = '12px sans-serif'; ctx.fillText('「' + r.note + '」', px+16, py+86, pw-32); }
        if (eavesPanel.mode === 'view') {`,
  `        if (r.note) { ctx.fillStyle = '#a0a080'; ctx.font = '12px sans-serif'; ctx.fillText('「' + r.note + '」', px+16, py+86, pw-32); }
        if (eavesPanel.viewed && eavesPanel.mode === 'view') {
          ctx.fillStyle = '#8a8a6a'; ctx.font = '10px sans-serif';
          ctx.fillText('你驻足看了看。', px+16, py+108);
        }
        if (eavesPanel.mode === 'view') {`);

// ── 4. FG 点击命中：viewed 时不再返回 'view' ──
step('FG.viewedHit',
  `    if (eavesPanel.state === 'occupied') {
      if (eavesPanel.mode === 'view' && hit(px+16, py+130, 92, 34)) return 'view';
      if (eavesPanel.mode === 'view' && hit(px+122, py+130, 92, 34)) return 'take';
      return null;
    }`,
  `    if (eavesPanel.state === 'occupied') {
      if (eavesPanel.mode === 'view' && !eavesPanel.viewed && hit(px+16, py+130, 92, 34)) return 'view';
      if (eavesPanel.mode === 'view' && hit(px+122, py+130, 92, 34)) return 'take';
      return null;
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
console.log('VIEW FIX OK (' + done.length + ')');
