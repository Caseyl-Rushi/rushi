const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
try { const m = s.match(/<script>([\s\S]*?)<\/script>/); new Function(m[1]); console.log('语法 OK'); } catch (e) { console.log('ERR ' + e.message); }
console.log('横幅残留:', s.includes('const ci = cell.space.row - 4;'));
console.log('通道流:', s.includes("type: Math.random() < 0.5"));
console.log('drawContractMatrix:', s.includes('function drawContractMatrix'));
console.log('render调用:', s.includes('if (sceneMode === ' + String.fromCharCode(39) + 'balcony' + String.fromCharCode(39) + ') drawContractMatrix(ctx, vw, vh);'));
