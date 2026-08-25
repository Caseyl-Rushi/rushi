const fs = require('fs');
// 1. 相机视口方案 MD 状态更新
let s = fs.readFileSync('../docs/相机视口方案-2026-08-15.md', 'utf8').replace(/\r\n/g, '\n');
const old1 = '| 碰边回弹 | 拖到边界不是硬停，是软弹回来 | 弹性边界（spring back）：越过边界按弹性衰减回正 | 🔧 今天升级（当前是硬停） |';
const new1 = '| 碰边回弹 | 拖到边界不是硬停，是软弹回来 | 弹性边界（elasticClamp）：拖拽中允许越界半格、越界压缩 0.3，松手硬锁回正 | ✅ 已实施（2026-08-15） |';
const old2 = '1. **统一变换**：worldToScreen / screenToWorld / clampCamera / zoomAt 集中为唯一公式来源（重构不改行为）\n2. **弹性回弹**：纵向边界升级为 spring back（越界弹性衰减回正）——Casey 提出的"碰边回弹"\n3. **验证矩阵**：432 断言回归 + 新增"公式互逆"断言（渲染/点击/平移互逆）\n4. **debug 面板**：?debug=1 输出 camera 完整状态';
const new2 = '1. ✅ **统一变换**：worldToScreenX/Y + screenToWorldX/Y 集中为唯一公式来源，getCell/pan 已改走统一函数\n2. ✅ **弹性回弹**：elasticClamp（拖拽中越界半格压缩 0.3，松手硬锁回正）\n3. ✅ **验证矩阵**：445 断言全绿（含 13 项互逆断言 + 随机 100 组往返）\n4. ⏳ debug 面板：?debug=1 已有视图日志，camera 对象输出可后续补';
let changed = 0;
if (s.includes(old1)) { s = s.replace(old1, new1); changed++; }
if (s.includes(old2)) { s = s.replace(old2, new2); changed++; }
fs.writeFileSync('../docs/相机视口方案-2026-08-15.md', s.replace(/\n/g, '\r\n'));
console.log('MD 更新 ' + changed + ' 处');

// 2. HTML 状态更新
let h = fs.readFileSync('../docs/相机视口方案-2026-08-15.html', 'utf8');
const old3 = '<td class="bad">碰边回弹</td><td>拖到边界不是硬停，是软弹回来</td><td>弹性边界（spring back）：越过边界按弹性衰减回正</td>';
const new3 = '<td class="bad">碰边回弹</td><td>拖到边界不是硬停，是软弹回来</td><td>弹性边界（elasticClamp）：拖拽中允许越界半格、越界压缩 0.3，松手硬锁回正 ✅ 已实施</td>';
if (h.includes(old3)) { h = h.replace(old3, new3); console.log('HTML 更新 1 处'); }
fs.writeFileSync('../docs/相机视口方案-2026-08-15.html', h);
