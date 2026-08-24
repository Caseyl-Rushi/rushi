// 萤火巷限长：第二段结束（col 216）收尾——卷终留白镜像卷首（呼吸边 + 提示）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// 1. 顶层常量：卷终列（2 段 × 108）
const old1 = `const STREET_LEADING_MARGIN = 4;  // 画卷右侧留白格数（卷首说明区）——顶层定义：阵元与浮光共用`;
const new1 = `const STREET_LEADING_MARGIN = 4;  // 画卷两侧留白格数（卷首/卷终说明区）——顶层定义：阵元与浮光共用
const STREET_END_COL = 216;  // 萤火巷限长：第二段结束（2 × 108）——卷终收尾（暂时，Casey 决定）`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, new1);

// 2. clampCamera 街道横向：卷首 + 卷终双向 clamp（三态）
const old2 = `      // 横向：展开方向（向右滑）无限自由；回看方向（向左滑）到留白尽头（地标中心 - 4 格留白）
      // 卷轴意象：地标右侧是留白（将来放卷首说明）——留白有限，画卷外不能去
      // xMode 三态：拖拽弹性 / 松手硬锁 / 缩放聚焦自由（锚点不失效）
      const minX = 0.5 * STEP - STREET_LEADING_MARGIN * STEP;
      if (xMode === 'elastic') {
        if (viewX < minX) viewX = elasticClamp(viewX, minX, Infinity);
      } else if (xMode === 'lock') {
        if (viewX < minX) viewX = minX;
      }
      // 'free'（默认）：横向不处理
    }`;
const new2 = `      // 横向：卷首（地标中心 - 留白）到卷终（第二段结束 + 留白）——画卷有边界（限长）
      // 卷轴意象：两侧留白是卷首/卷终说明区（落笔处）——留白有限，画卷外不能去
      // xMode 三态：拖拽弹性 / 松手硬锁 / 缩放聚焦自由（锚点不失效）
      const minX = 0.5 * STEP - STREET_LEADING_MARGIN * STEP;
      const maxX = (STREET_END_COL + 0.5) * STEP + STREET_LEADING_MARGIN * STEP;
      if (xMode === 'elastic') {
        if (viewX < minX) viewX = elasticClamp(viewX, minX, Infinity);
        if (viewX > maxX) viewX = elasticClamp(viewX, -Infinity, maxX);
      } else if (xMode === 'lock') {
        if (viewX < minX) viewX = minX;
        if (viewX > maxX) viewX = maxX;
      }
      // 'free'（默认）：横向不处理
    }`;
if (!s.includes(old2)) { console.log('FAIL 2'); process.exit(1); }
s = s.replace(old2, new2);

// 3. terrainFor：卷终呼吸边（col > 216+4 → edge）
const old3 = `    if (col < 0) return 'edge';  // 卷轴右端呼吸边：地标（col 0）右侧 4 格起`;
const new3 = `    if (col < 0) return 'edge';  // 卷首呼吸边：地标（col 0）右侧 4 格起
    if (col > STREET_END_COL + STREET_LEADING_MARGIN) return 'edge';  // 卷终呼吸边：第二段结束（col 216）后 4 格止——画卷有边界`;
if (!s.includes(old3)) { console.log('FAIL 3'); process.exit(1); }
s = s.replace(old3, new3);

// 4. 卷终提示（edge 分支镜像"卷 首"）
const old4 = `        // 卷首提示：留白中央列 + 当前中心行——极淡文字（消除"画面没加载出来"的误解）
        // 将来留白放卷首说明时替换此文字
        if (cell.space.col === -2 && cell.space.row === Math.round(viewY / STEP)) {
          ctx.globalAlpha = 0.16;
          ctx.fillStyle = '#c8b898';
          ctx.font = Math.max(12, sCELL * 0.3) + 'px serif';
          ctx.textAlign = 'center';
          ctx.fillText('卷 首', x, y + sCELL * 0.08);
          ctx.globalAlpha = 1;
        }`;
const new4 = `        // 卷首/卷终提示：留白中央列 + 当前中心行——极淡文字（消除"画面没加载出来"的误解）
        // 将来留白放说明内容时替换此文字
        const isEndCol = cell.space.col === STREET_END_COL + 2;
        if ((cell.space.col === -2 || isEndCol) && cell.space.row === Math.round(viewY / STEP)) {
          ctx.globalAlpha = 0.16;
          ctx.fillStyle = '#c8b898';
          ctx.font = Math.max(12, sCELL * 0.3) + 'px serif';
          ctx.textAlign = 'center';
          ctx.fillText(isEndCol ? '落 笔' : '卷 首', x, y + sCELL * 0.08);
          ctx.globalAlpha = 1;
        }`;
if (!s.includes(old4)) { console.log('FAIL 4'); process.exit(1); }
s = s.replace(old4, new4);

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('限长收尾 OK');
