const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// 1. BR 加 seedRelics 函数（放在 tickEavesCooldown 后面）
const anchor = "  // 冷却到期扫描（每 tick）：cooling 且 cooldownUntil 已过 → 空";
const fn = "  // 种子信物（世界本来就有人住过）：段 0/1 的第一个檐下格放 NPC 痕迹，\n" +
  "  // 与丹元 isEavesCell 同一算法（seed = segIdx*31 + seasonNum），无记录才生成\n" +
  "  function seedRelics() {\n" +
  "    if (!playerData) return;\n" +
  "    const now = CL.getTick();\n" +
  "    const seasonNum = ['春', '夏', '秋', '冬'].indexOf(CL.now().season);\n" +
  "    const seeds = [\n" +
  "      { name: '一把旧钥匙', note: '不知道是哪扇门的。放在这里，等它自己找到锁。', from: '一个过路人' },\n" +
  "      { name: '一张字条', note: '谢谢那天帮我扶住梯子的人。', from: '补伞的' }\n" +
  "    ];\n" +
  "    let changed = false;\n" +
  "    for (let seg = 0; seg < 2; seg++) {\n" +
  "      const seedBase = seg * 31 + seasonNum;\n" +
  "      const col = seg * 108 + ((seedBase * 7) % 108);\n" +
  "      const row = ((seedBase * 11) % 36) - 18;\n" +
  "      const key = col + '_' + row;\n" +
  "      if (!playerData.eaves[key]) {\n" +
  "        playerData.eaves[key] = {\n" +
  "          state: 'occupied', cooldownUntil: null,\n" +
  "          relic: {\n" +
  "            id: 'relic_seed_' + seg + '_' + seasonNum,\n" +
  "            name: seeds[seg].name, note: seeds[seg].note,\n" +
  "            from: seeds[seg].from,\n" +
  "            placedAt: '萤火巷·第' + (seg + 1) + '段·檐下',\n" +
  "            placedTime: now - 3000, takenBy: null, takenTime: null,\n" +
  "            season: CL.now().season, heatAtPlace: 60,\n" +
  "            lastViewer: null, viewedAt: null\n" +
  "          }\n" +
  "        };\n" +
  "        changed = true;\n" +
  "      }\n" +
  "    }\n" +
  "    if (changed) saveGameData();\n" +
  "  }\n\n";
if (s.includes(anchor)) {
  s = s.replace(anchor, fn + anchor);
  console.log('seedRelics added');
} else { console.log('anchor NOT FOUND'); process.exit(1); }

// 2. init 里调用（scanBreach 后）
const old2 = "    // 信（失信扫描）：持有他人信物超过 24 游戏小时未安置\n    try { scanBreach(); } catch(e) {}\n";
const new2 = "    // 信（失信扫描）：持有他人信物超过 24 游戏小时未安置\n    try { scanBreach(); } catch(e) {}\n\n    // 檐下·物候：种子信物（NPC 痕迹，只有无记录的格才生成）\n    try { seedRelics(); } catch(e) {}\n";
if (s.includes(old2)) {
  s = s.replace(old2, new2);
  console.log('seedRelics called in init');
} else { console.log('init anchor NOT FOUND'); process.exit(1); }

// 3. 导出加 seedRelics
const old3 = "takeRelic, scanBreach, tickEavesCooldown };";
const new3 = "takeRelic, scanBreach, tickEavesCooldown, seedRelics };";
if (s.includes(old3)) {
  s = s.replace(old3, new3);
  console.log('export updated');
} else { console.log('export NOT FOUND'); process.exit(1); }

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('DONE');
