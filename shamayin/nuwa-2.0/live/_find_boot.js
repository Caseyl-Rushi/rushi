const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// FG 模块结构：IIFE 顶层（init 外）的调用 + init 内部顺序 + 全局启动
const lines = s.split('\n');
// 找所有顶层的 requestViewport/checkSceneSwitch/render 调用（函数外的直接调用）
lines.forEach((l, i) => {
  if ((l.includes('requestViewport(') || l.includes('checkSceneSwitch(')) && !l.includes('function') && !l.includes('//')) {
    console.log((i + 1) + ': ' + l.trim().substring(0, 110));
  }
});
// 全局启动代码（找 init 调用链）
console.log('\n--- 启动调用链 ---');
lines.forEach((l, i) => {
  if ((l.includes('.init()') || l.includes("FG.init") || l.includes('window.addEventListener')) && i > 3000) {
    console.log((i + 1) + ': ' + l.trim().substring(0, 110));
  }
});
