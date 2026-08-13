// 「查看」视觉反馈 自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. 丹元 payload 带 viewed
ok('eavesPayload 函数存在', s.includes('function eavesPayload(key)'));
ok('viewed 基于 lastViewer', s.includes("viewed: !!(e.relic && e.relic.lastViewer === BR.getPlayerName())"));
// 2. 4 处响应统一（查询/place/view/take）
const dSeg = s.substring(s.indexOf('const D ='), s.indexOf('const N ='));
const cnt = (dSeg.match(/payload: eavesPayload\(key\)/g) || []).length;
ok('4 处响应用 eavesPayload', cnt >= 4);
ok('不再有内联 payload { key, state, relic }', !dSeg.includes("payload: { key, state: e.state, relic: e.relic }"));
// 3. FG 渲染 viewed 态
ok('已看过灰钮', s.includes("ctx.fillText('已看过', px+62, py+147)"));
ok('查看按钮条件化（viewed 不显示）', s.includes("if (eavesPanel.viewed) {"));
ok('驻足提示', s.includes('你驻足看了看。'));
// 4. 命中：viewed 后不再触发 view
ok('viewed 时 ' + String.fromCharCode(39) + 'view' + String.fromCharCode(39) + ' 不命中', s.includes("!eavesPanel.viewed && hit(px+16, py+130, 92, 34)) return 'view'"));
// 5. 取走不受影响
ok('取走按钮保留', s.includes("return 'take';"));

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
