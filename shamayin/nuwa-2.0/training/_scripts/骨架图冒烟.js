// 骨架图生成器无头冒烟: 桩 DOM/canvas 跑主脚本, 验证执行不报错且两种模式都有实际绘制
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '../../live/语义骨架图生成器.html'), 'utf8');

// 提取内联 script(最后一个 <script> 是主逻辑)
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const main = scripts[scripts.length - 1];

// 桩: 记录 ctx 调用计数
function stubCtx() {
  const counts = {};
  const ctx = new Proxy({}, {
    get(t, p) {
      if (p === '_counts') return counts;
      if (!(p in counts)) counts[p] = 0;
      return (...a) => { counts[p]++; };
    },
    set() { return true; }
  });
  return ctx;
}
function stubEl() {
  return {
    textContent: '', classList: { add(){}, remove(){} }, style: {},
    getContext: () => null, // 占位, 主脚本里用的是我们注入的 ctx
    width: 0, height: 0
  };
}

// 主脚本里用到: WORLD(JSON), cv/ctx, document.getElementById(...), console
// 构造受控环境: 直接改写脚本头, 把 cv/ctx 换成桩
let pass = 0, fail = 0;
const chk = (n, c, d) => { if (c) { pass++; console.log('  ✓ ' + n + (d ? ' — ' + d : '')); } else { fail++; console.log('  ✗ ' + n + (d ? ' — ' + d : '')); } };

for (const mode of ['color', 'line']) {
  const counts = {};
  const ctx = new Proxy({}, { get(t, p) { if (!(p in counts)) counts[p] = 0; return (...a) => { counts[p]++; }; }, set() { return true; } });  const els = {};
  const worldJson = html.match(/id="world-json">([\s\S]*?)<\/script>/)[1];
  const documentStub = { getElementById: id => { if (!els[id]) { els[id] = stubEl(); if (id === 'world-json') els[id].textContent = worldJson; } return els[id]; } };
  const patched = main.replace("const cv = document.getElementById('c'), ctx = cv.getContext('2d');", "const cv = { width: 2432, height: 2112 }; const ctx = __CTX__;")
                       .replace("let mode = 'color'", "let mode = '" + mode + "'");
  if (patched === main) { console.log('  ✗ 未找到 cv/ctx 声明行, 补丁未生效'); fail++; }
  try {
    new Function('__CTX__', 'document', 'console', patched)(ctx, documentStub, console);
    chk(mode + ' 模式执行无异常', true);
    const minOps = mode === 'color' ? 200 : 40;   // 线稿模式没有肌理噪点块, 阈值低但空白页(≈1)仍会拦下
    chk(mode + ' 模式实际绘制(阈值' + minOps + ')', (counts.fillRect || 0) + (counts.strokeRect || 0) + (counts.fill || 0) + (counts.stroke || 0) >= minOps,
      'fillRect=' + (counts.fillRect||0) + ' stroke=' + (counts.stroke||0) + ' fill=' + (counts.fill||0));
    chk(mode + ' 模式有区块(arc≥6)', (counts.arc || 0) >= 6, 'arc=' + (counts.arc || 0));
  } catch (e) {
    chk(mode + ' 模式执行', false, e.message);
  }
}
console.log('\n冒烟结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
