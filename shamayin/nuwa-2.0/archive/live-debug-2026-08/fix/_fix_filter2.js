const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8');

const oldText = "      }\r\n        // 添加滤镜层：{ id, color, scene }——重复 id 覆盖，不重复添加";
const newText = "      }\r\n      if (p.channel === 'filter.add') {\r\n        // 添加滤镜层：{ id, color, scene }——重复 id 覆盖，不重复添加";

if (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  fs.writeFileSync('integrated.html', s);
  console.log('FIXED');
} else {
  console.log('NOT FOUND - trying LF');
  const oldLF = oldText.replace(/\r\n/g, '\n');
  const newLF = newText.replace(/\r\n/g, '\n');
  if (s.includes(oldLF)) {
    s = s.replace(oldLF, newLF);
    fs.writeFileSync('integrated.html', s);
    console.log('FIXED (LF)');
  } else {
    console.log('STILL NOT FOUND');
  }
}
