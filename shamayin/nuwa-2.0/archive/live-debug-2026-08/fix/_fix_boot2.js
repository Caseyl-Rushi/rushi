const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// 1. 启动链：BR.init 提前到丹元之前（丹元 init 的 activateSeasonIssues 依赖 BR.playerData）
const oldBoot = `CL.init(); S.init(); D.init(); N.init(); FG.init(); P.init(); BR.init();`;
const newBoot = `CL.init(); S.init(); BR.init(); D.init(); N.init(); FG.init(); P.init();  // BR 提前：丹元 init 依赖 BR（议题激活）`;
if (s.includes(oldBoot)) {
  s = s.replace(oldBoot, newBoot);
  console.log('✅ 启动链调整');
} else {
  console.log('❌ 启动链未找到');
  process.exit(1);
}

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('BOOT FIX OK');
