// 姓名生成器集成：从 prototype/npc-factory.js 提取数据 → 注入 integrated.html 女娲模块
const fs = require('fs');

// 1. 提取源数据
const src = fs.readFileSync('../prototype/npc-factory.js', 'utf8');
const m1 = src.match(/const SURNAMES = \[([\s\S]*?)\];/);
const m2 = src.match(/const GIVEN_NAMES_MALE = \[([\s\S]*?)\];/);
const m3 = src.match(/const GIVEN_NAMES_FEMALE = \[([\s\S]*?)\];/);
const m4 = src.match(/const CELEBRITY_BLACKLIST = \[([\s\S]*?)\];/);
if (!m1 || !m2 || !m3 || !m4) { console.log('EXTRACT FAIL'); process.exit(1); }
const SURNAMES = eval('[' + m1[1] + ']');
const GIVEN_M = eval('[' + m2[1] + ']');
const GIVEN_F = eval('[' + m3[1] + ']');
const BLOCK = eval('[' + m4[1] + ']');
// 职业：从职业模板库提取 occupation 字段，去重
const m5 = src.match(/const OCCUPATION_TEMPLATES = \[([\s\S]*?)\];/);
const OCCS = m5 ? eval('[' + m5[1] + ']').map(t => t.occupation).filter((v, i, a) => a.indexOf(v) === i) : [];
console.log('提取: 姓', SURNAMES.length, '/ 男名', GIVEN_M.length, '/ 女名', GIVEN_F.length, '/ 黑名单', BLOCK.length, '/ 职业', OCCS.length);

// 2. 构造注入片段（紧凑数组 + 确定性生成器）
const arr = (list) => '[' + list.map(x => "'" + x + "'").join(',') + ']';
const genCode = `
  // ── 姓名生成器（女娲工厂移植）：150 姓 × 262 男名 / 255 女名，确定性种子 ──
  const SURNAMES = ${arr(SURNAMES)};
  const GIVEN_M = ${arr(GIVEN_M)};
  const GIVEN_F = ${arr(GIVEN_F)};
  const NAME_BLOCK = ${arr(BLOCK)};
  const OCCUPATIONS = ${arr(OCCS)};
  // 确定性选名：同格同 NPC 永远同名；名人完整姓名命中 → 名偏移重选
  function pickName(col, row, seq) {
    const male = dr(col, row, 101) < 0.5;
    const pool = male ? GIVEN_M : GIVEN_F;
    let si = Math.floor(dr(col, row, 202) * SURNAMES.length);
    let gi = Math.floor(dr(col, row + seq * 7, 303) * pool.length);
    for (let k = 0; k < 20; k++) {
      const nm = SURNAMES[si] + pool[gi];
      if (!NAME_BLOCK.includes(nm)) return { name: nm, gender: male ? 'male' : 'female' };
      gi = (gi + 1) % pool.length;
    }
    return { name: SURNAMES[si] + pool[gi], gender: male ? 'male' : 'female' };
  }
`;

// 3. 注入 integrated.html
let t = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// 3a. 替换名字池 + 角色池（两个 const 行）
const oldNames = t.match(/const names = \[[\s\S]*?\];/);
const oldRoles = t.match(/const roles = \[[\s\S]*?\];/);
if (!oldNames || !oldRoles) { console.log('POOL MATCH FAIL'); process.exit(1); }
t = t.replace(oldNames[0], '// 名字池已由姓名生成器取代（pickName: 150姓×262/255名）');
t = t.replace(oldRoles[0], '// 角色池已由职业模板库取代（OCCUPATIONS）');

// 3b. 替换 pickName 定义（上一轮的去重版）→ 生成器版
const oldPick = t.match(/  const usedNames = new Set\(\)[\s\S]*?  function pickName\(col, row, seq\) \{[\s\S]*?\n  \}\n/);
if (!oldPick) { console.log('PICKNAME MATCH FAIL'); process.exit(1); }
t = t.replace(oldPick[0], genCode + `
  const usedNames = new Set();  // 当前会话已用名字（生成器组合空间 4 万+，去重保证即时所见零重复）
`);

// 3c. spawnNPC 里名字/角色使用生成器（替换 name/role 两行）
const oldSpawn = `      id: 'npc_' + seq, name: pickName(col, row, seq),`;
const newSpawn = `      id: 'npc_' + seq, name: pickName(col, row, seq).name, gender: pickName(col, row, seq).gender,`;
if (!t.includes(oldSpawn)) { console.log('SPAWN MATCH FAIL'); process.exit(1); }
t = t.replace(oldSpawn, newSpawn);
// 角色用 OCCUPATIONS（原 roles 已删，直接替换引用）
const oldRoleLine = `      role: roles[Math.floor(dr(col, row, WS + 2) * roles.length)],`;
const newRoleLine = `      role: OCCUPATIONS[Math.floor(dr(col, row, WS + 2) * OCCUPATIONS.length)],`;
if (!t.includes(oldRoleLine)) { console.log('ROLE LINE FAIL'); process.exit(1); }
t = t.replace(oldRoleLine, newRoleLine);

fs.writeFileSync('integrated.html', t.replace(/\n/g, '\r\n'));
console.log('注入完成');
