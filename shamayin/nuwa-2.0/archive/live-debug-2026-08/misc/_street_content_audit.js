// 街道内容层现状盘点：NPC/信物/拾光板/地标/段落生成 结构梳理
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

console.log('===== 街道内容生成入口 =====');
// 找段落/地标/拾光板/NPC 生成
const keys = ['landmark', '地标', '拾光板', 'segment', '段落', 'SPAWN', 'spawn', 'npcFactory', 'seedRelic', '信物', 'eaves', 'issue'];
for (const k of keys) {
  const cnt = (s.split(k).length - 1);
  console.log(k + ': ' + cnt + ' 处');
}

console.log('\n===== 地标相关 =====');
const lm = s.indexOf('landmark');
// 找地标定义
const lmA = s.match(/landmark[^\n]*/g);
if (lmA) lmA.slice(0, 8).forEach(x => console.log('  ' + x.trim().substring(0, 100)));

console.log('\n===== 拾光板 =====');
const pb = s.match(/拾光板[^\n]*/g);
if (pb) pb.slice(0, 6).forEach(x => console.log('  ' + x.trim().substring(0, 100)));

console.log('\n===== 段长 =====');
const seg = s.match(/STREET_SEGMENT[^\n]*/g);
if (seg) seg.forEach(x => console.log('  ' + x.trim().substring(0, 100)));

console.log('\n===== 段落格位规则（阵元侧）=====');
const dm = s.match(/丹元[\s\S]{0,200}/g);
if (dm) dm.slice(0, 3).forEach(x => console.log('  ' + x.replace(/\n/g, ' ').substring(0, 150)));
