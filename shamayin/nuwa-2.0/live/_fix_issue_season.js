// 修复：议题随季节激活（isDawn 每日补，跨季后新季议题自动出现）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const oldText = `            // 檐下·物候：每日补种子（幂等）——跨季后当季种子格自动出现新信物（物候：东西有自己的时令）
            try { if (BR.seedRelics) BR.seedRelics(); } catch(e) {}`;
const newText = `            // 檐下·物候：每日补种子（幂等）——跨季后当季种子格自动出现新信物（物候：东西有自己的时令）
            try { if (BR.seedRelics) BR.seedRelics(); } catch(e) {}
            // 拾光板：每日补激活议题（幂等）——跨季后新季议题自动开卷（世界按时令问问题）
            try { activateSeasonIssues(); } catch(e) {}`;
if (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('议题每日激活 OK');
} else {
  console.log('NOT FOUND');
}
