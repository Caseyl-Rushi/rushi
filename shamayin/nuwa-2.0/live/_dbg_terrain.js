const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// baseTerrain 实现
const i = s.indexOf('function baseTerrain');
console.log('=== baseTerrain ===');
console.log(s.substring(i, i + 700));
// terrainFor 完整
const j = s.indexOf('function terrainFor');
console.log('=== terrainFor ===');
console.log(s.substring(j, j + 600));
