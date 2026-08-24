// 修复：FG.init 注册提前（resize→render→请求在注册前被免疫拦截）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// 1. 从 init 开头移除 resize 调用（移到注册后）
const old1 = `  function init() {
    cv = document.getElementById('c'); ctx = cv.getContext('2d');
    resize(); window.addEventListener('resize', resize);
    T.register('浮光',`;
const new1 = `  function init() {
    cv = document.getElementById('c'); ctx = cv.getContext('2d');
    // 注册提前（防 resize→render→requestViewport 在注册前被免疫拦截："未注册:浮光→grid.expand"）
    T.register('浮光',`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, new1);

// 2. 在 T.register 闭合后补回 resize
const old2 = `    checkSceneSwitch();  // 先确定场景（根据 currentScale）
    requestViewport();   // 再根据已确定的场景请求数据`;
const new2 = `    resize(); window.addEventListener('resize', resize);  // 注册完成后才允许 resize（其 render 会发请求）
    checkSceneSwitch();  // 先确定场景（根据 currentScale）
    requestViewport();   // 再根据已确定的场景请求数据`;
if (!s.includes(old2)) { console.log('FAIL 2'); process.exit(1); }
s = s.replace(old2, new2);

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('注册提前 OK');
