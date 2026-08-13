const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// 1. BR 加 tickEavesCooldown（放在 scanBreach 后面）
const anchor = "  // 失信扫描（登录时）：持有他人信物超过 24 游戏小时未安置 → 信 -3，只记一次";
const anchorEnd = "    saveGameData();\n  }";
const newFn = "  // 冷却到期扫描（每 tick）：cooling 且 cooldownUntil 已过 → 空\n" +
  "  function tickEavesCooldown() {\n" +
  "    if (!playerData || !playerData.eaves) return false;\n" +
  "    const now = CL.getTick();\n" +
  "    let changed = false;\n" +
  "    for (const k in playerData.eaves) {\n" +
  "      const e = playerData.eaves[k];\n" +
  "      if (e.state === 'cooling' && e.cooldownUntil && now >= e.cooldownUntil) {\n" +
  "        playerData.eaves[k] = { state: 'empty', relic: null, cooldownUntil: null };\n" +
  "        changed = true;\n" +
  "      }\n" +
  "    }\n" +
  "    if (changed) saveGameData();\n" +
  "    return changed;\n" +
  "  }\n";

if (!s.includes('function tickEavesCooldown')) {
  const i = s.indexOf(anchor);
  if (i >= 0) {
    const j = s.indexOf(anchorEnd, i);
    if (j >= 0) {
      s = s.slice(0, j + anchorEnd.length) + '\n' + newFn + s.slice(j + anchorEnd.length);
      console.log('tickEavesCooldown added');
    } else { console.log('anchorEnd NOT FOUND'); process.exit(1); }
  } else { console.log('anchor NOT FOUND'); process.exit(1); }
} else {
  console.log('tickEavesCooldown already exists');
}

// 2. BR 导出加 tickEavesCooldown
const expOld = "getPlayerName, getHeldRelics, placeRelic, markViewed, takeRelic, scanBreach };";
const expNew = "getPlayerName, getHeldRelics, placeRelic, markViewed, takeRelic, scanBreach, tickEavesCooldown };";
if (s.includes(expOld)) {
  s = s.replace(expOld, expNew);
  console.log('export updated');
} else {
  console.log('export pattern NOT FOUND');
}

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('DONE');
