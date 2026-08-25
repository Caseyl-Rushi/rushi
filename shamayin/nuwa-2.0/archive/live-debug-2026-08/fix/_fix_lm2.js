const fs = require('fs');
let s = fs.readFileSync('A:/如是AI/memory/2026-08-15.md', 'utf8').replace(/\r\n/g, '\n');
const add = `
## 晚上：地标与框架（22:55）

- **卷轴两侧留白处**选一个**代表性东西**（植物/树木/任何代表物）——一眼看出"到了哪里"（地域识别）
- 官方只搭**简单框架**，剩下交给玩家、交给时间
- 框架 = **抽象的一组简单结构**（主街+建筑格位+地标位+拾光板位+留白）——非城市结构复刻、非凭空创造
- 已更新：docs/如是世界-街道架构部署-2026-08-15.md
`;
if (s.includes('## 晚上：地标与框架')) {
  console.log('已存在');
} else {
  s = s.replace('## 待办', add + '\n## 待办');
  fs.writeFileSync('A:/如是AI/memory/2026-08-15.md', s.replace(/\n/g, '\r\n'));
  console.log('日志更新 OK');
}
