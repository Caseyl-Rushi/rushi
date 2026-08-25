const fs = require('fs');
const p = 'shamayin/nuwa-2.0/docs/大头娃娃图册-编号-2026-08-20.html';
let s = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
// 1. 头部说明更新
s = s.replace(
  '2026-08-20 · 皮影人→大头娃娃 · 头部承载全部特征（五官+配饰凸显，身体弱化） · 报编号：哪些正常、哪些去掉',
  '2026-08-20 · 皮影人→大头娃娃 · 头部承载全部特征 · <b style="color:var(--ok)">v2 全部通过（Casey 2026-08-20）</b> · v1 被 v2 取代'
);
// 2. 加 ok 色
s = s.replace('.stat b{font-size:18px;color:var(--accent)}', '.stat b{font-size:18px;color:var(--accent)}\n  .ok{color:#3a9a5d}');
// 3. stats 区
s = s.replace('<div class="stat">总数 <b>12</b> 张</div>', '<div class="stat">v2 通过 <b class="ok">6</b> 张（52-57）</div>');
s = s.replace('<div class="stat">v1 头部承载 <b>6</b>（46-51）</div>', '<div class="stat">v1 被 v2 取代 <b>6</b>（46-51）</div>');
s = s.replace('<div class="stat">v2 夸张精细 <b>6</b>（52-57）</div>', '');
// 4. note 更新
s = s.replace(
  '<b>待办</b>：Casey 筛选 46-57 → 保留的补入训练集 → 连同此前 20 张基线 → 触手 LoRA 训练。',
  '<b>定稿（Casey："不需要参考图了，v2都通过"）</b>：52-57 全部入训练集 → 训练集 26 张 → 触手 LoRA 训练。<br><b>v1（46-51）</b>：被 v2 取代，不入训练集。'
);
// 5. v2 分组标题
s = s.replace('v2 · 夸张精细（头占 90%，头身比 1:0.5，多层切面高光）', 'v2 · 夸张精细 ✅ 全部通过（头占 90%，头身比 1:0.5，多层切面高光）');
fs.writeFileSync(p, s.replace(/\n/g, '\r\n'));
console.log('album OK');
