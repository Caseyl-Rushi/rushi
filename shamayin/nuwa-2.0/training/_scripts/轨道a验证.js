// 验证生成页: resolveURL 拦截 + 内嵌 colormap
const fs = require('fs');
const t = fs.readFileSync('live/轨道A-浏览器街角.html', 'utf8');
console.log('含 resolveURL 拦截:', t.includes('resolveURL'));
const m = t.match(/__colormap__":"data:image\/png;base64,([A-Za-z0-9+/=]{30})/);
console.log('内嵌 colormap base64 头:', m ? m[1] + '...' : '未找到');
// 资产块是 JSON, 数量应为 12(11 GLB + colormap)
const assets = JSON.parse(t.match(/id="assets" type="application\/json">([\s\S]*?)<\/script>/)[1]);
console.log('资产条目数:', Object.keys(assets).length, '(期望12=11GLB+1色表)');
