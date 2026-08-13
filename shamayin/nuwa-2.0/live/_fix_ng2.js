const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 当前错误形态：return 对象里插了 const ng
const bad = `      const ng = pickName(col, row, seq);
      id: 'npc_' + seq, name: ng.name, gender: ng.gender,`;
if (s.includes(bad)) {
  // 去掉对象内的 ng 行，改为 return 前的声明
  s = s.replace(bad, `      id: 'npc_' + seq, name: ng.name, gender: ng.gender,`);
  // 在 spawnNPC 的 return 前插入 ng 声明（找 quotes 后的行）
  const anchor = `  function spawnNPC(col, row, seq) {\n    const qi = Math.floor(dr(col, row, WS + 3) * quotes.length);\n    const qt = quotes[qi];\n    return {`;
  if (s.includes(anchor)) {
    s = s.replace(anchor, `  function spawnNPC(col, row, seq) {\n    const qi = Math.floor(dr(col, row, WS + 3) * quotes.length);\n    const qt = quotes[qi];\n    const ng = pickName(col, row, seq);\n    return {`);
    fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
    console.log('ng 声明移到 return 前');
  } else {
    console.log('ANCHOR NOT FOUND');
  }
} else {
  console.log('BAD PATTERN NOT FOUND - check current state');
}
