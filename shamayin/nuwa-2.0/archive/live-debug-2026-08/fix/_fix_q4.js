// Casey 代码质量四修：xMode 默认值 / 弹性随缩放 / 留白提示 / 留白常量
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// ── 1. xMode 默认值 'lock'（防漏传导致横向不约束）──
const old1 = `  function clampCamera(elastic, xMode) {`;
const new1 = `  function clampCamera(elastic, xMode = 'lock') {  // xMode 默认硬锁：漏传也安全（仅显式 'free' 才放开横向）`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, new1);

// ── 2. elasticClamp 越界量随缩放（弹性手感一致）──
const old2 = `  function elasticClamp(v, min, max) {
    const over = 0.5 * STEP;  // 允许越界半格（视觉上像拉橡皮筋）`;
const new2 = `  function elasticClamp(v, min, max) {
    const over = 0.5 * STEP * visualScale;  // 允许越界半格（随缩放变化：任何缩放下橡皮筋手感一致）`;
if (!s.includes(old2)) { console.log('FAIL 2'); process.exit(1); }
s = s.replace(old2, new2);

// ── 3. 留白格数常量（顶部定义，与 STREET_ROWS 并列）──
const old3 = `  const STREET_ROWS = 36;  // 萤火巷纵向定宽 36 行`;
const new3 = `  const STREET_ROWS = 36;  // 萤火巷纵向定宽 36 行
  const STREET_LEADING_MARGIN = 4;  // 画卷右侧留白格数（卷首说明区——将来放说明内容，现在是呼吸边占位）`;
if (!s.includes(old3)) { console.log('FAIL 3'); process.exit(1); }
s = s.replace(old3, new3);

// minX 使用常量
const old4 = `      const minX = 0.5 * STEP - 4 * STEP;`;
const new4 = `      const minX = 0.5 * STEP - STREET_LEADING_MARGIN * STEP;`;
if (!s.includes(old4)) { console.log('FAIL 4'); process.exit(1); }
s = s.replace(old4, new4);

// ── 4. 留白提示文字（极淡，消除"没加载出来"误解）──
// 在街道渲染 cells 循环后插入：屏幕右侧存在留白区时画"卷首"极淡文字
const old5 = `      const t = cell.attached.terrain || 'empty';`;
// 找渲染循环结束点：cells.forEach 结束后、绘制 NPC/覆盖层之前——先找街道渲染的后续标记
// 用兜底锚点：在街道分支的 cells.forEach 闭合后插入——查找 '// 覆盖层' 或 NPC 绘制起点
// 简化：在 cells.forEach 回调结束处（下一行是阳台分支判断或覆盖层）插入
console.log('OK 前三步，第 4 步需要找渲染循环结束点');
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('1-3 完成');
