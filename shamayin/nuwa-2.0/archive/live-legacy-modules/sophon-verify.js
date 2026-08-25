/**
 * 阵元 · 智子 — 验收脚本
 * 
 * 独立验证 expand() 和 cellId() 的七个验收标准。
 * 不依赖通衢、不依赖任何其他模块。
 */

const { cellId, expand } = require('./sophon-core.js');

let passed = 0, failed = 0;

function assert(condition, label) {
  if (condition) { passed++; console.log(`  ✅ ${label}`); }
  else { failed++; console.log(`  ❌ ${label}`); }
}

console.log('═══════════════════════════════════════');
console.log('  阵元 · 智子 — 验证');
console.log('═══════════════════════════════════════\n');

// ── 1. cellId 确定性 ──
console.log('1. cellId 确定性');
const id1 = cellId(3, 7, 1);
const id2 = cellId(3, 7, 1);
const id3 = cellId(3, 7, 4);
assert(id1 === id2, `相同参数返回相同 id: ${id1}`);
assert(id1 === 's1_3_7', `格式正确: s1_3_7 (实际: ${id1})`);
assert(id3 === 's4_3_7', `不同 scale 产生不同 id: ${id3}`);

// ── 2. expand 基本功能 ──
console.log('\n2. expand 基本功能');
const cells1 = expand({ x: 0, y: 0, scale: 1 }, { width: 5, height: 4 });
assert(Array.isArray(cells1), '返回数组');
assert(cells1.length === 20, `5×4=20 格位 (实际: ${cells1.length})`);
assert(cells1[0].id !== undefined, `每个格位有 id: ${cells1[0].id}`);
assert(cells1[0].space !== undefined, `每个格位有 space`);
assert(cells1[0].space.col !== undefined, `每个格位有 col`);
assert(cells1[0].space.row !== undefined, `每个格位有 row`);
assert(cells1[0].attached !== undefined, `每个格位有 attached (空对象)`);
assert(Object.keys(cells1[0].attached).length === 0, `attached 初始为空`);

// ── 3. 两次相同调用返回逻辑等价的结果 ──
console.log('\n3. 两次展开确定性');
const cells2 = expand({ x: 0, y: 0, scale: 1 }, { width: 5, height: 4 });
assert(cells2.length === 20, '第二次展开也是20格');
assert(cells2[0].id === cells1[0].id, `两次相同展开返回相同 id: ${cells2[0].id}`);
assert(cells2[19].space.col === cells1[19].space.col, `相同坐标的 col 一致`);

// ── 4. 不同 scale 产生不同 grain ──
console.log('\n4. 不同 scale');
const cellsScale4 = expand({ x: 0, y: 0, scale: 4 }, { width: 3, height: 2 });
assert(cellsScale4.length === 6, '3×2=6 格位');
assert(cellsScale4[0].id.startsWith('s4_'), `scale=4 的格位以 s4_ 开头: ${cellsScale4[0].id}`);
assert(cellsScale4[0].space.grain === 4, `grain=4`);

const cellsScale8 = expand({ x: 0, y: 0, scale: 8 }, { width: 2, height: 2 });
assert(cellsScale8[0].id.startsWith('s8_'), `scale=8 的格位以 s8_ 开头: ${cellsScale8[0].id}`);

// ── 5. 偏移展开 ──
console.log('\n5. 偏移展开');
const cellsShifted = expand({ x: 10, y: 5, scale: 1 }, { width: 4, height: 3 });
assert(cellsShifted.length === 12, '4×3=12 格位');
// 偏移后第一格应该接近 (x-width/2, y-height/2)
const firstCol = cellsShifted[0].space.col;
const firstRow = cellsShifted[0].space.row;
assert(firstCol > 5 && firstCol < 15, `偏移后 col 在合理范围: ${firstCol}`);

// ── 6. 无状态检查 ──
console.log('\n6. 无状态');
// expand 不缓存——两次调用返回不同的对象引用
assert(cells1 !== cells2, '两次展开返回不同的数组引用 (无缓存)');
assert(cells1[0] !== cells2[0], '两次展开返回不同的格位对象引用 (无状态)');

// ── 7. 纯函数——不包含任何硬编码 ──
console.log('\n7. 代码清洁检查');
const src = require('fs').readFileSync('./sophon-core.js', 'utf-8');
assert(!src.includes('roads'), '不包含 roads 硬编码');
assert(!src.includes('ROLE_TO_SHOP'), '不包含 ROLE_TO_SHOP');
assert(!src.includes('FURNISH_TEMPLATES'), '不包含 FURNISH_TEMPLATES');
// 注释中有'不持有registry'的描述是预期的。排除注释再检查代码。
const codeWithoutComments = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, '');
assert(!codeWithoutComments.includes('new Map'), '不包含 Map 实例化');
assert(!codeWithoutComments.includes('registry'), '代码中不包含 registry 变量');
assert(!src.includes('Map('), '不包含 Map 缓存');

// ── 总结 ──
console.log(`\n═══════════════════════════════════════`);
console.log(`  阵元验证完成: ${passed + failed} 项`);
console.log(`  通过 ${passed} / 失败 ${failed}`);
console.log(`═══════════════════════════════════════\n`);

if (failed > 0) process.exit(1);
