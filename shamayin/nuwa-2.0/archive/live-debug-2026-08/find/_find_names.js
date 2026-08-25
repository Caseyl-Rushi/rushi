const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');
for (let i = 0; i < lines.length; i++) {
  const l = lines[i];
  if (l.includes('const names') || l.includes('let names') || l.includes('names =')) {
    console.log((i + 1) + ': ' + l.trim().substring(0, 200));
    // 打印后续几行（数组内容）
    for (let j = i + 1; j < Math.min(i + 8, lines.length); j++) {
      const t = lines[j].trim();
      if (t.startsWith(']') || t.startsWith('//')) break;
      console.log('   ' + (j + 1) + ': ' + t.substring(0, 200));
      if (t.endsWith(']') || t.endsWith('];')) break;
    }
    break;
  }
}
console.log('---roles---');
for (let i = 0; i < lines.length; i++) {
  const l = lines[i];
  if (l.includes('const roles') || l.includes('let roles')) {
    console.log((i + 1) + ': ' + l.trim().substring(0, 300));
    break;
  }
}
console.log('---dr func---');
for (let i = 0; i < lines.length; i++) {
  const l = lines[i];
  if (l.includes('function dr(')) {
    console.log((i + 1) + ': ' + l.trim().substring(0, 300));
    break;
  }
}
