const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. 名字池：9 → 48（街坊感 + 有寓意，呼应"五百罗汉"：每个名字是一种活法）──
step('名字池扩充',
  `const names = ['傅养正', '符丽', '符学诗', '魏灵秀', '曹学礼', '齐踏雪', '贾清风', '路安歌', '辛采采'];`,
  `const names = ['傅养正', '符丽', '符学诗', '魏灵秀', '曹学礼', '齐踏雪', '贾清风', '路安歌', '辛采采',
    '沈砚秋', '唐静姝', '宋知远', '顾三娘', '陈守拙', '林晚照', '郑守一', '周慢行', '吴问樵', '徐观澜',
    '孙怀瑾', '马望舒', '朱拾遗', '胡半城', '郭修竹', '何听雨', '高枕流', '罗寄梅', '梁拾穗', '叶知秋',
    '许平川', '秦时月', '尤素心', '苏白芷', '卢照晚', '吕青禾', '蒋云岫', '蔡雪庐', '余望归', '杜若溪',
    '冯一灯', '丁观棋', '石漱玉', '韩五更', '曾小满', '彭晚舟', '雷弄笛', '姜半山', '阮拾光'];`);

// ── 2. 角色池：9 → 20（萤火巷会有的普通活计，不搞奇幻）──
step('角色池扩充',
  `const roles = ['退休老人', '卖花姑娘', '麻将馆老板', '面包店老板', '茶馆老板', '茶馆主人', '图书管理员', '修理工', '护士'];`,
  `const roles = ['退休老人', '卖花姑娘', '麻将馆老板', '面包店老板', '茶馆老板', '茶馆主人', '图书管理员', '修理工', '护士',
    '补鞋匠', '说书人', '花匠', '棋摊老板', '杂货铺老板娘', '理发师傅', '钟表匠', '邮差', '裁缝', '面摊师傅', '代写书信的先生'];`);

// ── 3. spawnNPC：会话内名字去重（最多 48 个不重名 NPC）──
step('名字去重',
  `  let ns = 0;
  function init() {`,
  `  let ns = 0;
  const usedNames = new Set();  // 当前会话已用名字（防止 9 变 48 后仍偶发撞名）
  function pickName(col, row, seq) {
    const n = names.length;
    let idx = Math.floor(dr(col, row + seq * 7, WS + 1) * n);
    for (let tries = 0; tries < n && usedNames.has(names[idx]); tries++) idx = (idx + 1) % n;
    usedNames.add(names[idx]);
    return names[idx];
  }
  function init() {`);

// ── 4. spawnNPC 里用 pickName ──
step('生成用去重名',
  `      id: 'npc_' + seq, name: names[Math.floor(dr(col, row + seq * 7, WS + 1) * names.length)],`,
  `      id: 'npc_' + seq, name: pickName(col, row, seq),`);

for (const st of steps) {
  if (s.includes(st.oldText)) {
    s = s.replace(st.oldText, st.newText);
    done.push('✅ ' + st.name);
  } else {
    console.log('❌ FAIL: ' + st.name);
    const idx = s.indexOf(st.oldText.substring(0, 30));
    console.log('   prefix found at:', idx >= 0 ? idx : 'no');
    process.exit(1);
  }
}
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
done.forEach(d => console.log(d));
console.log('ALL OK (' + done.length + ')');
