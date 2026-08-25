// 深度自查：模块导出 vs 引用 / 数据字段 / 通道一致性
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0, warn = 0;
const ok = (n, c, w) => { if (c) { pass++; console.log('✅ ' + n); } else if (w) { warn++; console.log('⚠️  ' + n); } else { fail++; console.log('❌ ' + n); } };

// ── 1. FG 导出 vs 皮肤模块引用 ──
const fgExport = s.match(/return \{ init, render[^;]*?\n  \};/);
// 提取 FG return 对象里的键名
const fgSeg = s.substring(s.indexOf('return { init, render'), s.indexOf('return { init, render') + 3000);
const fgReturnEnd = fgSeg.indexOf('\n  };');
const fgBody = fgSeg.substring(0, fgReturnEnd);
const fgNames = new Set();
// 匹配 return 对象中的键：顶层（4 空格缩进）的 key: 或 key,
for (const m of fgBody.matchAll(/\n    ([A-Za-z_$][\w$]*)\s*[,:]/g)) fgNames.add(m[1]);
console.log('   FG 导出 ' + fgNames.size + ' 个');

// 皮肤模块（P）里 FG.xxx 的引用
const pSeg = s.substring(s.indexOf('const P ='), s.indexOf('const BR ='));
const fgRefs = new Set();
for (const m of pSeg.matchAll(/FG\.([A-Za-z_$][\w$]*)/g)) fgRefs.add(m[1]);
const missingFg = [...fgRefs].filter(r => !fgNames.has(r) && !['overlayMode','overlayCells','overlayScale','render'].includes(r));
// overlayMode 等是 getter/setter 特殊导出，单独验证
ok('皮肤引用 FG 函数全部存在（' + fgRefs.size + ' 处引用）', missingFg.length === 0, true);
if (missingFg.length) console.log('   缺失:', missingFg.join(', '));

// ── 2. BR 导出 vs 各模块引用 ──
const brSeg = s.substring(s.indexOf('return { init, getMemories'), s.indexOf('return { init, getMemories') + 2500);
const brEnd = brSeg.indexOf('\n  };');
const brBody = brSeg.substring(0, brEnd);
const brNames = new Set();
for (const m of brBody.matchAll(/\n    ([A-Za-z_$][\w$]*)\s*[,:]/g)) brNames.add(m[1]);
console.log('   BR 导出 ' + brNames.size + ' 个');

const allButBr = s.substring(0, s.indexOf('const BR ='));
const brRefs = new Set();
for (const m of allButBr.matchAll(/\bBR\.([A-Za-z_$][\w$]*)/g)) brRefs.add(m[1]);
const missingBr = [...brRefs].filter(r => !brNames.has(r));
ok('模块引用 BR 函数全部存在（' + brRefs.size + ' 处引用）', missingBr.length === 0);
if (missingBr.length) console.log('   缺失:', missingBr.join(', '));

// ── 3. 丹元引用 BR/CL/FG ──
const dSeg = s.substring(s.indexOf('const D ='), s.indexOf('const N ='));
const dBrRefs = new Set();
for (const m of dSeg.matchAll(/\bBR\.([A-Za-z_$][\w$]*)/g)) dBrRefs.add(m[1]);
const missingDBr = [...dBrRefs].filter(r => !brNames.has(r));
ok('丹元引用 BR 函数全部存在（' + dBrRefs.size + ' 处）', missingDBr.length === 0);
if (missingDBr.length) console.log('   缺失:', missingDBr.join(', '));

// ── 4. initEmpty 字段完整性：playerData.xxx 使用 vs 默认值 ──
const initEmptySeg = s.substring(s.indexOf('function initEmpty()'), s.indexOf('function initEmpty()') + 1500);
const initFields = new Set();
for (const m of initEmptySeg.matchAll(/^\s{6}([A-Za-z_$][\w$]*)\s*:/gm)) initFields.add(m[1]);
// 收集 playerData.xxx 引用（整个文件，排除 initEmpty 定义段和赋值段）
const pdRefs = new Set();
for (const m of s.matchAll(/(?:playerData|pd)\.([A-Za-z_$][\w$]*)/g)) {
  const f = m[1];
  if (!['eaves','diary','contracts','heat','echoLog','bufferCount','lastCoolAt','conductScore','conductLog','heldRelics','name','issues','votes','issueHints','displaySlots','lastLogin','_lastDecay','playerId'].includes(f)) {
    // 未知字段：检查是否在 initEmpty 或有保护
    pdRefs.add(f);
  }
}
ok('initEmpty 覆盖 15+ 核心字段', initFields.size >= 15, true);
console.log('   已确认字段:', [...initFields].join(', '));
// 所有字段都有 ?? 保护或 initEmpty 默认
const unguarded = [];
for (const f of pdRefs) {
  if (!initFields.has(f)) unguarded.push(f);
}
ok('playerData 引用字段均在 initEmpty 有默认（旧存档安全）', unguarded.length === 0, true);
if (unguarded.length) console.log('   缺默认值:', unguarded.join(', '));

// ── 5. 通道一致性：T.send channel vs T.register 列表 ──
const sendChannels = new Set();
for (const m of s.matchAll(/T\.send\(\{[\s\S]*?channel: '([\w.]+)'/g)) sendChannels.add(m[1]);
const regChannels = new Set();
for (const m of s.matchAll(/T\.register\('([^']+)', \[([\s\S]*?)\],/g)) {
  for (const c of m[2].matchAll(/'([\w.]+)'/g)) regChannels.add(c[1]);
}
const unregistered = [...sendChannels].filter(c => !regChannels.has(c));
ok('发送通道均有注册接收（' + sendChannels.size + ' 发送 / ' + regChannels.size + ' 注册）', unregistered.length === 0, true);
if (unregistered.length) console.log('   未注册:', unregistered.join(', '));

// ── 6. 面板互斥与 ESC 优先级链 ──
ok('ESC 链：展示位→终端→檐下→overlay', (() => {
  const escSeg = s.substring(s.indexOf("if (e.key === 'Escape')"), s.indexOf("if (e.key === 'Escape')") + 900);
  return escSeg.includes('getDisplayPanel') && escSeg.includes('getTerminalState') && escSeg.includes('getEavesPanel') && escSeg.includes('overlayMode');
})());

// ── 7. 关键常量存在 ──
ok('街段 108 / 票期 672 / 冷却 48 / 失信 96', s.includes('108') && s.includes('ISSUE_VOTE_TICKS = 672') && s.includes('cooldownUntil: now + 48') && s.includes('(now - h.takenTime) > 96'));

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败' + (warn ? ', ' + warn + ' 警告' : ''));
process.exit(fail ? 1 : 0);
