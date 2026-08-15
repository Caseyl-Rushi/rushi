// 暴露 saveGameData 真实错误（诊断用，保留 console.error）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const oldText = `  function saveGameData() {
    try { localStorage.setItem(DK, JSON.stringify({ version: VERSION, data: playerData })); } catch(e) {}
  }`;
const newText = `  function saveGameData() {
    try { localStorage.setItem(DK, JSON.stringify({ version: VERSION, data: playerData })); }
    catch(e) { console.error('[持久化] 保存失败:', e && e.message ? e.message : e); }
  }`;
if (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('saveGameData 错误暴露 OK');
} else {
  console.log('NOT FOUND');
}
