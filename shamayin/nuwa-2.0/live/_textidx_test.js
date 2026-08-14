// 契约壁内容选择规则 自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. 结构
ok('第 1 通道固定最新（textIdx=0）', s.includes('textIdx: i === 0 ? 0 : picks[i - 1]'));
ok('第 2/3 随机选（其余池）', s.includes('for (let k = 1; k < contracts.length; k++) others.push(k)'));
ok('随机不重复（splice 取）', s.includes('others.splice(Math.floor(Math.random() * others.length), 1)[0]'));
ok('渲染按 textIdx 取', s.includes('const ct = z.textIdx !== undefined ? contracts[z.textIdx] : null;'));

// 2. 模拟：选择规则
function selectIdx(contractsLen) {
  const others = [];
  for (let k = 1; k < contractsLen; k++) others.push(k);
  const picks = [];
  while (picks.length < 2 && others.length) picks.push(others.splice(Math.floor(Math.random() * others.length), 1)[0]);
  return [0, picks[0], picks[1]];
}
// 3 条契约：第 1 = 0，其余从 [1,2] 选（可能 1 条 undefined 当只有 2 条时）
const r3 = selectIdx(3);
ok('3 条契约：第 1 通道 = 0', r3[0] === 0);
ok('3 条契约：2/3 通道 ∈ {1,2} 不重复', r3[1] !== r3[2] && r3[1] >= 1 && r3[2] >= 1);
const r2 = selectIdx(2);
ok('2 条契约：2/3 通道 = 1 和 undefined（只有 1 条可选）', r2[1] === 1 && r2[2] === undefined);
const r1 = selectIdx(1);
ok('1 条契约：只有第 1 通道有字', r1[1] === undefined && r1[2] === undefined);
// 多契约：不越界
let allOk = true;
for (let len = 1; len <= 20; len++) {
  for (let t = 0; t < 50; t++) {
    const idxs = selectIdx(len);
    for (const ix of idxs) if (ix !== undefined && (ix < 0 || ix >= len)) allOk = false;
  }
}
ok('1~20 条 × 50 次：索引全部不越界', allOk);
// 第 1 通道总是最新（索引 0）
ok('第 1 通道永远 0', selectIdx(5)[0] === 0);

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
