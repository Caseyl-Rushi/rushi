const fs = require('fs');

// 1. scanBreach 删除冗余 echo.broadcast（adjustHeat 已生效，无人监听该通道）
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const oldText = `        h.breachNotified = true;
        adjustHeat(-3, '信·失信：接住的东西没有安置（超过一天）');
        T.send({ type: 'event', from: '呼吸', to: '丹元', channel: 'echo.broadcast', payload: { action: '信·失信', delta: -3 } });`;
const newText = `        h.breachNotified = true;
        adjustHeat(-3, '信·失信：接住的东西没有安置（超过一天）');`;
if (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('echo.broadcast 冗余已删');
} else {
  console.log('NOT FOUND');
}

// 2. deepcheck3 提取边界修复：允许键后跟 } 或 ;
let d = fs.readFileSync('_deepcheck3.js', 'utf8');
d = d.replace("for (const m of seg.matchAll(/\\b([A-Za-z_$][\\w$]*)\\s*(?=[:,]|\\(|\\{)/g)) keys.add(m[1]);",
  "for (const m of seg.matchAll(/\\b([A-Za-z_$][\\w$]*)\\s*(?=[:,]|\\(|\\{|})/g)) keys.add(m[1]);");
fs.writeFileSync('_deepcheck3.js', d);
console.log('提取边界修复');
