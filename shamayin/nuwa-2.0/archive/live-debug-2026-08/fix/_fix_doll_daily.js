const fs = require('fs');
const p = 'memory/2026-08-20.md';
let s = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const old = '**变体扩充（10:43-10:46）**：55 惊讶瞪眼贝雷帽 / 56 慈祥白须毛线帽 / 57 吃货鼓腮厨师帽。全部 46-57 并入大头娃娃图册（docs/大头娃娃图册-编号-2026-08-20.html）待筛选。';
const fresh = '**定稿（12:07 Casey："不需要参考图了，v2都通过"）**：大头娃娃 v2（52-57）6 张全部入训练集；v1（46-51）被 v2 取代；参考图需求取消。训练集定稿 26 张（原 20 + 大头娃娃 6）→ 可开触手 LoRA 训练。清单更新：docs/如是训练集清单-2026-08-20.md。';
if (s.includes(old)) {
  s = s.replace(old, fresh);
  fs.writeFileSync(p, s.replace(/\n/g, '\r\n'));
  console.log('daily OK');
} else {
  console.log('PATTERN NOT FOUND, appending instead');
  fs.appendFileSync(p, '\r\n' + fresh.replace(/\n/g, '\r\n') + '\r\n');
}
