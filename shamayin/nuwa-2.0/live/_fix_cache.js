const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

const oldPick = `  // 确定性选名：同格同 NPC 永远同名；名人完整姓名命中 / 会话内已用 → 名偏移重选
  const usedNames = new Set();  // 当前会话已用名字（所见零重复）
  function pickName(col, row, seq) {
    const male = dr(col, row, 101) < 0.5;
    const pool = male ? GIVEN_M : GIVEN_F;
    let si = Math.floor(dr(col, row, 202) * SURNAMES.length);
    let gi = Math.floor(dr(col, row + seq * 7, 303) * pool.length);
    for (let k = 0; k < 60; k++) {
      const nm = SURNAMES[si] + pool[gi];
      if (!NAME_BLOCK.includes(nm) && !usedNames.has(nm)) {
        usedNames.add(nm);
        return { name: nm, gender: male ? 'male' : 'female' };
      }
      gi = (gi + 1) % pool.length;
    }
    const nm = SURNAMES[si] + pool[gi];
    usedNames.add(nm);
    return { name: nm, gender: male ? 'male' : 'female' };
  }`;

const newPick = `  // 确定性选名：同格同 NPC 永远同名（缓存保证 re-spawn 不换名）；
  // 名人完整姓名命中 / 会话内已用 → 名偏移重选（首次分配时避开，所见零重复）
  const usedNames = new Set();  // 会话内已分配的名字
  const nameCache = new Map();  // 'col_row' → 已分配姓名（滚动回来保持原名）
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
    if (!chosen) chosen = SURNAMES[si] + pool[gi];  // 极端兜底（空间 7.7 万，几乎不会到这）
    usedNames.add(chosen);
    const out = { name: chosen, gender: male ? 'male' : 'female' };
    nameCache.set(key, out);
    return out;
  }`;

if (s.includes(oldPick)) {
  s = s.replace(oldPick, newPick);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('nameCache 版本 OK');
} else {
  console.log('NOT FOUND');
}
