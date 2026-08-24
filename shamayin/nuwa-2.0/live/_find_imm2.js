const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 找状态窗的"已注册/未注册"判定（模块注册检测）
const i = s.indexOf('未注册');
console.log(i > 0 ? s.substring(i - 400, i + 200) : '未注册 不在代码中（可能动态生成）');
// 找模块列表
const m = s.match(/模块[^\n]*list[^\n]*/g);
if (m) m.slice(0, 3).forEach(x => console.log(x));
// 找注册检查（modules 或 regCheck）
const j = s.indexOf('免疫拦截');
console.log('\n=== 免疫拦截上下文 ===');
console.log(s.substring(j - 500, j + 300).replace(/\n/g, ' '));
