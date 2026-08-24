// 弹出判定改为"锚点格属性驱动"：建筑/店铺可进，道路/空地不可进，NPC 不参与
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const old1 = `    if (sceneMode === 'street' && !overlayMode && currentScale >= 4 && targetScale >= 4) {
      const cc = getCellAtView();
      // 触发目标：中心格优先；中心格无 NPC 时找视口内最近的 NPC 格（放大 4 倍视口只有几格，中心恰好命中概率低）
      let target = (cc && cc.attached?.npc) ? cc : null;
      if (!target) {
        // 视口内最近 NPC 格（距离限制：放大 4 倍视口约 ±2 列 ±1 行——只在视口内找，空地放大不弹）
        const cx = viewX / STEP, cy = viewY / STEP;
        const maxD = 2.5;  // 中心 ±2.5 格内（视口范围内）
        let best = null, bestD = Infinity;
        for (const c of cells) {
          if (c.attached?.npc) {
            const d = (c.space.col - cx) * (c.space.col - cx) + (c.space.row - cy) * (c.space.row - cy);
            if (d <= maxD * maxD && d < bestD) { bestD = d; best = c; }
          }
        }
        target = best;
      }
      if (window.location.search.includes('debug=1')) {
        let npcCount = 0; for (const c of cells) if (c.attached?.npc) npcCount++;
        console.log('[覆盖层] 触发检查: scale=' + currentScale.toFixed(2) + '/' + targetScale.toFixed(2) + ' 中心格=' + (cc ? cc.space.col + ',' + cc.space.row + ' npc=' + (cc.attached?.npc ? cc.attached.npc.name : '无') : 'null') + ' cells=' + cells.length + ' npc格=' + npcCount + ' 命中=' + (target ? target.space.col + ',' + target.space.row : '无'));
      }
      if (target) {
        overlayMode = 'interior'; overlayScale = 1;
        currentScale = 3; targetScale = 3;  // 弹出同时街道回缩到 3（低于触发阈值，退出时不再重复弹）
        overlayCells = [];
        for (let r=0;r<3;r++) for(let c=0;c<3;c++) overlayCells.push({col:c,row:r,item:INTERIOR_ITEMS[r*3+c]});
      }
    }`;
const new1 = `    if (sceneMode === 'street' && !overlayMode && currentScale >= 4 && targetScale >= 4) {
      // 属性驱动（Casey 定调）：放大锚点指向哪就判定哪——建筑/店铺可进，道路/空地不可进，NPC 不参与
      // 锚点格优先（玩家指向哪判定哪）；无锚点（缩放结束）时用中心格
      let anchorCell = null;
      if (zoomAnchor) {
        const acol = Math.floor(zoomAnchor.x / STEP), arow = Math.floor(zoomAnchor.y / STEP);
        anchorCell = cells.find(c => c.space.col === acol && c.space.row === arow) || null;
      }
      const cc = anchorCell || getCellAtView();
      const terr = cc && cc.attached ? cc.attached.terrain : null;
      const enterable = terr === 'building' || terr === 'shop' || terr === 'teahouse';
      if (window.location.search.includes('debug=1')) console.log('[覆盖层] 触发检查: scale=' + currentScale.toFixed(2) + '/' + targetScale.toFixed(2) + ' 锚点格=' + (cc ? cc.space.col + ',' + cc.space.row + ' terrain=' + terr : 'null') + ' 可进入=' + enterable);
      if (enterable) {
        overlayMode = 'interior'; overlayScale = 1;
        currentScale = 3; targetScale = 3;  // 弹出同时街道回缩到 3（低于触发阈值，退出时不再重复弹）
        overlayCells = [];
        for (let r=0;r<3;r++) for(let c=0;c<3;c++) overlayCells.push({col:c,row:r,item:INTERIOR_ITEMS[r*3+c]});
      }
    }`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, new1);
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('属性驱动 OK');
