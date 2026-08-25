const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const oldSpawn = `      id: 'npc_' + seq, name: pickName(col, row, seq).name, gender: pickName(col, row, seq).gender,`;
const newSpawn = `      const ng = pickName(col, row, seq);
      id: 'npc_' + seq, name: ng.name, gender: ng.gender,`;
if (s.includes(oldSpawn)) {
  s = s.replace(oldSpawn, newSpawn);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('pickName 单次调用');
} else {
  console.log('NOT FOUND');
}
