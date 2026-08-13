// 深度自查 v3：正确提取导出
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0, warn = 0;
const ok = (n, c, w) => { if (c) { pass++; console.log('✅ ' + n); } else if (w) { warn++; console.log('⚠️  ' + n); } else { fail++; console.log('❌ ' + n); } };

function returnKeys(startIdx) {
  const endIdx = s.indexOf('};', startIdx) + 1;
  const seg = s.substring(startIdx, endIdx);
  const keys = new Set();
  for (const m of seg.matchAll(/\b([A-Za-z_$][\w$]*)\s*(?=[:,]|\(|\{|})/g)) keys.add(m[1]);
  keys.delete('return');
  return keys;
}

// ── FG ──
const fgStart = s.indexOf('return { init, render');
const fgNames = returnKeys(fgStart);
console.log('   FG 导出 ' + fgNames.size + ' 个');
const pSeg = s.substring(s.indexOf('const P ='), s.indexOf('const BR ='));
const fgRefs = new Set();
for (const m of pSeg.matchAll(/\bFG\.([A-Za-z_$][\w$]*)/g)) fgRefs.add(m[1]);
const missingFg = [...fgRefs].filter(r => !fgNames.has(r));
ok('皮肤引用 FG 全部存在（' + fgRefs.size + ' 处）', missingFg.length === 0);
if (missingFg.length) console.log('   缺失:', missingFg.join(', '));

// ── BR ──
const brStart = s.indexOf('return { init, getMemories');
const brNames = returnKeys(brStart);
console.log('   BR 导出 ' + brNames.size + ' 个');
const allButBr = s.substring(0, s.indexOf('const BR ='));
const brRefs = new Set();
for (const m of allButBr.matchAll(/\bBR\.([A-Za-z_$][\w$]*)/g)) brRefs.add(m[1]);
const missingBr = [...brRefs].filter(r => !brNames.has(r));
ok('模块引用 BR 全部存在（' + brRefs.size + ' 处）', missingBr.length === 0);
if (missingBr.length) console.log('   缺失:', missingBr.join(', '));

// ── 通道 ──
const sendChannels = new Set();
for (const m of s.matchAll(/T\.send\(\{[\s\S]*?channel: '([\w.]+)'/g)) sendChannels.add(m[1]);
const regChannels = new Set();
for (const m of s.matchAll(/T\.register\('([^']+)', \[([\s\S]*?)\],\s*p =>/g)) {
  for (const c of m[2].matchAll(/'([\w.]+)'/g)) regChannels.add(c[1]);
}
const unregistered = [...sendChannels].filter(c => !regChannels.has(c));
ok('发送通道均有注册接收（' + sendChannels.size + ' 发送 / ' + regChannels.size + ' 注册）', unregistered.length === 0, true);
if (unregistered.length) console.log('   未注册:', unregistered.join(', '));

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败' + (warn ? ', ' + warn + ' 警告' : ''));
process.exit(fail ? 1 : 0);
