const fs = require('fs');
const p = 'A:/如是AI/shamayin/nuwa-2.0/live/integrated.html';
let s = fs.readFileSync(p, 'utf8');

// 1. Door to street: wallIdx 0→1
s = s.replace(/if \(wallIdx === 0\) \{ sceneMode = 'street';/g, "if (wallIdx === 1) { sceneMode = 'street';");

// 2. Door adsorption: wallIdx 0→1
s = s.replace(/if \(wallIdx === 0 \|\| wallIdx === 2\)/g, "if (wallIdx === 1 || wallIdx === 2)");

// 3. Swap wall colors
s = s.replace(/'#b08968', '#9a8a6a', '#7a9a8a'/g, "'#9a8a6a', '#b08968', '#7a9a8a'");

// 4. Swap edge colors
s = s.replace(/'#7a5e45', '#6a5e3e', '#5a6e6a'/g, "'#6a5e3e', '#7a5e45', '#5a6e6a'");

fs.writeFileSync(p, s, 'utf8');
console.log('OK');
