const fs = require('fs');

// 1. desk 槽位避开窗/门/角（%16 非 0/4/8/15）：20→18, 24→27
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const oldSlots = `    { id: 'desk_0', col: 20, row: 14 }, { id: 'desk_1', col: 22, row: 14 }, { id: 'desk_2', col: 24, row: 14 }`;
const newSlots = `    { id: 'desk_0', col: 18, row: 14 }, { id: 'desk_1', col: 22, row: 14 }, { id: 'desk_2', col: 27, row: 14 }`;
if (s.includes(oldSlots)) {
  s = s.replace(oldSlots, newSlots);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('desk 槽位修复');
} else { console.log('SLOTS NOT FOUND'); }

// 2. diary 测试断言更新
let d = fs.readFileSync('_diary_test.js', 'utf8');
d = d.replace("s.includes('addDiary, addContract };')", "s.includes('addDiary, addContract, getDisplaySlots')");
fs.writeFileSync('_diary_test.js', d);
console.log('diary 断言更新');

// 3. display 测试时序：失信豁免断言移到摆上后
let t = fs.readFileSync('_display_test.js', 'utf8');
t = t.replace(`ok('摆上后持有销账（安置闭环）', br.pd.heldRelics.length === 0);
ok('占用位不可重复摆', br.placeDisplay('corner_0', relic) === null);`,
`ok('摆上后持有销账（安置闭环）', br.pd.heldRelics.length === 0);
ok('摆进房间后从 heldRelics 移除（失信扫描豁免）', br.pd.heldRelics.length === 0);
ok('占用位不可重复摆', br.placeDisplay('corner_0', relic) === null);`);
t = t.replace(`ok('取回后回持有列表', br.pd.heldRelics.length === 1 && br.pd.heldRelics[0].id === 'relic_1');
ok('取空位返回 null', br.takeDisplay('corner_0') === null);

// 2. 失信闭环：摆进房间 = 安置（heldRelics 移除 → scanBreach 不会扫到）
ok('摆进房间后从 heldRelics 移除（失信扫描豁免）', br.pd.heldRelics.length === 0);`,
`ok('取回后回持有列表', br.pd.heldRelics.length === 1 && br.pd.heldRelics[0].id === 'relic_1');
ok('取空位返回 null', br.takeDisplay('corner_0') === null);`);
fs.writeFileSync('_display_test.js', t);
console.log('display 测试时序修正');
