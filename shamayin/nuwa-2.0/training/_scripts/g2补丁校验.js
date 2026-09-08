// 更新校验脚本: G2 单例四化(DayNight 加入)
const fs = require('fs');
const path = require('path');
const p = path.resolve(__dirname, 'godot正式项目校验.js');
let s = fs.readFileSync(p, 'utf8');

s = s.replace(
  /chk\('三个 Autoload\(Game\/EventBus\/WorldData\)'.*?\);/,
  "chk('四个 Autoload(Game/EventBus/WorldData/DayNight)', proj.includes('Game=') && proj.includes('EventBus=') && proj.includes('WorldData=') && proj.includes('DayNight='));"
);
s = s.replace(
  /for \(const f of \['Game\.gd', 'EventBus\.gd', 'WorldData\.gd', '阳台\.gd', '街道\.gd'\]\)/,
  "for (const f of ['Game.gd', 'EventBus.gd', 'WorldData.gd', 'DayNight.gd', '阳台.gd', '街道.gd'])"
);
s = s.replace(
  /chk\('WorldData: world\.json 从 data\/ 加载'/,
  "chk('DayNight: 九键曲线+真实时钟+四季+街灯', gdFiles['DayNight.gd'].includes('SKY_KEYS') && gdFiles['DayNight.gd'].includes('get_time_dict_from_system') && gdFiles['DayNight.gd'].includes('SEASON_TINT') && gdFiles['DayNight.gd'].includes('lamp_on'));\nchk('DayNight: 两场景接入', gdFiles['街道.gd'].includes('DayNight.create_rig') && gdFiles['阳台.gd'].includes('DayNight.create_rig'));\nchk('WorldData: world.json 从 data/ 加载'"
);
fs.writeFileSync(p, s);
console.log('[OK] 校验脚本已更新为 G2 契约');
