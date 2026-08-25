// 拾光板（陪审）· 提交2：议题池 + 丹元调度/结算 + 投票通道 + 面板 UI + env 暗示 + NPC 低声提醒
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. 丹元：议题池 + 调度函数（插在 pendingConnection 声明前）──
step('D.pool',
  `  let pendingConnection = null;  // 模块级：等待连接度响应`,
  `  // ── 拾光板（陪审）· 议题池：第一年 6 条，跑完一整年再扩充 ──
  const ISSUE_VOTE_TICKS = 672;  // 投票期：7 游戏天
  const ISSUE_POOL = [
    { id: 'sakura', season: '春', source: 'env', relatedNPCs: ['花匠'], prompt: '巷口那棵树，要投票了……你听说了吗？',
      hintAt: { col: 2, row: -1 }, hintText: '它停在这里三个月了',
      issueText: '巷口的樱花树该不该修剪？',
      options: { A: '修剪，让路更宽', B: '不修剪，让花继续长' },
      respond: { A: null, B: null },
      filterColor: { A: null, B: 'rgba(210,150,160,0.05)' },
      resultText: { A: '巷口的樱花树，今年修了。', B: '巷口的樱花树，今年不修了。' } },
    { id: 'teapot', season: '春', source: 'npc', relatedNPCs: ['茶馆老板'], prompt: '那把茶壶……你说，要不要换？',
      issueText: '茶馆那把缺口的旧茶壶，该不该换新的？',
      options: { A: '换新的', B: '留着，补一补继续用' },
      respond: { A: { action: '春·茶馆换了新茶壶', delta: -1 }, B: { action: '春·旧茶壶补了继续用', delta: 1 } },
      filterColor: { A: 'rgba(130,150,170,0.04)', B: 'rgba(200,170,110,0.04)' },
      resultText: { A: '茶馆换了一把新茶壶。', B: '那把旧茶壶，补了补，还在用。' } },
    { id: 'bench', season: '夏', source: 'env', relatedNPCs: ['麻将馆老板'], prompt: '门口那几把竹椅……有人说起呢。',
      hintAt: { col: 4, row: 1 }, hintText: '傍晚总有人坐在这里',
      issueText: '茶馆门口的竹椅，该不该撤掉？',
      options: { A: '撤掉，行人方便', B: '留下，有人爱坐' },
      respond: { A: null, B: null },
      filterColor: { A: null, B: 'rgba(200,180,120,0.04)' },
      resultText: { A: '茶馆门口的竹椅，撤了。', B: '茶馆门口的竹椅，还在。' } },
    { id: 'well', season: '夏', source: 'season', relatedNPCs: ['修理工'], prompt: '井边的事，听说了吗？',
      issueText: '井边要不要立一块"节约用水"的木牌？',
      options: { A: '立一块', B: '不立，大家心里有数' },
      respond: { A: { action: '夏·井边立了木牌', delta: 1 }, B: { action: '夏·井边没有木牌', delta: 1 } },
      filterColor: { A: null, B: null },
      resultText: { A: '井边立了一块小木牌。', B: '井边空着，没有人提醒。' } },
    { id: 'coat', season: '秋', source: 'npc', relatedNPCs: ['杂货铺老板娘'], prompt: '那件外套……挂出去，还是留着？',
      issueText: '店里那件无人认领的旧外套，该怎么办？',
      options: { A: '挂出去，等人来拿', B: '留在店里，等主人回来' },
      respond: { A: { action: '秋·旧外套挂了出去', delta: 1 }, B: { action: '秋·旧外套还在店里', delta: 1 } },
      filterColor: { A: null, B: null },
      resultText: { A: '那件旧外套，挂在了门口。', B: '那件旧外套，还在店里。' } },
    { id: 'lantern', season: '冬', source: 'season', relatedNPCs: ['退休老人'], prompt: '街角的灯……今年，点不点？',
      issueText: '街角的灯笼，该不该点亮？',
      options: { A: '点亮，照亮冬夜', B: '留着，让夜更静' },
      respond: { A: { action: '冬·街角的灯亮了', delta: 1 }, B: { action: '冬·街角的灯没有亮', delta: -1 } },
      filterColor: { A: 'rgba(255,180,90,0.07)', B: 'rgba(140,160,210,0.05)' },
      resultText: { A: '街角的灯笼，亮了。', B: '街角的灯笼，没有亮。' } }
  ];
  // 季初（或首次运行）激活当季议题
  function activateSeasonIssues() {
    const iss = BR.getIssues() || {};
    const now = CL.getTick();
    let changed = false;
    for (const p of ISSUE_POOL) {
      if (p.season === CL.now().season && !iss[p.id]) {
        iss[p.id] = { ...p, state: 'voting', result: null, closeAt: now + ISSUE_VOTE_TICKS };
        changed = true;
      }
    }
    if (changed) BR.save();
  }
  // 闭卷结算：玩家票优先；没投 → 世界模拟巷子其他人的选择（确定性，无数字公布）
  function settleIssues() {
    const iss = BR.getIssues() || {};
    const now = CL.getTick();
    let changed = false;
    for (const id in iss) {
      const it = iss[id];
      if (it.state === 'voting' && it.closeAt && now >= it.closeAt) {
        const v = BR.getVotes()[id];
        const result = v ? v.selected : (((it.closeAt * 0x45d9f3b) >>> 0) % 2 === 0 ? 'A' : 'B');
        it.state = 'closed'; it.result = result;
        const fc = it.filterColor ? it.filterColor[result] : null;
        if (fc) T.send({ type: 'event', from: '丹元', to: '浮光', channel: 'filter.add', payload: { id: 'issue_' + id, color: fc, scene: 'street' } });
        changed = true;
      }
    }
    if (changed) BR.save();
    return changed;
  }
  // NPC 低声提醒：相关 NPC 在视口内 + 后 1/3 期 + 未提醒过 + 概率 30%
  function tryIssueHints(cells) {
    const iss = BR.getIssues() || {};
    const acts = Object.values(iss).filter(i => i.state === 'voting');
    if (!acts.length) return;
    const now = CL.getTick();
    for (const it of acts) {
      if (!it.relatedNPCs || !it.relatedNPCs.length) continue;
      if (now < it.closeAt - ISSUE_VOTE_TICKS / 3) continue;
      if (BR.issueHinted(it.id)) continue;
      if (Math.random() > 0.3) continue;
      const npc = (cells || []).map(c => c.attached && c.attached.npc).find(n => n && it.relatedNPCs.includes(n.role));
      if (!npc) continue;
      BR.markIssueHinted(it.id);
      T.send({ type: 'event', from: '丹元', to: '浮光', channel: 'render.bubble', payload: { text: it.prompt, isRumor: true } });
    }
  }
  // 议题列表（给面板）
  function issueList() {
    const iss = BR.getIssues() || {};
    return Object.values(iss).map(it => ({
      id: it.id, season: it.season, state: it.state,
      issueText: it.issueText, options: it.options,
      result: it.result, resultText: it.resultText || null,
      voted: BR.hasVoted(it.id) ? BR.getVotes()[it.id].selected : null,
      closeIn: it.state === 'voting' ? Math.max(0, it.closeAt - CL.getTick()) : 0
    }));
  }
  let pendingConnection = null;  // 模块级：等待连接度响应`);

// ── 2. 丹元注册：issue.vote + issue.interact 通道（加在 eaves.take 分支后）──
step('D.channels',
  `      // 檐下格交互：查询状态（空/冷却/有信物）
      if (p.channel === 'eaves.interact') {`,
  `      // 拾光板（陪审）：投票（无记名，每议题一次）
      if (p.channel === 'issue.vote') {
        const id = p.payload?.id, opt = p.payload?.option;
        const iss = BR.getIssues() || {};
        const it = iss[id];
        if (!it || it.state !== 'voting' || (opt !== 'A' && opt !== 'B')) return;
        if (BR.hasVoted(id)) return;
        // 首投义+1（本季第一次参与公共事务，之后不加不减）
        const seasonVoted = Object.keys(BR.getVotes()).some(vid => iss[vid] && iss[vid].season === it.season);
        if (!seasonVoted) T.send({ type: 'event', from: '丹元', to: '呼吸', channel: 'echo.observe', payload: { action: '义·参与巷中议事', delta: +1 } });
        BR.recordVote(id, opt);
        // 选项回应：世界如何回应你的选择
        const rp = it.respond ? it.respond[opt] : null;
        if (rp && rp.delta) T.send({ type: 'event', from: '丹元', to: '呼吸', channel: 'echo.observe', payload: { action: rp.action || '议·' + it.issueText, delta: rp.delta } });
        T.send({ type: 'response', from: '丹元', to: p.from, channel: 'issue.interact', payload: { issues: issueList() } });
        return;
      }
      // 拾光板（陪审）：查询议题列表
      if (p.channel === 'issue.interact') {
        T.send({ type: 'response', from: '丹元', to: p.from, channel: 'issue.interact', payload: { issues: issueList() }, replyTo: p.id });
        return;
      }
      // 檐下格交互：查询状态（空/冷却/有信物）
      if (p.channel === 'eaves.interact') {`);

// ── 3. 丹元 time.tick：闭卷结算 ──
step('D.settle',
  `        // 檐下·物候：冷却到期 → 格子变空（12 游戏小时空窗期结束）
        try { if (BR.tickEavesCooldown()) T.send({ type: 'event', from: '丹元', to: '浮光', channel: 'render.refresh', payload: {} }); } catch(e) {}
        return;`,
  `        // 檐下·物候：冷却到期 → 格子变空（12 游戏小时空窗期结束）
        try { if (BR.tickEavesCooldown()) T.send({ type: 'event', from: '丹元', to: '浮光', channel: 'render.refresh', payload: {} }); } catch(e) {}
        // 拾光板：投票期到 → 闭卷结算（纸条换内容 + 滤镜微调）
        try { if (settleIssues()) T.send({ type: 'event', from: '丹元', to: '浮光', channel: 'render.refresh', payload: {} }); } catch(e) {}
        return;`);

// ── 4. 丹元 time.pulse：NPC 低声提醒 ──
step('D.hints',
  `          trySpawnKindness(tp.hh, currentCells);  // 偶发善意事件：世界的无心之举
          trySpreadRumor(tp.hh, currentCells);  // 传言系统：NPC 之间提到你`,
  `          trySpawnKindness(tp.hh, currentCells);  // 偶发善意事件：世界的无心之举
          trySpreadRumor(tp.hh, currentCells);  // 传言系统：NPC 之间提到你
          tryIssueHints(currentCells);  // 拾光板：相关 NPC 低声提醒（后 1/3 期·限 1 次）`);

// ── 5. 丹元 init：注册后激活当季议题 ──
step('D.activate',
  `    });
  }
  return { init };
})();`,
  `    });
    activateSeasonIssues();  // 拾光板：季初/首次运行激活当季议题
  }
  return { init };
})();`);

// ── 6. FG：拾光板面板状态 + 几何 + 交互 ──
step('FG.state2',
  `  // 檐下格面板：{ key, state, relic, mode } mode: 'view'|'place_select'|'place_note'
  let eavesPanel = null, eavesSelItem = null, eavesNote = '';`,
  `  // 檐下格面板：{ key, state, relic, mode } mode: 'view'|'place_select'|'place_note'
  let eavesPanel = null, eavesSelItem = null, eavesNote = '';
  // 拾光板面板：{ issues, mode:'list'|'detail', current }
  let issuePanel = null;
  function issueRect() {
    const dpr = window.devicePixelRatio || 1; const vw = cv.width / dpr, vh = cv.height / dpr;
    const pw = Math.min(vw * 0.72, 440);
    let ph = 90;
    if (issuePanel) ph = issuePanel.mode === 'list' ? 70 + issuePanel.issues.length * 38 : 196;
    return { pw, ph, px: vw / 2 - pw / 2, py: vh * 0.26 };
  }
  function issueOpen(id) {
    if (!issuePanel) return;
    const it = issuePanel.issues.find(i => i.id === id);
    if (!it) return;
    issuePanel.mode = 'detail'; issuePanel.current = it; render();
  }
  function issueSetMode(m) { if (!issuePanel) return; issuePanel.mode = m; if (m === 'list') issuePanel.current = null; render(); }
  function closeIssuePanel() { issuePanel = null; render(); }
  function getIssuePanel() { return issuePanel; }
  function issueClick(ex, ey) {
    if (!issuePanel) return null;
    const R = issueRect();
    if (ex < R.px || ex > R.px + R.pw || ey < R.py || ey > R.py + R.ph) return 'outside';
    const hit = (bx, by, bw, bh) => ex >= bx && ex <= bx + bw && ey >= by && ey <= by + bh;
    if (issuePanel.mode === 'list') {
      for (let i = 0; i < issuePanel.issues.length; i++) {
        if (hit(R.px + 12, R.py + 44 + i * 38, R.pw - 24, 34)) return 'open:' + issuePanel.issues[i].id;
      }
      return null;
    }
    const it = issuePanel.current;
    if (!it) return 'back';
    if (hit(R.px + 16, R.py + 96, R.pw - 32, 36)) return 'vote:' + it.id + ':A';
    if (hit(R.px + 16, R.py + 140, R.pw - 32, 36)) return 'vote:' + it.id + ':B';
    if (hit(R.px + 16, R.py + 46, 72, 26)) return 'back';
    return null;
  }`);

// ── 7. FG 响应：issue.interact ──
step('FG.response2',
  `      if (p.channel === 'eaves.interact' && p.type === 'response') {`,
  `      if (p.channel === 'issue.interact' && p.type === 'response') {
        const keepDetail = issuePanel && issuePanel.mode === 'detail' && issuePanel.current;
        issuePanel = { issues: p.payload.issues || [], mode: 'list', current: null };
        if (keepDetail) {
          const cur = issuePanel.issues.find(i => i.id === keepDetail.id);
          if (cur) { issuePanel.mode = 'detail'; issuePanel.current = cur; }
        }
        render();
        return;
      }
      if (p.channel === 'eaves.interact' && p.type === 'response') {`);

// ── 8. FG 导出 ──
step('FG.export2',
  `    eavesClick, eavesSetMode, eavesType, eavesBackspace, getEavesPanel, getEavesNote, getEavesSel,`,
  `    eavesClick, eavesSetMode, eavesType, eavesBackspace, getEavesPanel, getEavesNote, getEavesSel,
    issueOpen, issueSetMode, closeIssuePanel, getIssuePanel, issueClick,`);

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
console.log('PART2 OK (' + done.length + ')');
