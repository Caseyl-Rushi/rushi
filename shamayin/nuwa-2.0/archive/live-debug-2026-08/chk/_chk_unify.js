const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
try { const m = s.match(/<script>([\s\S]*?)<\/script>/); new Function(m[1]); console.log('✅ 语法 OK'); } catch (e) { console.log('❌ ' + e.message); }
console.log('吸附残留:', s.includes('门面吸附'));
console.log('zoomAt street 条件残留:', s.includes("dir > 0 && sceneMode === 'street'"));
console.log('pull street 守卫残留:', s.includes("!zoomAnchor || sceneMode !== 'street'"));
console.log('全场景设锚:', s.includes("zoomAnchor = (dir > 0 && ax !== null"));
