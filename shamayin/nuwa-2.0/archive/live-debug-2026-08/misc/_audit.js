const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const checks = [
  ['记忆系统 memory.query', 'memory.query'],
  ['连接度五级', 'connection.level'],
  ['记忆写入 addMemory', 'function addMemory'],
  ['偶发善意 trySpawnKindness', 'function trySpawnKindness'],
  ['传言系统 trySpreadRumor', 'function trySpreadRumor'],
  ['行为调度 scheduleNPCs', 'function scheduleNPCs'],
  ['日记 diary', 'diary'],
  ['契约壁 contracts', 'contracts'],
  ['全息终端 hologram', 'hologram'],
  ['时间海 planet 场景', "'planet'"],
  ['阳台场景 balcony', "'balcony'"],
  ['四季 terrain', 'SEASON_NAMES'],
  ['公共决策投票 vote', 'vote'],
  ['陪审 jury', 'jury'],
  ['操行分 conduct', 'conduct'],
  ['交换/檐下 eaves', 'eaves'],
  ['AI 对话接口', 'callAI'],
];
for (const [name, kw] of checks) {
  const c = (s.split(kw).length - 1);
  console.log((c > 0 ? '🟢' : '⚪') + ' ' + name + ': ' + c + ' 处');
}
// 文件里有没有 roster 居民数据
const roster = s.includes('roster') || s.includes('居民数据');
console.log((roster ? '🟢' : '⚪') + ' roster 真实居民数据: ' + roster);
