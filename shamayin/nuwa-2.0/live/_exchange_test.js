// 檐下 tab 完善 自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. 列表渲染要素
ok('列表卡片（名字+来自+接住日）', s.includes("'来自 ' + (h.from || '？')") && s.includes("Math.floor(h.takenTime / 96)"));
ok('列表上限 10', s.includes('Math.min(10, held.length)'));
ok('空态引导', s.includes('去街道找空着的檐下格，接住一件别人留下的信物。'));
ok('底部安置引导', s.includes('安置：放回街道空檐下 · 或摆进房间展示位'));

// 2. 详情要素
ok('详情：名称/来自/原在', s.includes("ctx.fillText('原在 ' + h.placedAt"));
ok('详情：完整 note', s.includes("ctx.fillText('「' + h.note + '」'"));
ok('详情：安置说明', s.includes('它会继续等下一个路过的人。'));

// 3. 交互链路
ok('行点击 → open', s.includes("return 'exchange:open:' + i;"));
ok('返回按钮', s.includes("return 'exchange:back';"));
ok('皮肤分派 open/back', s.includes("FG.exchangeOpen(parseInt(sub.substring(5), 10))") && s.includes("FG.exchangeBack();"));

// 4. 与既有系统一致（takenTime 是游戏 tick，÷96 = 游戏天）
ok('游戏天换算正确（tick/96）', s.includes("Math.floor(h.takenTime / 96) + 1"));

// 5. 回归：终端其他 tab 不受影响
ok('日记 tab 仍在', s.includes("if (terminalTab === 'diary')"));
ok('契约 tab 仍在', s.includes("if (terminalTab === 'contract')"));
ok('契约按钮命中保留', s.includes("return 'contract:save';"));

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
