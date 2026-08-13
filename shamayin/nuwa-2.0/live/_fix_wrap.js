const fs = require('fs');
const p = 'A:/如是AI/shamayin/nuwa-2.0/live/integrated.html';
let s = fs.readFileSync(p, 'utf8');

// Insert wrap rendering after the main cells.forEach closing
// Find: the unique kindness rendering and `});` that closes forEach
const anchor = "ctx.beginPath(); ctx.arc(x, y - sCELL * 0.3, sCELL * 0.25, 0, Math.PI * 2); ctx.fill();\n      }\n    });\n    // 建筑内部覆盖层";

const wrapCode = "ctx.beginPath(); ctx.arc(x, y - sCELL * 0.3, sCELL * 0.25, 0, Math.PI * 2); ctx.fill();\n      }\n    });\n    // 阳台无缝环形：左右各复制一份格子\n    if (sceneMode === 'balcony') {\n      const wrapW = BALCONY_COLS * STEP;\n      cells.forEach((cell) => {\n        const px = cell.space.col * STEP + STEP/2;\n        const py = cell.space.row * STEP + STEP/2;\n        const yr = (py - viewY) * visualScale + vh/2 - Math.min(40, vh*0.05);\n        const xr = (px + wrapW - viewX) * visualScale + vw/2;\n        const xl = (px - wrapW - viewX) * visualScale + vw/2;\n        if (xr > -sCELL && xr < vw + sCELL) renderBalconyCell(cell, xr, yr);\n        if (xl > -sCELL && xl < vw + sCELL) renderBalconyCell(cell, xl, yr);\n      });\n    }\n    // 建筑内部覆盖层";

s = s.replace(anchor, wrapCode);
fs.writeFileSync(p, s, 'utf8');
console.log('OK');
