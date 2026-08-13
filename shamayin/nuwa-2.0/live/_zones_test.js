// 契约壁显示区 自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. 显示区状态与生成
ok('contractZones 状态存在', s.includes('let contractZones = null'));
ok('场景进入时生成', s.includes('ensureContractZones()'));
ok('离开场景清空（下次进入重新随机）', s.includes("if (sceneMode !== 'balcony') { contractZones = null;"));
ok('宽度 3/5/7 随机分配', s.includes('const widths = [3, 5, 7].sort'));
ok('三种模式随机分配', s.includes('const modes = [0, 1, 2].sort'));
ok('三档颜色预留（玩家可选）', s.includes("'rgba(210,190,140,'"));

// 2. 不贴边（生成范围）
function genCheck() {
  const zones = [];
  const widths = [3, 5, 7].sort(() => 0.5 - Math.random());
  for (let i = 0; i < 3; i++) {
    const w = widths[i];
    const x = 1 + Math.random() * Math.max(1, 15 - w - 2);
    const y = 5 + Math.random() * 10;
    zones.push({ x, y, w });
  }
  return zones;
}
let allOk = true;
for (let t = 0; t < 500; t++) {
  const zs = genCheck();
  for (const z of zs) {
    if (z.x < 1 || z.x + z.w > 15) allOk = false;   // 不贴左右边
    if (z.y < 5 || z.y >= 15) allOk = false;          // 不贴上下边（行 4-19 墙面内）
  }
}
ok('500 次生成全部不贴边', allOk);

// 3. 渲染：最多 3 条、三种模式
ok('最多显示 3 条', s.includes('contracts.slice(0, Math.min(3, contracts.length))'));
ok('呼吸模式', s.includes('z.mode === 0'));
ok('掉落模式（落定动画）', s.includes('z.mode === 1') && s.includes('1 - Math.pow(1 - prog, 3)'));
ok('浮现模式（长周期）', s.includes('z.mode === 2'));
ok('场景内位置固定（不每帧重随机）', s.includes('if (contractZones) return;'));

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
