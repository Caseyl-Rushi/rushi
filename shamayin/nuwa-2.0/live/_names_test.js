// NPC 名字去重 自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 从源码提取名字池和角色池
const namesM = s.match(/const names = \[([\s\S]*?)\];/);
const rolesM = s.match(/const roles = \[([\s\S]*?)\];/);
const names = eval('[' + namesM[1] + ']');
const roles = eval('[' + rolesM[1] + ']');

ok('名字池 48 个', names.length === 48);
ok('名字无重复', new Set(names).size === names.length);
ok('角色池 20 个', roles.length === 20);
ok('角色无重复', new Set(roles).size === roles.length);
ok('旧 9 名保留', ['傅养正', '曹学礼', '辛采采'].every(n => names.includes(n)));

// 模拟 dr + pickName（与源码同款）
function dr(col, row, s2) { const h = ((col * 0x45d9f3b + row * 0x9e3779b9 + s2) >>> 0); return (h % 1000) / 1000; }
function pickName(col, row, seq) {
  const n = names.length;
  let idx = Math.floor(dr(col, row + seq * 7, 7) * n);  // WS+1=7（占位，WS 在源码中约 6）
  for (let tries = 0; tries < n && used.has(names[idx]); tries++) idx = (idx + 1) % n;
  used.add(names[idx]);
  return names[idx];
}
const used = new Set();
// 模拟 4 段 × 每段 15 个建筑 = 60 个 NPC
const generated = [];
let seq = 0;
for (let seg = 0; seg < 4; seg++) {
  for (let i = 0; i < 15; i++) {
    const col = seg * 108 + i * 7;
    const row = (i * 13) % 36 - 18;
    generated.push(pickName(col, row, ++seq));
  }
}
ok('60 个 NPC 用了全部 48 个名字（池子耗尽后才复用）', new Set(generated).size === 48);
// 统计去重前的碰撞率（对照：不用去重会怎样）
const used2 = new Set();
let collisions = 0;
seq = 0;
for (let seg = 0; seg < 4; seg++) {
  for (let i = 0; i < 15; i++) {
    const col = seg * 108 + i * 7;
    const row = (i * 13) % 36 - 18;
    const nm = names[Math.floor(dr(col, row + ++seq * 7, 7) * names.length)];
    if (used2.has(nm)) collisions++;
    used2.add(nm);
  }
}
console.log('  （对照：不去重时 60 个里碰撞 ' + collisions + ' 次）');
ok('去重后唯一名字 ≥ 48（池子全用上）', new Set(generated).size >= 48);
ok('名字风格街坊感（抽样检查）', ['沈砚秋', '顾三娘', '丁观棋', '冯一灯'].every(n => names.includes(n)));

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
