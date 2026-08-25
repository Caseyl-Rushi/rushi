const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const oldBanner = `          // 暗光文字：每行一条承诺（墙区 row 4-19 → 索引 0-15），发暗光不刺眼
          const contracts = (BR.getPlayerData && BR.getPlayerData().contracts) || [];
          const ci = cell.space.row - 4;
          const c = contracts[ci];
          // 暗字随缩放同步变化（sCELL 比例），固定像素会脱离格子大小
          const fsz = Math.max(6, sCELL * 0.13);
          if (c) {
            ctx.fillStyle = 'rgba(210,190,140,0.5)';
            ctx.font = fsz + 'px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(c.text.length > 8 ? c.text.substring(0, 8) + '…' : c.text, x, y + sCELL * 0.1);
          } else if (ci === 7 && !contracts.length) {
            ctx.fillStyle = 'rgba(180,160,120,0.25)';
            ctx.font = fsz + 'px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('——墙还空着——', x, y + sCELL * 0.1);
          }
          return;`;
const newBanner = `          // 暗光文字由整体绘制（drawContractMatrix：三通道信息流）
          return;`;
if (s.includes(oldBanner)) {
  s = s.replace(oldBanner, newBanner);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('✅ 横幅块删除');
} else {
  console.log('❌ 未找到');
  const i = s.indexOf('const ci = cell.space.row - 4;');
  console.log(JSON.stringify(s.substring(i - 350, i + 60)));
}
