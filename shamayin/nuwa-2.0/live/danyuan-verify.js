/**
 * 丹元 · 大脑 — 验收脚本
 */

const { danyuan: D } = require('./danyuan-core.js');

let p = 0, f = 0;
function assert(cond, label) { if (cond) { p++; console.log(`  ✅ ${label}`); } else { f++; console.log(`  ❌ ${label}`); } }
function section(label) { console.log(`\n${label}`); }

console.log('═══════════════════════════════════════');
console.log('  丹元 · 大脑 — 验证');
console.log('═══════════════════════════════════════');

// ── 1. 确定性地形 ──
section('1. 确定性地形');
const t1 = D.terrainFor(3, 7, 'street');
const t2 = D.terrainFor(3, 7, 'street');
assert(t1 === t2, `同一坐标+layerType 返回相同地形: "${t1}"`);
assert(typeof t1 === 'string', '返回字符串');
assert(['road', 'building', 'shop', 'empty', 'crossroad', 'park', 'teahouse', 'library'].includes(t1), `合法地形类型: ${t1}`);

// ── 2. 不同 layerType ──
section('2. LayerType 影响');
const tHolo = D.terrainFor(3, 7, 'holo');
const tContract = D.terrainFor(3, 7, 'contract');
assert(tHolo === 'holo', `holo 层返回 holo (实际: ${tHolo})`);
assert(tContract === 'empty', `contract 层返回 empty (实际: ${tContract})`);

// ── 3. 不同坐标 → 可能不同 ──
section('3. 不同坐标');
const t3 = D.terrainFor(0, 0, 'street');
const t4 = D.terrainFor(100, 200, 'street');
// 不要求一定不同（概率碰撞），只验证合法性
assert(['road', 'building', 'shop', 'empty', 'crossroad', 'park', 'teahouse', 'library'].includes(t4), `远程坐标合法: ${t4}`);

// ── 4. 地形颜色 ──
section('4. 地形颜色');
const c1 = D.terrainColor('building');
assert(c1.startsWith('#'), `building 颜色: ${c1}`);
const c2 = D.terrainColor('nonexistent');
assert(c2 === '#1A1812', `未知地形返回 empty 颜色: ${c2}`);

// ── 5. 地形描述 ──
section('5. 地形描述');
const d1 = D.terrainDescription('teahouse');
assert(d1.length > 0, `teahouse 描述: "${d1}"`);
const d2 = D.terrainDescription('nonexistent');
assert(d2 === '一片空白的空间。', `未知地形默认描述: "${d2}"`);

// ── 6. 无状态 ──
section('6. 纯函数检查');
// terrainFor 是纯函数——不依赖外部状态
assert(typeof D.terrainFor === 'function', 'terrainFor 是函数');
assert(typeof D.terrainColor === 'function', 'terrainColor 是函数');
assert(typeof D.terrainDescription === 'function', 'terrainDescription 是函数');

// ── 总结 ──
console.log(`\n═══════════════════════════════════════`);
console.log(`  丹元验证完成: ${p + f} 项`);
console.log(`  通过 ${p} / 失败 ${f}`);
console.log(`═══════════════════════════════════════\n`);
if (f > 0) process.exit(1);
