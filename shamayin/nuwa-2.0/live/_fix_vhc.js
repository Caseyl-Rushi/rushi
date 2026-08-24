// 紧急修复：clampCamera 的 vhC 被连带误删（vwC 定义行整行删除）→ ReferenceError → 卡加载
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const old1 = `  function clampCamera(elastic, xMode = 'lock') {  // xMode 默认硬锁：漏传也安全（仅显式 'free' 才放开横向）
    const dprC = window.devicePixelRatio || 1;
    if (sceneMode === 'balcony') {`;
// 检查当前实际内容
const i = s.indexOf('function clampCamera');
console.log('当前 clampCamera 开头:', JSON.stringify(s.substring(i, i + 220)));
