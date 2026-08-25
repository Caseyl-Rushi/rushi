const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

console.log('===== script 块结构 =====');
const scripts = s.match(/<script[\s\S]*?<\/script>/g);
console.log('script 块数量:', scripts ? scripts.length : 0);
scripts.forEach((x, i) => console.log('  [' + i + '] 长度 ' + x.length + ' 开头: ' + x.substring(0, 80).replace(/\n/g, ' ')));

console.log('\n===== terrainFor（带外返回什么）=====');
const tf = s.match(/function terrainFor[\s\S]*?\n  \}/);
console.log(tf ? tf[0].substring(0, 600) : 'NOT FOUND');

console.log('\n===== 街道渲染循环：画哪些行/列 =====');
// 找街道渲染的循环范围
const r = s.match(/for \(let r[^}]{0,200}/g);
if (r) r.slice(0, 5).forEach(x => console.log('  ' + x.replace(/\n/g, ' ').substring(0, 150)));
const c = s.match(/for \(let c[^}]{0,200}/g);
if (c) c.slice(0, 5).forEach(x => console.log('  ' + x.replace(/\n/g, ' ').substring(0, 150)));

console.log('\n===== 呼吸边定义 =====');
const edge = s.match(/EDGE_[A-Z]+[^\n]*/g);
if (edge) edge.slice(0, 6).forEach(x => console.log('  ' + x.trim().substring(0, 120)));
const edgeR = s.match(/呼吸边[^\n]*/g);
if (edgeR) edgeR.slice(0, 8).forEach(x => console.log('  ' + x.trim().substring(0, 120)));
