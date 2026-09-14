// 修 v2 审查: quad 期望 6; hz0/hz1 未用→从代码中移除
const fs = require('fs');
const PATH1 = 'A:/如是AI/shamayin/nuwa-2.0/training/_scripts/g4v6u审查.js';
let s = fs.readFileSync(PATH1, 'utf8').split('\n');
for (let i = 0; i < s.length; i++) {
  if (s[i].includes('屋顶开洞')) {
    s[i] = "chk('屋顶开洞(四块拼洞+侧墙2=6 quad)', (gd.match(/_quad\\(st/g) || []).length === 6);";
  }
}
fs.writeFileSync(PATH1, s.join('\n'));

// 从阳台.gd 移除未使用的 hz0/hz1 行
const PATH2 = 'A:/如是AI/shamayin/nuwa-2.0/godot/scripts/阳台.gd';
let g = fs.readFileSync(PATH2, 'utf8').split('\n');
g = g.filter(l => !l.includes('var hz0 := 3.6') && !l.includes('var hz1 := 5.4'));
fs.writeFileSync(PATH2, g.join('\n'));
console.log('[OK] quad期望=6; hz0/hz1已移除');
