const fs = require('fs');
const p = 'A:/如是AI/shamayin/nuwa-2.0/docs/如是世界-街道架构部署-2026-08-15.md';
const s = fs.readFileSync(p, 'utf8');
console.log('含大富翁:', s.includes('大富翁'));
console.log('含玩家创造世界:', s.includes('玩家创造世界'));
console.log('含地标与框架:', s.includes('地标与框架'));
console.log('文件长度:', s.length);
// 打印结尾
console.log('结尾:', s.substring(s.length - 300));
