const fs = require('fs');
let s = fs.readFileSync('A:/如是AI/memory/2026-08-15.md', 'utf8').replace(/\r\n/g, '\n');
const add = `
## 晚上：玩家创造世界理念（22:25）

- **Casey 定调**：萤火巷不会被抛弃——试验场 + "萤火点点，燎原之始"
- **34 张地图的建造交给玩家**——不是官方预制
- **拾光板升级为世界建造的引擎**：初始街道简陋 → 玩家入驻 + 拾光板内容增多 → 地图不停迭代建造
- **玩家创造的世界**（画纸哲学的地图级落地）
- 已更新：docs/如是世界-街道架构部署-2026-08-15.md（新增"玩家创造世界"节）
- 晚间修复：19 格问题（街道全可见视口中心=世界中心 0）——510 断言全绿
`;
if (s.includes('## 晚上：玩家创造世界理念')) {
  console.log('已存在');
} else {
  s = s.replace('## 待办', add + '\n## 待办');
  fs.writeFileSync('A:/如是AI/memory/2026-08-15.md', s.replace(/\n/g, '\r\n'));
  console.log('日志更新 OK');
}
