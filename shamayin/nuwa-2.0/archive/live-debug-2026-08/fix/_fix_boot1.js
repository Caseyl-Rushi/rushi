const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. 启动链：BR.init 提前（在丹元之前，丹元 activateSeasonIssues 依赖 BR）──
// 先找启动链的实际文本
step('启动链',
  `  // 启动链`,
  `  // 启动链`);

// 先不匹配，直接找 init 调用序列
for (const st of steps) {
  if (s.includes(st.oldText)) {
    s = s.replace(st.oldText, st.newText);
    done.push('✅ ' + st.name);
  } else {
    console.log('⚠️ 占位跳过: ' + st.name);
  }
}

// ── 2. saveGameData 空保护 ──
const oldSave = `  function saveGameData() {
    try { localStorage.setItem(DK, JSON.stringify({ version: VERSION, data: playerData })); }
    catch(e) { console.error('[持久化] 保存失败:', e && e.message ? e.message : e); }
  }`;
const newSave = `  function saveGameData() {
    // 空保护：playerData 未初始化时不写（防止早期模块误调覆盖存档）
    if (!playerData) return;
    try { localStorage.setItem(DK, JSON.stringify({ version: VERSION, data: playerData })); }
    catch(e) { console.error('[持久化] 保存失败:', e && e.message ? e.message : e); }
  }`;
if (s.includes(oldSave)) {
  s = s.replace(oldSave, newSave);
  console.log('✅ saveGameData 空保护');
} else {
  console.log('❌ saveGameData 未找到');
}

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('PART1 OK');
