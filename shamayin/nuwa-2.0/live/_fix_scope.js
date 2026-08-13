const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// 1. FG.eavesClick：返回物品名而非索引
const old1 = "          if (hit(px + 16 + c * (cw + 16), py + 56 + r2 * 52, cw, chh)) return 'select:' + i;";
const new1 = "          if (hit(px + 16 + c * (cw + 16), py + 56 + r2 * 52, cw, chh)) return i < EAVES_ITEMS.length ? 'select:' + EAVES_ITEMS[i] : 'select:' + items[i];";
if (s.includes(old1)) {
  s = s.replace(old1, new1);
  console.log('eavesClick returns name');
} else {
  console.log('P1 NOT FOUND');
}

// 2. P.click：直接用返回的名字，不再引用 EAVES_ITEMS
const old2 = "          if (act.startsWith('select:')) {\n            const idx = parseInt(act.split(':')[1], 10);\n            const held = (BR.getHeldRelics ? BR.getHeldRelics() : []);\n            const name = idx < EAVES_ITEMS.length ? EAVES_ITEMS[idx] : held[idx - EAVES_ITEMS.length].name;\n            FG.eavesSetMode('place_note', name);\n            return;\n          }";
const new2 = "          if (act.startsWith('select:')) {\n            FG.eavesSetMode('place_note', act.substring(7));\n            return;\n          }";
if (s.includes(old2)) {
  s = s.replace(old2, new2);
  console.log('P.click uses name directly');
} else {
  console.log('P2 NOT FOUND');
}

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('DONE');
