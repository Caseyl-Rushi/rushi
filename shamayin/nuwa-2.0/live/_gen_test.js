// 姓名生成器 自检 v4（nameCache 版：确定性 + 去重 + re-spawn 稳定）
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };
const arr = (re) => eval('[' + s.match(re)[1] + ']');

const SURNAMES = arr(/const SURNAMES = \[([\s\S]*?)\];/);
const GIVEN_M = arr(/const GIVEN_M = \[([\s\S]*?)\];/);
const GIVEN_F = arr(/const GIVEN_F = \[([\s\S]*?)\];/);
const NAME_BLOCK = arr(/const NAME_BLOCK = \[([\s\S]*?)\];/);
const OCCUPATIONS = arr(/const OCCUPATIONS = \[([\s\S]*?)\];/);

ok('姓 150 个', SURNAMES.length === 150);
ok('男名 262 个', GIVEN_M.length === 262);
ok('女名 255 个', GIVEN_F.length === 255);
ok('黑名单 48 个', NAME_BLOCK.length === 48);
ok('组合空间 77550 种', SURNAMES.length * (GIVEN_M.length + GIVEN_F.length) === 77550);
ok('职业 28 种无重复', OCCUPATIONS.length === 28 && new Set(OCCUPATIONS).size === 28);

function dr(col, row, sd) { const h = ((col * 0x45d9f3b + row * 0x9e3779b9 + sd) >>> 0); return (h % 1000) / 1000; }
const usedNames = new Set();
const nameCache = new Map();
function pickName(col, row, seq) {
  const key = col + '_' + row;
  const cached = nameCache.get(key);
  if (cached) return cached;
  const male = dr(col, row, 101) < 0.5;
  const pool = male ? GIVEN_M : GIVEN_F;
  let si = Math.floor(dr(col, row, 202) * SURNAMES.length);
  let gi = Math.floor(dr(col, row + seq * 7, 303) * pool.length);
  let chosen = null;
  for (let k = 0; k < 60; k++) {
    const nm = SURNAMES[si] + pool[gi];
    if (!NAME_BLOCK.includes(nm) && !usedNames.has(nm)) { chosen = nm; break; }
    gi = (gi + 1) % pool.length;
  }
  if (!chosen) chosen = SURNAMES[si] + pool[gi];
  usedNames.add(chosen);
  const out = { name: chosen, gender: male ? 'male' : 'female' };
  nameCache.set(key, out);
  return out;
}

// 1. 确定性：同格（同 col/row）任何 seq 都同名——re-spawn 稳定
const a1 = pickName(5, 3, 1);
const a2 = pickName(5, 3, 999);  // 模拟 re-spawn（seq 变了）
ok('同格 re-spawn 不换名（缓存生效）', a1.name === a2.name && a1.gender === a2.gender);

// 2. 唯一性：500 个不同格全唯一
const all = new Set();
let blockHits = 0, male = 0, female = 0;
for (let i = 0; i < 500; i++) {
  const col = (i * 37) % 5000, row = (i * 13) % 36 - 18;
  const ng = pickName(col, row, i + 1);
  all.add(ng.name);
  if (ng.gender === 'male') male++; else female++;
  if (NAME_BLOCK.includes(ng.name)) blockHits++;
}
ok('500 个 NPC 黑名单 0 命中', blockHits === 0);
ok('500 个 NPC 唯一 500', all.size === 500);
ok('性别比例接近 1:1', Math.abs(male - female) < 100);

// 3. 压力 5000
const used2 = new Set();
const cache2 = new Map();
function pick2(col, row, seq) {
  const key = col + '_' + row;
  if (cache2.has(key)) return cache2.get(key);
  const male = dr(col, row, 101) < 0.5;
  const pool = male ? GIVEN_M : GIVEN_F;
  let si = Math.floor(dr(col, row, 202) * SURNAMES.length);
  let gi = Math.floor(dr(col, row + seq * 7, 303) * pool.length);
  let chosen = null;
  for (let k = 0; k < 60; k++) {
    const nm = SURNAMES[si] + pool[gi];
    if (!NAME_BLOCK.includes(nm) && !used2.has(nm)) { chosen = nm; break; }
    gi = (gi + 1) % pool.length;
  }
  if (!chosen) chosen = SURNAMES[si] + pool[gi];
  used2.add(chosen);
  const out = { name: chosen, gender: male ? 'male' : 'female' };
  cache2.set(key, out);
  return out;
}
let dup = 0;
for (let i = 0; i < 5000; i++) {
  const col = (i * 37) % 5000, row = (i * 13) % 36 - 18;
  pick2(col, row, i + 1);
}
ok('压力 5000 个：唯一 5000（去重生效）', used2.size === 5000);

// 4. 抽样
const sample = [];
for (let i = 0; i < 12; i++) sample.push(pickName(i * 13, (i * 5) % 36 - 18, i + 1).name);
console.log('  抽样:', sample.join('、'));
ok('抽样名字完整（2~4 字）', sample.every(n => n.length >= 2 && n.length <= 4));

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
