const fs = require('fs');
let c = fs.readFileSync('_contract_test.js', 'utf8');
console.log('--- 当前相关断言 ---');
c.split('\n').forEach((l, i) => { if (l.includes('暗光文字') || l.includes('空墙') || l.includes('按行') || l.includes('通道') || l.includes('矩阵')) console.log(i + 1 + ': ' + l.trim()); });
