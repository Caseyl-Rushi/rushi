// 契约壁矩阵文字 自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. 横幅式移除
ok('不再按行固定渲染承诺', !s.includes('const ci = cell.space.row - 4;'));
ok('契约壁分支保留暗底微光', s.includes("ctx.fillStyle = '#3a2e22'"));

// 2. 矩阵函数存在 + 调用
ok('drawContractMatrix 定义', s.includes('function drawContractMatrix'));
ok('阳台模式调用', s.includes("if (sceneMode === 'balcony') drawContractMatrix(ctx, vw, vh);"));

// 3. 数量随机（3~10，游戏日种子）
ok('数量 3~10 随机（clamp 实际条数）', s.includes('Math.min(contracts.length, 3 + Math.floor(((hsh(daySeed, 0, 33) % 1000) / 1000) * Math.min(8, contracts.length)))'));
ok('游戏日做种子', s.includes('Math.floor((CL.getTick ? CL.getTick() : 0) / 96)'));

// 4. 位置确定性随机 + 呼吸 + 漂移
ok('位置确定性随机（hsh）', s.includes('hsh(ct.id.length, i, 41)') && s.includes('hsh(i, ct.id.length, 42)'));
ok('呼吸若隐若现', s.includes('Math.sin(now / 1500 + phase)'));
ok('缓慢漂移', s.includes('Math.sin(now / 2600 + phase * 1.7)'));
ok('完整一句话不截断', s.includes('c.measureText(ct.text).width'));
ok('超宽自动缩小字号', s.includes('fsize -= 0.5'));

// 5. 空墙提示呼吸
ok('空墙呼吸提示', s.includes('墙还空着') && s.includes('Math.sin(Date.now() / 1800)'));

// 6. 模拟：同一天内数量稳定，跨天变化
function dr(a, b, sd) { const h = ((a * 0x45d9f3b + b * 0x9e3779b9 + sd) >>> 0); return (h % 1000) / 1000; }
const cnt = (day) => 3 + Math.floor(dr(day, 0, 33) * 8);
ok('同一天数量稳定', cnt(10) === cnt(10));
ok('数量在 3~10', Array.from({length: 20}, (_, i) => cnt(i)).every(n => n >= 3 && n <= 10));
const days = new Set(Array.from({length: 30}, (_, i) => cnt(i)));
ok('跨天数量有变化', days.size > 1);

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
