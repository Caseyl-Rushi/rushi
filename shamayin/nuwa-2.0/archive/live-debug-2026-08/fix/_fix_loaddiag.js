// 加载诊断：BR.init 加载后输出结果（debug 模式）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const oldText = `      const gameData = JSON.parse(localStorage.getItem(DK));
      if (gameData?.version === VERSION && gameData?.data) {
        playerData = { ...initEmpty(), ...gameData.data };
      } else {
        playerData = initEmpty();
      }`;
const newText = `      const gameData = JSON.parse(localStorage.getItem(DK));
      if (gameData?.version === VERSION && gameData?.data) {
        playerData = { ...initEmpty(), ...gameData.data };
        if (window.location.search.includes('debug=1')) console.log('[加载] 恢复存档成功: heat=' + playerData.heat + ', diary=' + (playerData.diary || []).length + '条, issues=' + Object.keys(playerData.issues || {}).length + '个');
      } else {
        playerData = initEmpty();
        if (window.location.search.includes('debug=1')) console.log('[加载] 无有效存档（null 或版本不符）, 新开局');
      }`;
if (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('加载诊断 OK');
} else {
  console.log('NOT FOUND');
}
