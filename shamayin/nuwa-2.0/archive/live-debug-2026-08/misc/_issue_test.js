// 拾光板（陪审）逻辑自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. 拾光板位置规则（与 terrainFor 同款）
function isNotice(col, row) { return row === 0 && col > 0 && (col - 1) % 108 === 0; }
ok('段0 拾光板在 (1,0)（地标右边）', isNotice(1, 0) === true);
ok('地标 (0,0) 本身不是拾光板', isNotice(0, 0) === false);
ok('段1 拾光板在 (109,0)', isNotice(109, 0) === true);
ok('段2 拾光板在 (217,0)', isNotice(217, 0) === true);
ok('非地标行不出现', isNotice(1, 1) === false);
ok('段内其他格不出现', isNotice(2, 0) === false);

// 2. 议题激活/投票/结算（模拟 BR + CL + 丹元逻辑）
function makeSim() {
  const pd = { issues: {}, votes: {}, issueHints: {}, heat: 60, echoLog: [], bufferCount: 0 };
  const CL = { tick: 100, season: '春', getTick: () => CL.tick, now: () => ({ season: CL.season }) };
  const echoEvents = [];
  const sends = [];
  const BR = {
    pd, CL,
    getIssues: () => pd.issues,
    getVotes: () => pd.votes,
    hasVoted: id => !!pd.votes[id],
    recordVote: (id, opt) => { pd.votes[id] = { selected: opt, votedAt: CL.tick }; },
    issueHinted: id => !!pd.issueHints[id],
    markIssueHinted: id => { pd.issueHints[id] = CL.tick; },
    save: () => {},
    getActiveIssues: () => Object.values(pd.issues).filter(i => i.state === 'voting')
  };
  const ISSUE_VOTE_TICKS = 672;
  const ISSUE_POOL = [
    { id: 'sakura', season: '春', source: 'env', relatedNPCs: ['花匠'], prompt: 'p', hintAt: { col: 2, row: -1 }, hintText: 'h', issueText: 't', options: { A: 'a', B: 'b' }, respond: { A: null, B: null }, filterColor: { A: null, B: 'rgba(1,2,3,0.05)' }, resultText: { A: 'ra', B: 'rb' } },
    { id: 'teapot', season: '春', source: 'npc', relatedNPCs: ['茶馆老板'], prompt: 'p2', issueText: 't2', options: { A: 'a', B: 'b' }, respond: { A: { action: '换新', delta: -1 }, B: { action: '补用', delta: 1 } }, filterColor: null, resultText: { A: 'ra', B: 'rb' } }
  ];
  function activate() {
    let changed = false;
    for (const p of ISSUE_POOL) {
      if (p.season === CL.season && !pd.issues[p.id]) {
        pd.issues[p.id] = { ...p, state: 'voting', result: null, closeAt: CL.tick + ISSUE_VOTE_TICKS };
        changed = true;
      }
    }
    return changed;
  }
  function vote(id, opt) {
    const it = pd.issues[id];
    if (!it || it.state !== 'voting' || (opt !== 'A' && opt !== 'B')) return false;
    if (pd.votes[id]) return false;
    const seasonVoted = Object.keys(pd.votes).some(vid => pd.issues[vid] && pd.issues[vid].season === it.season);
    if (!seasonVoted) echoEvents.push({ action: '义·参与巷中议事', delta: +1 });
    BR.recordVote(id, opt);
    const rp = it.respond ? it.respond[opt] : null;
    if (rp && rp.delta) echoEvents.push({ action: rp.action, delta: rp.delta });
    return true;
  }
  function settle() {
    let changed = false;
    for (const id in pd.issues) {
      const it = pd.issues[id];
      if (it.state === 'voting' && it.closeAt && CL.tick >= it.closeAt) {
        const v = pd.votes[id];
        it.result = v ? v.selected : (((it.closeAt * 0x45d9f3b) >>> 0) % 2 === 0 ? 'A' : 'B');
        it.state = 'closed';
        if (it.filterColor && it.filterColor[it.result]) sends.push('filter:issue_' + id);
        changed = true;
      }
    }
    return changed;
  }
  return { pd, CL, BR, echoEvents, sends, activate, vote, settle };
}

// 春：激活 2 条
const sim = makeSim();
ok('季初激活当季 2 议题', sim.activate() === true && Object.keys(sim.pd.issues).length === 2);
ok('议题初始 voting 态', Object.values(sim.pd.issues).every(i => i.state === 'voting'));
ok('closeAt = 开卷 + 672', Object.values(sim.pd.issues).every(i => i.closeAt === 100 + 672));

// 首投义+1 + 选项回应
ok('首次投票成功', sim.vote('sakura', 'A') === true);
ok('首投触发义+1', sim.echoEvents.some(e => e.action === '义·参与巷中议事' && e.delta === 1));
ok('同议题不可重复投', sim.vote('sakura', 'B') === false);
ok('第二议题投票不再义+1（本季已参与）', (() => { sim.vote('teapot', 'B'); return sim.echoEvents.filter(e => e.action === '义·参与巷中议事').length === 1; })());
ok('teapot B 触发补用+1', sim.echoEvents.some(e => e.action === '补用' && e.delta === 1));

// 结算：玩家投了 sakura A → result A
sim.CL.tick = 100 + 672;
ok('到期结算', sim.settle() === true);
ok('sakura 结果 = 玩家所选 A', sim.pd.issues.sakura.result === 'A');
ok('sakura A 无滤镜（filterColor.A null）', !sim.sends.includes('filter:issue_sakura'));

// 世界模拟：没投的议题由世界决定（确定性）
const sim2 = makeSim();
sim2.activate();
sim2.CL.tick = 100 + 672;
sim2.settle();
ok('未投议题闭卷（世界自己决定）', sim2.pd.issues.sakura.state === 'closed' && (sim2.pd.issues.sakura.result === 'A' || sim2.pd.issues.sakura.result === 'B'));
ok('确定性：同 closeAt 两次结算同结果', (() => {
  const a = sim2.pd.issues.sakura.result;
  const sim3 = makeSim(); sim3.activate(); sim3.CL.tick = 100 + 672; sim3.settle();
  return sim3.pd.issues.sakura.result === a;
})());
ok('世界决定后滤镜按 result 应用', (() => {
  const sim4 = makeSim(); sim4.activate(); sim4.CL.tick = 100 + 672; sim4.settle();
  return sim4.pd.issues.sakura.result === 'A' ? sim4.sends.length === 0 : sim4.sends.includes('filter:issue_sakura');
})());

// 换季不重复激活（已存在不重建）
const sim5 = makeSim();
sim5.activate();
ok('重复激活幂等', sim5.activate() === false);

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
