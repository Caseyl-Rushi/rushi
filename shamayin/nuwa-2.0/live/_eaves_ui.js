// 檐下·物候 第2块：放置面板 UI + 信物逻辑（分步执行，每步验证）
const fs = require('fs');
const P = 'integrated.html';
let s = fs.readFileSync(P, 'utf8');
// 统一换行为 \n 便于多行匹配，写回时恢复 \r\n
s = s.replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText, must = true) {
  steps.push({ name, oldText, newText, must });
}

// ── 1. CL 加 getTick（游戏 tick 总数，供冷却/失信计算）──
step('CL.getTick',
  "  function dayStr() { return '第' + yy + '年·' + SEASON_NAMES[season] + '·第' + dd + '天'; }",
  "  function dayStr() { return '第' + yy + '年·' + SEASON_NAMES[season] + '·第' + dd + '天'; }\n" +
  "  // 游戏 tick 总数：一季 28 天 × 96 ticks/天。冷却/失信全部用游戏时间计算\n" +
  "  function getTick() { return ((yy - 1) * 4 + season) * (DAYS_PER_SEASON * TICKS_PER_DAY) + (dd - 1) * TICKS_PER_DAY + hh * 4 + Math.floor(mm / 15); }");

// ── 2. FG eavesPanel 状态扩展 ──
step('FG.state',
  "  let eavesPanel = null;",
  "  // 檐下格面板：{ key, state, relic, mode } mode: 'view'|'place_select'|'place_note'\n" +
  "  let eavesPanel = null, eavesSelItem = null, eavesNote = '';\n" +
  "  const EAVES_ITEMS = ['一把旧钥匙', '一个布包', '一把纸伞', '一把木梳', '一只陶碗', '一盏小灯笼'];\n" +
  "  // 面板几何（与渲染共用，点击命中同一套坐标）\n" +
  "  function eavesRect() { const dpr = window.devicePixelRatio || 1; const vw = cv.width / dpr, vh = cv.height / dpr; const pw = Math.min(vw * 0.7, 420); let ph = 140; const m = eavesPanel ? eavesPanel.mode : 'view'; if (m === 'place_select') ph = 200; else if (m === 'place_note') ph = 160; else if (eavesPanel && eavesPanel.state === 'occupied') ph = 176; return { pw, ph, px: vw / 2 - pw / 2, py: vh * 0.3 }; }");

// ── 3. FG eaves.interact 响应：保留/重置 mode ──
step('FG.response',
  "      if (p.channel === 'eaves.interact' && p.type === 'response') {\n        eavesPanel = p.payload;  // { key, state, relic }\n        render();\n        return;\n      }",
  "      if (p.channel === 'eaves.interact' && p.type === 'response') {\n" +
  "        const wasNote = eavesPanel && eavesPanel.mode === 'place_note';\n" +
  "        eavesPanel = { ...p.payload, mode: wasNote ? 'view' : (eavesPanel ? eavesPanel.mode : 'view') };\n" +
  "        if (wasNote) { eavesSelItem = null; eavesNote = ''; }\n" +
  "        render();\n        return;\n      }");

// ── 4. FG 面板渲染升级 ──
step('FG.renderPanel',
  "    // 檐下格面板：点击檐下格后显示\n    if (eavesPanel) {\n      const pw = Math.min(vw*0.7, 420), ph = 140, px = vw/2 - pw/2, py = vh*0.3;\n      ctx.fillStyle = 'rgba(18,22,14,0.95)'; round(ctx, px, py, pw, ph, 12); ctx.fill();\n      ctx.strokeStyle = '#8aba8a'; ctx.lineWidth = 1.5; ctx.stroke();\n      ctx.fillStyle = '#8aba8a'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';\n      ctx.fillText('檐下 · 物候', px+16, py+12);\n      if (eavesPanel.state === 'occupied' && eavesPanel.relic) {\n        const r = eavesPanel.relic;\n        ctx.fillStyle = '#c4c0b2'; ctx.font = '13px sans-serif';\n        ctx.fillText(r.name || '一件信物', px+16, py+42, pw-32);\n        ctx.fillStyle = '#8a8a6a'; ctx.font = '11px sans-serif';\n        ctx.fillText('来自 ' + (r.from || '？') + ' · ' + (r.placedAt || ''), px+16, py+64, pw-32);\n        if (r.note) { ctx.fillStyle = '#a0a080'; ctx.font = '12px sans-serif'; ctx.fillText('「' + r.note + '」', px+16, py+86, pw-32); }\n        ctx.fillStyle = '#8a8a6a'; ctx.font = '10px sans-serif';\n        ctx.fillText('点击此处可查看 · 再次点击关闭', px+16, py+116);\n      } else if (eavesPanel.state === 'cooling') {\n        ctx.fillStyle = '#8a8a6a'; ctx.font = '13px sans-serif';\n        ctx.fillText('檐下还在歇息（冷却中）……', px+16, py+52);\n      } else {\n        ctx.fillStyle = '#8a8a6a'; ctx.font = '13px sans-serif';\n        ctx.fillText('此处空着。可以放下一件信物。', px+16, py+52);\n      }\n    }",
  "    // 檐下格面板：点击檐下格后显示（空→放下 / 占用→查看·取走 / 放置三步）\n    if (eavesPanel) {\n      const R = eavesRect(); const px = R.px, py = R.py, pw = R.pw, ph = R.ph;\n      ctx.fillStyle = 'rgba(18,22,14,0.95)'; round(ctx, px, py, pw, ph, 12); ctx.fill();\n      ctx.strokeStyle = '#8aba8a'; ctx.lineWidth = 1.5; ctx.stroke();\n      ctx.fillStyle = '#8aba8a'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';\n      ctx.fillText('檐下 · 物候', px+16, py+12);\n      const btn = (bx, by, bw, bh, label, on) => { ctx.fillStyle = on ? 'rgba(138,186,138,0.16)' : 'rgba(60,60,44,0.9)'; round(ctx, bx, by, bw, bh, 8); ctx.fill(); ctx.strokeStyle = on ? '#8aba8a' : '#5a5a44'; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = on ? '#b8dcb8' : '#8a8a6a'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, bx + bw / 2, by + bh / 2); };\n      if (eavesPanel.state === 'occupied' && eavesPanel.relic) {\n        const r = eavesPanel.relic;\n        ctx.fillStyle = '#c4c0b2'; ctx.font = '13px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';\n        ctx.fillText(r.name || '一件信物', px+16, py+42, pw-32);\n        ctx.fillStyle = '#8a8a6a'; ctx.font = '11px sans-serif';\n        ctx.fillText('来自 ' + (r.from || '？') + ' · ' + (r.placedAt || ''), px+16, py+64, pw-32);\n        if (r.note) { ctx.fillStyle = '#a0a080'; ctx.font = '12px sans-serif'; ctx.fillText('「' + r.note + '」', px+16, py+86, pw-32); }\n        if (eavesPanel.mode === 'view') {\n          btn(px+16, py+130, 92, 34, '查看', false);\n          btn(px+122, py+130, 92, 34, '取走', true);\n        } else if (eavesPanel.mode === 'place_note') {\n          ctx.fillStyle = '#a0a080'; ctx.font = '12px sans-serif'; ctx.textAlign = 'left';\n          ctx.fillText('写一句话（回车确认）', px+16, py+130);\n        }\n      } else if (eavesPanel.state === 'cooling') {\n        ctx.fillStyle = '#8a8a6a'; ctx.font = '13px sans-serif'; ctx.textAlign = 'left';\n        ctx.fillText('檐下还在歇息（冷却中）……', px+16, py+52);\n      } else {\n        // 空态：三种模式\n        if (eavesPanel.mode === 'place_select') {\n          ctx.fillStyle = '#8a8a6a'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left';\n          ctx.fillText('放下一件东西。它会被后来的人看见。', px+16, py+38);\n          const cols = 2, cw = (pw - 48) / 2, chh = 44;\n          for (let i = 0; i < EAVES_ITEMS.length; i++) {\n            const c = i % cols, r2 = Math.floor(i / cols);\n            btn(px + 16 + c * (cw + 16), py + 56 + r2 * 52, cw, chh, EAVES_ITEMS[i], false);\n          }\n          const held = (BR.getHeldRelics ? BR.getHeldRelics() : []);\n          for (let i = 0; i < held.length; i++) {\n            const c = (EAVES_ITEMS.length + i) % cols, r2 = Math.floor((EAVES_ITEMS.length + i) / cols);\n            if (r2 > 2) break;\n            btn(px + 16 + c * (cw + 16), py + 56 + r2 * 52, cw, chh, '安置·' + held[i].name, true);\n          }\n        } else if (eavesPanel.mode === 'place_note') {\n          ctx.fillStyle = '#c4c0b2'; ctx.font = '13px sans-serif'; ctx.textAlign = 'left';\n          ctx.fillText((eavesSelItem || '一件信物'), px+16, py+38);\n          ctx.fillStyle = '#8a8a6a'; ctx.font = '11px sans-serif';\n          ctx.fillText('写一句话（回车确认 · ESC 取消）', px+16, py+58);\n          ctx.fillStyle = '#d4c8a8'; ctx.font = '13px sans-serif';\n          ctx.fillText((eavesNote || '……') + (eavesNote.length < 40 ? '▍' : ''), px+16, py+82, pw-32);\n        } else {\n          ctx.fillStyle = '#8a8a6a'; ctx.font = '13px sans-serif'; ctx.textAlign = 'left';\n          ctx.fillText('此处空着。可以放下一件信物。', px+16, py+44);\n          btn(px+16, py+74, 120, 36, '放下信物', false);\n        }\n      }\n    }");

// ── 5. FG eavesClick 命中检测 + 辅助方法 ──
step('FG.hit',
  "  function getCell(ex, ey) {",
  "  // 檐下面板点击命中：返回动作字符串，未命中返回 null\n" +
  "  function eavesClick(ex, ey) {\n" +
  "    if (!eavesPanel) return null;\n" +
  "    const R = eavesRect(); const px = R.px, py = R.py, pw = R.pw, ph = R.ph;\n" +
  "    if (ex < px || ex > px + pw || ey < py || ey > py + ph) return 'outside';\n" +
  "    const hit = (bx, by, bw, bh) => ex >= bx && ex <= bx + bw && ey >= by && ey <= by + bh;\n" +
  "    if (eavesPanel.state === 'occupied') {\n" +
  "      if (eavesPanel.mode === 'view' && hit(px+16, py+130, 92, 34)) return 'view';\n" +
  "      if (eavesPanel.mode === 'view' && hit(px+122, py+130, 92, 34)) return 'take';\n" +
  "      return null;\n" +
  "    }\n" +
  "    if (eavesPanel.state === 'empty') {\n" +
  "      if (eavesPanel.mode === 'view') { if (hit(px+16, py+74, 120, 36)) return 'place'; return null; }\n" +
  "      if (eavesPanel.mode === 'place_select') {\n" +
  "        const cols = 2, cw = (pw - 48) / 2, chh = 44;\n" +
  "        const items = EAVES_ITEMS.concat((BR.getHeldRelics ? BR.getHeldRelics() : []).map(h => '安置·' + h.name));\n" +
  "        for (let i = 0; i < items.length; i++) {\n" +
  "          const c = i % cols, r2 = Math.floor(i / cols); if (r2 > 2) break;\n" +
  "          if (hit(px + 16 + c * (cw + 16), py + 56 + r2 * 52, cw, chh)) return 'select:' + i;\n" +
  "        }\n" +
  "      }\n" +
  "    }\n" +
  "    return null;\n" +
  "  }\n" +
  "  function eavesSetMode(mode, selItem) { if (!eavesPanel) return; eavesPanel.mode = mode; if (selItem) eavesSelItem = selItem; if (mode === 'view') { eavesSelItem = null; eavesNote = ''; } render(); }\n" +
  "  function eavesType(ch) { if (eavesNote.length < 40) { eavesNote += ch; render(); } }\n" +
  "  function eavesBackspace() { eavesNote = eavesNote.slice(0, -1); render(); }\n" +
  "  function getEavesPanel() { return eavesPanel; }\n" +
  "  function getEavesNote() { return eavesNote; }\n" +
  "  function getEavesSel() { return eavesSelItem; }\n" +
  "\n" +
  "  function getCell(ex, ey) {");

// ── 6. FG 导出 ──
step('FG.export',
  "  return { init, render, getCell, requestViewport, cellCount: () => cells.length, CELL: () => CELL, GAP: () => GAP, closeEavesPanel: () => { eavesPanel = null; render(); },",
  "  return { init, render, getCell, requestViewport, cellCount: () => cells.length, CELL: () => CELL, GAP: () => GAP, closeEavesPanel: () => { eavesPanel = null; render(); },\n" +
  "    eavesClick, eavesSetMode, eavesType, eavesBackspace, getEavesPanel, getEavesNote, getEavesSel,");

// ── 7. 皮肤 click handler：面板命中优先 ──
step('P.click',
  "      const cell = FG.getCell(e.clientX - rect.left, e.clientY - rect.top);\n      if (cell) {\n        // 檐下格：进入物候交互（再次点击刷新/关闭）\n        if (cell.attached && cell.attached.terrain === 'eaves') {\n          T.send({ type: 'query', from: '皮肤', to: '丹元', channel: 'eaves.interact', payload: { cell } });\n          return;\n        }\n        // 非檐下格：关闭面板后正常交互\n        if (FG.closeEavesPanel) FG.closeEavesPanel();",
  "      // 檐下面板打开时：面板内点击命中按钮，面板外点击关闭\n      if (FG.getEavesPanel && FG.getEavesPanel()) {\n        const act = FG.eavesClick(e.clientX - rect.left, e.clientY - rect.top);\n        if (act && act !== 'outside') {\n          const panel = FG.getEavesPanel();\n          if (act === 'place') { FG.eavesSetMode('place_select'); return; }\n          if (act === 'view') { T.send({ type: 'command', from: '皮肤', to: '丹元', channel: 'eaves.view', payload: { key: panel.key } }); return; }\n          if (act === 'take') { T.send({ type: 'command', from: '皮肤', to: '丹元', channel: 'eaves.take', payload: { key: panel.key } }); return; }\n          if (act.startsWith('select:')) {\n            const idx = parseInt(act.split(':')[1], 10);\n            const held = (BR.getHeldRelics ? BR.getHeldRelics() : []);\n            const name = idx < EAVES_ITEMS.length ? EAVES_ITEMS[idx] : held[idx - EAVES_ITEMS.length].name;\n            FG.eavesSetMode('place_note', name);\n            return;\n          }\n          return;\n        }\n        FG.closeEavesPanel();\n        return;\n      }\n      const cell = FG.getCell(e.clientX - rect.left, e.clientY - rect.top);\n      if (cell) {\n        // 檐下格：进入物候交互（再次点击刷新/关闭）\n        if (cell.attached && cell.attached.terrain === 'eaves') {\n          T.send({ type: 'query', from: '皮肤', to: '丹元', channel: 'eaves.interact', payload: { cell } });\n          return;\n        }\n        // 非檐下格：关闭面板后正常交互\n        if (FG.closeEavesPanel) FG.closeEavesPanel();");

// ── 8. 皮肤 keydown：place_note 输入 + ESC ──
step('P.keydown',
  "    window.addEventListener('keydown', e => { if (e.key === 'Escape' && FG.overlayMode) { FG.overlayMode = null; FG.overlayCells = []; FG.overlayScale = 1; FG.render(); } });",
  "    let composing = false;\n" +
  "    window.addEventListener('compositionstart', () => { composing = true; });\n" +
  "    window.addEventListener('compositionend', e => { composing = false; if (FG.getEavesPanel && FG.getEavesPanel() && FG.getEavesPanel().mode === 'place_note' && e.data) FG.eavesType(e.data); });\n" +
  "    window.addEventListener('keydown', e => {\n" +
  "      if (e.key === 'Escape') {\n" +
  "        if (FG.getEavesPanel && FG.getEavesPanel()) { FG.eavesSetMode('view'); return; }\n" +
  "        if (FG.overlayMode) { FG.overlayMode = null; FG.overlayCells = []; FG.overlayScale = 1; FG.render(); }\n" +
  "        return;\n" +
  "      }\n" +
  "      if (composing) return;\n" +
  "      const ep = FG.getEavesPanel && FG.getEavesPanel();\n" +
  "      if (ep && ep.mode === 'place_note') {\n" +
  "        e.preventDefault();\n" +
  "        if (e.key === 'Enter') {\n" +
  "          const name = FG.getEavesSel(), note = FG.getEavesNote();\n" +
  "          T.send({ type: 'command', from: '皮肤', to: '丹元', channel: 'eaves.place', payload: { key: ep.key, name, note } });\n" +
  "        } else if (e.key === 'Backspace') { FG.eavesBackspace(); }\n" +
  "        else if (e.key.length === 1) { FG.eavesType(e.key); }\n" +
  "      }\n" +
  "    });");

// ── 9. 丹元：eaves.place / eaves.view / eaves.take ──
step('D.channels',
  "    T.register('丹元', ['grid.inject', 'player.interact', 'npc.dialogue', 'memory.query', 'terrain.injected', 'time.tick', 'viewport.changed', 'time.pulse', 'echo.observe', 'eaves.interact'], p => {\n      // 檐下格交互：查询状态（空/冷却/有信物）",
  "    T.register('丹元', ['grid.inject', 'player.interact', 'npc.dialogue', 'memory.query', 'terrain.injected', 'time.tick', 'viewport.changed', 'time.pulse', 'echo.observe', 'eaves.interact', 'eaves.place', 'eaves.view', 'eaves.take'], p => {\n" +
  "      // 檐下·物候：放置信物（信 +2；安置持有的信物则销账）\n" +
  "      if (p.channel === 'eaves.place') {\n" +
  "        const key = p.payload?.key, name = p.payload?.name, note = p.payload?.note || '';\n" +
  "        if (!key || !name) return;\n" +
  "        const relic = BR.placeRelic(key, { name, note });\n" +
  "        if (relic) {\n" +
  "          T.send({ type: 'event', from: '丹元', to: '呼吸', channel: 'echo.observe', payload: { action: '信·檐下放下一件信物', delta: +2 } });\n" +
  "          const e = BR.getEaves(key) || { state: 'empty', relic: null, cooldownUntil: null };\n" +
  "          T.send({ type: 'response', from: '丹元', to: p.from, channel: 'eaves.interact', payload: { key, state: e.state, relic: e.relic } });\n" +
  "        }\n" +
  "        return;\n" +
  "      }\n" +
  "      // 檐下·物候：查看信物（礼 +1，只看一次）\n" +
  "      if (p.channel === 'eaves.view') {\n" +
  "        const key = p.payload?.key; if (!key) return;\n" +
  "        const r = BR.markViewed(key);\n" +
  "        if (r === 'new') T.send({ type: 'event', from: '丹元', to: '呼吸', channel: 'echo.observe', payload: { action: '礼·驻足看了一件信物', delta: +1 } });\n" +
  "        const e = BR.getEaves(key) || { state: 'empty', relic: null, cooldownUntil: null };\n" +
  "        T.send({ type: 'response', from: '丹元', to: p.from, channel: 'eaves.interact', payload: { key, state: e.state, relic: e.relic } });\n" +
  "        return;\n" +
  "      }\n" +
  "      // 檐下·物候：取走信物（义 +2；拿回自己的东西不算）\n" +
  "      if (p.channel === 'eaves.take') {\n" +
  "        const key = p.payload?.key; if (!key) return;\n" +
  "        const res = BR.takeRelic(key);\n" +
  "        if (res && !res.self) T.send({ type: 'event', from: '丹元', to: '呼吸', channel: 'echo.observe', payload: { action: '义·接住一件信物', delta: +2 } });\n" +
  "        const e = BR.getEaves(key) || { state: 'empty', relic: null, cooldownUntil: null };\n" +
  "        T.send({ type: 'response', from: '丹元', to: p.from, channel: 'eaves.interact', payload: { key, state: e.state, relic: e.relic } });\n" +
  "        return;\n" +
  "      }\n" +
  "      // 檐下格交互：查询状态（空/冷却/有信物）");

// ── 10. BR：信物核心逻辑（placeRelic/markViewed/takeRelic/持有列表/失信扫描）──
step('BR.logic',
  "  // 檐下格：读/写信物（key = 'col_row'）\n  function getEaves(key) { return playerData ? (playerData.eaves[key] || null) : null; }\n  function setEaves(key, data) { if (!playerData) return; playerData.eaves[key] = data; saveGameData(); }\n  function getRelic(key) { const e = getEaves(key); return e ? (e.relic || null) : null; }",
  "  // 檐下格：读/写信物（key = 'col_row'）\n  function getEaves(key) { return playerData ? (playerData.eaves[key] || null) : null; }\n  function setEaves(key, data) { if (!playerData) return; playerData.eaves[key] = data; saveGameData(); }\n  function getRelic(key) { const e = getEaves(key); return e ? (e.relic || null) : null; }\n" +
  "  function getPlayerName() { return (playerData && playerData.name) || '旅人'; }\n" +
  "  function getHeldRelics() { return (playerData && playerData.heldRelics) || []; }\n" +
  "  // 放置信物：占用格 → occupied；season/heatAtPlace 记录放置时世界状态\n" +
  "  function placeRelic(key, { name, note }) {\n" +
  "    const e = getEaves(key);\n" +
  "    if (!e || e.state !== 'empty') return null;\n" +
  "    const now = CL.getTick();\n" +
  "    const col = parseInt(key.split('_')[0], 10);\n" +
  "    const segIdx = Math.floor(col / 108);\n" +
  "    const relic = {\n" +
  "      id: 'relic_' + Date.now(),\n" +
  "      name, note,\n" +
  "      from: getPlayerName(),\n" +
  "      placedAt: '萤火巷·第' + (segIdx + 1) + '段·檐下',\n" +
  "      placedTime: now,\n" +
  "      takenBy: null, takenTime: null,\n" +
  "      season: CL.now().season,\n" +
  "      heatAtPlace: getHeat(),\n" +
  "      lastViewer: null, viewedAt: null\n" +
  "    };\n" +
  "    // 若放置的是持有的信物（安置）：从持有列表销账，失信时钟解除\n" +
  "    if (playerData.heldRelics) {\n" +
  "      const i = playerData.heldRelics.findIndex(h => h.name === name && h.takenTime);\n" +
  "      if (i >= 0) { const h = playerData.heldRelics[i]; relic.id = h.id; relic.from = h.from; relic.placedAt = h.placedAt; playerData.heldRelics.splice(i, 1); }\n" +
  "    }\n" +
  "    setEaves(key, { state: 'occupied', relic, cooldownUntil: null });\n" +
  "    return relic;\n" +
  "  }\n" +
  "  // 查看信物：记录最后查看者（礼 ±1 判定依据），只看一次\n" +
  "  function markViewed(key) {\n" +
  "    const e = getEaves(key);\n" +
  "    if (!e || e.state !== 'occupied' || !e.relic) return null;\n" +
  "    const me = getPlayerName();\n" +
  "    if (e.relic.lastViewer !== me) {\n" +
  "      e.relic.lastViewer = me; e.relic.viewedAt = CL.getTick();\n" +
  "      setEaves(key, e);\n" +
  "      return 'new';\n" +
  "    }\n" +
  "    return 'seen';\n" +
  "  }\n" +
  "  // 取走信物：拿回自己的东西 = 收回（不算义）；拿走别人的 = 持有，开始失信时钟\n" +
  "  function takeRelic(key) {\n" +
  "    const e = getEaves(key);\n" +
  "    if (!e || e.state !== 'occupied' || !e.relic) return null;\n" +
  "    const relic = e.relic, me = getPlayerName(), now = CL.getTick();\n" +
  "    if (relic.from === me) {\n" +
  "      setEaves(key, { state: 'cooling', relic: null, cooldownUntil: now + 48 });\n" +
  "      return { self: true };\n" +
  "    }\n" +
  "    relic.takenBy = me; relic.takenTime = now;\n" +
  "    setEaves(key, { state: 'cooling', relic: null, cooldownUntil: now + 48 });\n" +
  "    if (!playerData.heldRelics) playerData.heldRelics = [];\n" +
  "    playerData.heldRelics.push(relic);\n" +
  "    saveGameData();\n" +
  "    return { self: false };\n" +
  "  }\n" +
  "  // 失信扫描（登录时）：持有他人信物超过 24 游戏小时未安置 → 信 -3，只记一次\n" +
  "  function scanBreach() {\n" +
  "    if (!playerData || !playerData.heldRelics || playerData.heldRelics.length === 0) return;\n" +
  "    const now = CL.getTick();\n" +
  "    for (const h of playerData.heldRelics) {\n" +
  "      if (h.takenTime && (now - h.takenTime) > 96 && !h.breachNotified) {\n" +
  "        h.breachNotified = true;\n" +
  "        adjustHeat(-3, '信·失信：接住的东西没有安置（超过一天）');\n" +
  "        T.send({ type: 'event', from: '呼吸', to: '丹元', channel: 'echo.broadcast', payload: { action: '信·失信', delta: -3 } });\n" +
  "      }\n" +
  "    }\n" +
  "    saveGameData();\n" +
  "  }");

// ── 11. BR initEmpty 加 heldRelics ──
step('BR.empty',
  "      eaves: {},            // 檐下格状态：{ 'col_row': { state:'empty'|'cooling'|'occupied', relic:null|{...}, cooldownUntil:null|tick } }",
  "      eaves: {},            // 檐下格状态：{ 'col_row': { state:'empty'|'cooling'|'occupied', relic:null|{...}, cooldownUntil:null|tick } }\n" +
  "      heldRelics: [],       // 持有的信物（取走但未安置）：失信时钟在跑\n" +
  "      name: '旅人',          // 玩家名（原型占位）");

// ── 12. BR 导出 + init 末尾调 scanBreach ──
step('BR.export',
  "  return { init, getMemories, getPlayerData, getHeat, adjustHeat, getEaves, setEaves, getRelic };",
  "  return { init, getMemories, getPlayerData, getHeat, adjustHeat, getEaves, setEaves, getRelic, getPlayerName, getHeldRelics, placeRelic, markViewed, takeRelic, scanBreach };");

// ── 执行 ──
for (const st of steps) {
  if (s.includes(st.oldText)) {
    s = s.replace(st.oldText, st.newText);
    done.push('✅ ' + st.name);
  } else if (st.must) {
    console.log('❌ FAIL: ' + st.name + ' — oldText not found');
    const idx = s.indexOf(st.oldText.substring(0, 40));
    console.log('   nearby:', idx >= 0 ? 'found prefix at ' + idx : 'prefix not found either');
    process.exit(1);
  }
}
fs.writeFileSync(P, s.replace(/\n/g, '\r\n'));
done.forEach(d => console.log(d));
console.log('ALL STEPS OK (' + done.length + ')');
