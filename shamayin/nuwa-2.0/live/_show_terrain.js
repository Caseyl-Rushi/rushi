const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// baseTerrain 完整实现
const i = s.indexOf('function baseTerrain');
console.log('=== baseTerrain ===');
console.log(s.substring(i, i + 900));
// terrainFor 完整
const j = s.indexOf('function terrainFor');
console.log('\n=== terrainFor ===');
console.log(s.substring(j, j + 900));
