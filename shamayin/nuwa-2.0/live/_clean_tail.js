const fs = require('fs');
const path = require('path');
const fp = path.resolve('integrated.html');
let s = fs.readFileSync(fp, 'utf8');

// Find the FIRST </html> (proper structure: script → body → html)
const firstHtml = s.indexOf('</html>');
if (firstHtml > 0) {
  // Keep everything up to and including </html>, add a newline
  s = s.slice(0, firstHtml + 7) + '\n';
  console.log(`Trimmed at position ${firstHtml}, file now ${s.length} bytes`);
}

fs.writeFileSync(fp, s, 'utf8');
console.log('Clean complete');
