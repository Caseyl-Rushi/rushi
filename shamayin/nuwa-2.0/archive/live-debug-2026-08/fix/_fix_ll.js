// 修复：新开局 lastLogin = null——守约回温不误判新玩家（60 而不是 61）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const old1 = `      lastLogin: Date.now(),`;
const new1 = `      lastLogin: null,  // 新开局：无登录记录——守约回温（2 天内 +1）不误判新玩家（否则新开局 61 而非 60）`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, new1);
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('lastLogin 修复 OK');
