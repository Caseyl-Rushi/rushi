const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// 当前结构：
//   const usedNames = new Set();  // ...（单独一行）
//   function pickName(col, row, seq) { ... 黑名单偏移 ... }
// 修复：usedNames 声明并入生成器逻辑（去重与黑名单同循环），保持确定性优先 + 会话去重兜底

const oldPick = s.match(/  const usedNames = new Set\(\);  \/\/ 当前会话已用名字（生成器组合空间 4 万\+，去重保证即时所见零重复）\n  \/\/ 确定性选名：同格同 NPC 永远同名；名人完整姓名命中 → 名偏移重选\n  function pickName\(col, row, seq\) \{[\s\S]*?\n  \}\n/);
if (!oldPick) { console.log('PICKNAME MATCH FAIL'); process.exit(1); }

const newPick = `  // 确定性选名：同格同 NPC 永远同名；名人完整姓名命中 / 会话内已用 → 名偏移重选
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
  }
`;
s = s.replace(oldPick[0], newPick);
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('pickName 去重并入');
