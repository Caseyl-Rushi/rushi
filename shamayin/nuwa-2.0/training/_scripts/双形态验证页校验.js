// 验证页静态校验
const s = require('fs').readFileSync('live/双形态地图-感觉验证页.html', 'utf8');
let fail = 0;
// 1) 主 script 语法
const m = s.match(/<script>([\s\S]*?)<\/script>/);
try { new Function(m[1]); console.log('OK 主脚本语法 (' + Math.round(m[1].length / 1024) + 'KB)'); }
catch (e) { console.error('FAIL script: ' + e.message); fail = 1; }
// 2) 内嵌 world
const jm = s.match(/<script type="application\/json" id="world-json">([\s\S]*?)<\/script>/);
if (!jm) { console.error('FAIL: world 标签缺失'); fail = 1; }
else try {
  const w = JSON.parse(jm[1]);
  console.log('OK world 内嵌: 河' + w.river.centerline.length + '点/区块' + w.zones.length + '/金点' + w.nodes.length + '/轮廓' + w.cityOutline.length + '点');
} catch (e) { console.error('FAIL world json: ' + e.message); fail = 1; }
// 3) 关键机制存在
for (const key of ['0.618', 'ROT_MS = 500', 'triggerRotation', 'renderScroll', 'renderMap', 'dyAt', 'geoToMapXY', 'touchmove']) {
  const ok = s.includes(key);
  console.log((ok ? 'OK' : 'FAIL') + ' 机制: ' + key);
  if (!ok) fail = 1;
}
// 4) 交叉溶解双渲染
if (!s.includes('renderScroll(rot)') || !s.includes('renderMap(1 - rot)')) { console.error('FAIL: 双渲染过渡缺失'); fail = 1; }
else console.log('OK 双渲染交叉溶解');
process.exit(fail);
