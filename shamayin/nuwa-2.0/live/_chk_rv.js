const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
try { const m = s.match(/<script>([\s\S]*?)<\/script>/); new Function(m[1]); console.log('✅ 语法 OK'); } catch (e) { console.log('❌ ' + e.message); }
console.log('门面吸附恢复:', s.includes('门面吸附'));
console.log('street 条件恢复:', s.includes("dir > 0 && sceneMode === 'street'"));
console.log('pull street 守卫恢复:', s.includes("!zoomAnchor || sceneMode !== 'street'"));
