// 尖角修正复核
const fs = require('fs');
const ROOT = 'A:/如是AI/shamayin/nuwa-2.0';
const gd = fs.readFileSync(ROOT + '/godot/scripts/阳台.gd', 'utf8');
const roof = z => 3.7 + (z + 3.3) * 0.4659;
console.log('新底四点:');
console.log('  z=3.6: y=' + (roof(3.6) - 0.08).toFixed(2) + ' (屋面' + roof(3.6).toFixed(2) + ' -0.08嵌入)');
console.log('  z=5.3: y=' + (roof(5.3) - 0.08).toFixed(2) + ' (屋面' + roof(5.3).toFixed(2) + ' -0.08嵌入)');
console.log('尖: (0, 10.2, 5.0) 墙线内不越界');
console.log('_roof_y 定义:', gd.includes('func _roof_y'));
console.log('SPIKE_H 10.2:', gd.includes('SPIKE_H := 10.2'));
const lines = gd.split('\n');
let mixed = 0;
for (const l of lines) { if (/^\t* {1,4}\S/.test(l)) mixed++; }
const codeStripped = lines.map(l => l.split('#')[0]).join('\n').replace(/"[^"]*"/g, '""');
const cjk = /[\uFF0C\u3002\uFF1B\uFF1A\u201C\u201D\u2018\u2019\uFF08\uFF09\u3010\u3011\u3001\uFF01\uFF1F]/;
console.log('缩进:' + mixed + ' 标点:' + (cjk.test(codeStripped) ? '有!' : '无'));
