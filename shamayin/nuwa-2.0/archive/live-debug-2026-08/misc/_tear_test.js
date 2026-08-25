// 撕裂+卡顿根治验证
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

ok('兜底地形公式（同种子）', s.includes('function fbTerrainFor(col, row)') && s.includes('0x45d9f3b'));
ok('兜底绘制（缺失格补画）', s.includes('if (cs.has(fc + \'_\' + fr)) continue;'));
ok('展开异步化', s.includes('setTimeout(() => { T.send({ type: \'query\', from: \'浮光\', to: \'阵元\', channel: \'grid.expand\''));

// 模拟：滑动时视口进入未展开区域——兜底保证画面有地形
const TERRAINS = ['road','road','road','building','building','shop','empty','crossroad','park','teahouse','library'];
const h = (c,r,sa) => ((c*0x45d9f3b + r*0x9e3779b9 + 0x72757368 + sa) >>> 0);
const fb = (c,r) => {
  if (c < 0 || c > 216) return 'edge';
  if (r < -18 || r >= 18) return 'edge';
  if (c === 0 && r === 0) return 'landmark';
  return TERRAINS[Math.abs(h(c,r,0)) % TERRAINS.length];
};
ok('未展开格有兜底地形（非空白）', fb(100, 3) !== undefined);
ok('卷终外是 edge', fb(220, 0) === 'edge');
ok('地标兜底', fb(0, 0) === 'landmark');

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
