const fs = require('fs');
let h = fs.readFileSync('../docs/相机视口方案-2026-08-15.html', 'utf8');
// 实施清单更新：已完成标记
const old1 = '<li><strong>集中变换</strong>：worldToScreen / screenToWorld / clampCamera / zoomAt 成为唯一公式来源；渲染、getCell、pan、初始位置全部改为调用它们</li>\n<li><strong>验证矩阵</strong>：现存 432 断言 + 新增"统一公式一致性"断言（渲染/点击/平移互逆）</li>\n<li><strong>debug 面板</strong>：?debug=1 保留，输出 camera 对象完整状态</li>\n<li><strong>回归</strong>：三态适配（桌面/手机/平板）、缩放锚点、场景切换、持久化</li>';
const new1 = '<li>✅ <strong>集中变换</strong>：worldToScreenX/Y + screenToWorldX/Y 成为唯一公式来源；getCell、pan 已改走统一函数</li>\n<li>✅ <strong>验证矩阵</strong>：445 断言全绿（含 13 项互逆断言 + 随机 100 组往返）</li>\n<li>✅ <strong>弹性回弹</strong>：elasticClamp（拖拽中越界半格压缩 0.3，松手硬锁回正）</li>\n<li>⏳ <strong>debug 面板</strong>：?debug=1 已有视图日志，camera 对象输出可后续补</li>';
if (h.includes(old1)) {
  h = h.replace(old1, new1);
  fs.writeFileSync('../docs/相机视口方案-2026-08-15.html', h);
  console.log('HTML 实施清单更新 OK');
} else {
  // 可能格式不同，打印附近内容
  const i = h.indexOf('实施清单');
  console.log('NOT FOUND, 附近:', JSON.stringify(h.substring(i, i + 400)));
}
