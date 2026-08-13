// 模块求值自检：每个 const 模块独立求值（捕获"加载即崩"的引用错误）
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

const mods = [
  ['通衢 T', 'const T ='],
  ['时序 CL', 'const CL ='],
  ['阵元 S', 'const S ='],
  ['丹元 D', 'const D ='],
  ['女娲 N', 'const N ='],
  ['浮光 FG', 'const FG ='],
  ['皮肤 P', 'const P ='],
  ['呼吸 BR', 'const BR =']
];
for (const [name, marker] of mods) {
  const start = s.indexOf(marker);
  if (start < 0) { ok(name + ' 定义', false); continue; }
  // 找到下一个模块起点
  const nexts = mods.map(([_, mk]) => { const i = s.indexOf(mk, start + marker.length); return i < 0 ? s.length : i; });
  const htmlEnd = s.indexOf('</script>', start);
  const end = Math.min(...nexts, htmlEnd);
  const code = s.substring(start, end);
  try {
    new Function(code);
    ok(name + ' 模块求值 OK', true);
  } catch (e) {
    ok(name + ' 模块求值（' + e.message + '）', false);
  }
}

// 整脚本
try { const m = s.match(/<script>([\s\S]*?)<\/script>/); new Function(m[1]); ok('整脚本', true); } catch (e) { ok('整脚本 ' + e.message, false); }

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
