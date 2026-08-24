// 紧急修复：clampCamera 补回 vhC 定义
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const old1 = `  function clampCamera(elastic, xMode = 'lock') {  // xMode 默认硬锁：漏传也安全（仅显式 'free' 才放开横向）
    const dprC = window.devicePixelRatio || 1;
    if (sceneMode === 'balcony') {`;
const new1 = `  function clampCamera(elastic, xMode = 'lock') {  // xMode 默认硬锁：漏传也安全（仅显式 'free' 才放开横向）
    const dprC = window.devicePixelRatio || 1;
    const vhC = cv.height / dprC;  // 视口高（vwC 已随横向代码删除，只留 vhC）
    if (sceneMode === 'balcony') {`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, new1);
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('vhC 补回 OK');
