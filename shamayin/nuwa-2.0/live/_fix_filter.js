const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8');

// Fix: restore the filter.add condition that was accidentally removed
const patterns = [
  // CRLF version
  ["      }\r\n      // 添加滤镜层：{ id, color, scene }——重复 id 覆盖，不重复添加\r\n      const f = p.payload || {};",
   "      }\r\n      if (p.channel === 'filter.add') {\r\n        // 添加滤镜层：{ id, color, scene }——重复 id 覆盖，不重复添加\r\n        const f = p.payload || {};"],
  // LF version
  ["      }\n      // 添加滤镜层：{ id, color, scene }——重复 id 覆盖，不重复添加\n      const f = p.payload || {};",
   "      }\n      if (p.channel === 'filter.add') {\n        // 添加滤镜层：{ id, color, scene }——重复 id 覆盖，不重复添加\n        const f = p.payload || {};"]
];

for (const [oldText, newText] of patterns) {
  if (s.includes(oldText)) {
    s = s.replace(oldText, newText);
    fs.writeFileSync('integrated.html', s);
    console.log('FIXED');
    process.exit(0);
  }
}
console.log('NOT FOUND');
