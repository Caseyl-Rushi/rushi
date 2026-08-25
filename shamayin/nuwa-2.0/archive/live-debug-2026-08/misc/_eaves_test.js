// 檐下·物候 逻辑自检 v2（双人模拟：甲放，乙看/取）
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (name, cond) => { if (cond) { pass++; console.log('✅ ' + name); } else { fail++; console.log('❌ ' + name); } };

// 共享世界（eaves 是世界的，heldRelics 是每个玩家的）
function makeWorld() {
  const eaves = {};
  function makeBR(name) {
    const pd = { heat: 60, eaves, heldRelics: [], name, echoLog: [], bufferCount: 0, diary: [] };
    const CL = { tick: 100, getTick: () => CL.tick, now: () => ({ season: '春' }) };
    return {
      pd, CL,
      getEaves: k => eaves[k] || null,
      setEaves: (k, d) => { eaves[k] = d; },
      placeRelic(key, { name: n, note }) {
        const e = this.getEaves(key);
        if (!e || e.state !== 'empty') return null;
        const now = this.CL.getTick();
        const col = parseInt(key.split('_')[0], 10);
        const segIdx = Math.floor(col / 108);
        const relic = { id: 'relic_' + Date.now() + Math.random(), name: n, note, from: this.pd.name, placedAt: '萤火巷·第' + (segIdx + 1) + '段·檐下', placedTime: now, takenBy: null, takenTime: null, season: this.CL.now().season, heatAtPlace: this.pd.heat, lastViewer: null, viewedAt: null };
        const cleanName = String(n || '').replace(/^安置·/, '');
        const i = this.pd.heldRelics.findIndex(h => h.name === cleanName && h.takenTime);
        if (i >= 0) { const h = this.pd.heldRelics[i]; relic.id = h.id; relic.from = h.from; relic.placedAt = h.placedAt; this.pd.heldRelics.splice(i, 1); }
        this.setEaves(key, { state: 'occupied', relic, cooldownUntil: null });
        return relic;
      },
      markViewed(key) {
        const e = this.getEaves(key);
        if (!e || e.state !== 'occupied' || !e.relic) return null;
        const me = this.pd.name;
        if (e.relic.from === me) return 'own';
        if (e.relic.lastViewer !== me) { e.relic.lastViewer = me; e.relic.viewedAt = this.CL.getTick(); this.setEaves(key, e); return 'new'; }
        return 'seen';
      },
      takeRelic(key) {
        const e = this.getEaves(key);
        if (!e || e.state !== 'occupied' || !e.relic) return null;
        const relic = e.relic, me = this.pd.name, now = this.CL.getTick();
        if (relic.from === me) { this.setEaves(key, { state: 'cooling', relic: null, cooldownUntil: now + 48 }); return { self: true }; }
        relic.takenBy = me; relic.takenTime = now;
        this.setEaves(key, { state: 'cooling', relic: null, cooldownUntil: now + 48 });
        this.pd.heldRelics.push(relic);
        return { self: false };
      },
      tickCooldown() {
        const now = this.CL.getTick(); let changed = false;
        for (const k in eaves) { const e = eaves[k]; if (e.state === 'cooling' && e.cooldownUntil && now >= e.cooldownUntil) { eaves[k] = { state: 'empty', relic: null, cooldownUntil: null }; changed = true; } }
        return changed;
      },
      seedRelics() {
        const seasonNum = ['春', '夏', '秋', '冬'].indexOf(this.CL.now().season);
        const seeds = [
          { name: '一把旧钥匙', note: '等它自己找到锁', from: '一个过路人' },
          { name: '一张字条', note: '谢谢帮我扶梯子的人', from: '补伞的' }
        ];
        let changed = false;
        for (let seg = 0; seg < 2; seg++) {
          const seedBase = seg * 31 + seasonNum;
          const col = seg * 108 + ((seedBase * 7) % 108);
          const row = ((seedBase * 11) % 36) - 18;
          const key = col + '_' + row;
          if (!eaves[key]) {
            eaves[key] = { state: 'occupied', cooldownUntil: null, relic: { id: 'relic_seed_' + seg + '_' + seasonNum, name: seeds[seg].name, note: seeds[seg].note, from: seeds[seg].from, placedAt: '萤火巷·第' + (seg + 1) + '段·檐下', placedTime: this.CL.getTick() - 3000, takenBy: null, takenTime: null, season: this.CL.now().season, heatAtPlace: 60, lastViewer: null, viewedAt: null } };
            changed = true;
          }
        }
        return changed;
      }
    };
  }
  return { makeBR };
}

const world = makeWorld();
const jia = world.makeBR('旅人甲');
const yi = world.makeBR('旅人乙');

// ── 种子信物 ──
ok('种子信物生成', jia.seedRelics() === true);
const seedKeys = Object.keys(jia.pd.eaves);
ok('种子 2 条', seedKeys.length === 2);
const sk = seedKeys[0];
ok('种子占用格', jia.getEaves(sk).state === 'occupied');
ok('种子来自过路人', jia.getEaves(sk).relic.from === '一个过路人');
ok('种子不再重复生成', jia.seedRelics() === false);

// ── 乙查看种子（礼）──
ok('乙首次查看 = new', yi.markViewed(sk) === 'new');
ok('乙重复查看 = seen', yi.markViewed(sk) === 'seen');
ok('种子 lastViewer = 旅人乙', jia.getEaves(sk).relic.lastViewer === '旅人乙');

// ── 乙取走种子（义）──
const t = yi.takeRelic(sk);
ok('乙取走 = 非自取', t && !t.self);
ok('乙持有 1 件', yi.pd.heldRelics.length === 1);
ok('取走格 cooling', yi.getEaves(sk).state === 'cooling');

// ── 甲放置 → 乙取走 → 甲自取 ──
const k2 = '50_0';
jia.setEaves(k2, { state: 'empty', relic: null, cooldownUntil: null });
jia.placeRelic(k2, { name: '一只陶碗', note: '盛过热汤' });
ok('甲放置成功', jia.getEaves(k2).state === 'occupied');
ok('甲看自己的 = own（不算礼）', jia.markViewed(k2) === 'own');
yi.takeRelic(k2);
ok('乙取走甲的信物', yi.pd.heldRelics.length === 2);

// ── 乙安置：把甲的信物放回（销账 + 保留原 id/from）──
const k3 = '70_0';
yi.setEaves(k3, { state: 'empty', relic: null, cooldownUntil: null });
const holdId = yi.pd.heldRelics[1].id;
const r3 = yi.placeRelic(k3, { name: '安置·一只陶碗', note: '物归原处' });
ok('安置成功', r3 && r3.id === holdId);
ok('安置后持有减 1', yi.pd.heldRelics.length === 1);
ok('安置保留原 from（甲）', r3.from === '旅人甲');
ok('安置后格 occupied', yi.getEaves(k3).state === 'occupied');

// ── 冷却到期 ──
const coolKey = Object.keys(jia.pd.eaves).find(k => jia.getEaves(k).state === 'cooling');
jia.CL.tick = 100 + 48;
ok('冷却到期变空', jia.tickCooldown() === true && jia.getEaves(coolKey).state === 'empty');

// ── 失信扫描 ──
const k4 = '80_0';
yi.CL.tick = 100; // 重置时序，取走发生在 tick=100
jia.setEaves(k4, { state: 'empty', relic: null, cooldownUntil: null });
jia.placeRelic(k4, { name: '纸伞', note: '' });
yi.takeRelic(k4);
ok('乙持有 2 件（1 未安置）', yi.pd.heldRelics.length === 2);
const unplaced = yi.pd.heldRelics[1];
yi.CL.tick = 100 + 97; // 超过 24 游戏小时
ok('失信条件成立（>96 ticks 未安置）', (unplaced.takenTime && (yi.CL.tick - unplaced.takenTime) > 96 && !unplaced.breachNotified) === true);

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail > 0 ? 1 : 0);
