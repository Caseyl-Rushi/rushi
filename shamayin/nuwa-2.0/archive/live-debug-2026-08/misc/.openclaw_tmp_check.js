
// 鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺?
// 閫氳、 路 寰幆
// 鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺?
const T = (() => {
  const reg = new Map(); const log = []; const filters = new Map(); let seq = 0; let hb = 0; let ti = null;
  function register(n, c, h) { reg.set(n, { channels: new Set(c), handler: h }); addLog({ type: 'reg', from: n, to: '閫氳、', channel: 'sys' }); }
  function addFilter(src, fn) { if (!filters.has(src)) filters.set(src, []); filters.get(src).push(fn); }
  function send(raw) {
    if (!reg.has(raw.from) && raw.from !== '閫氳、') { addLog({ type: 'blocked', from: raw.from, to: raw.to, channel: raw.channel, reason: '鏈敞鍐? }); return null; }
    const sfs = filters.get(raw.from); if (sfs) { for (const fn of sfs) { const r = fn(raw); if (!r.pass) { addLog({ type: 'blocked', from: raw.from, to: raw.to, channel: raw.channel, reason: r.reason }); return null; } } }
    seq++;
    const p = { id: 'm_' + Date.now() + '_' + seq.toString(36), type: raw.type || 'event', from: raw.from, to: raw.to, channel: raw.channel || 'sys', payload: raw.payload, ts: Date.now(), replyTo: raw.replyTo || null };
    const er = check(p); for (const e of er) addLog({ type: 'error', from: '鑷', to: p.to, channel: p.channel, reason: e });
    addLog(p);
    const d = h => { setTimeout(() => { try { h(p); } catch (e) {} }, 0); };
    if (p.to === 'broadcast') { for (const [n, i] of reg) { if (n !== p.from) d(i.handler); } } else { const t = reg.get(p.to); if (t) d(t.handler); }
    return p.id;
  }
  function check(p) { const e = []; if (p.channel === 'render.dialogue' && !p.payload.text && !p.payload.quote) e.push('render.dialogue 缂?text/quote'); if (p.channel === 'npc.spawn' && (!p.payload.cells || !p.payload.cells.length)) e.push('npc.spawn 缂?cells'); if (!['query', 'event', 'command', 'response'].includes(p.type)) e.push('鏈煡绫诲瀷: ' + p.type); return e; }
  function addLog(p) { log.push(p); if (log.length > 300) log.shift(); updateSidebar(); renderLogPanel(); }
  function getLog() { return log; }
  function startHb(ms) { ti = setInterval(() => { hb++; send({ type: 'event', from: '閫氳、', to: 'broadcast', channel: 'time.tick', payload: { count: hb } }); document.getElementById('t-tick').textContent = '鈴?#' + hb; }, ms); }
  function getHb() { return hb; }
  return { register, send, getLog, addFilter, startHb, getHb };
})();

// 鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺?
// 鏃跺簭 路 娓告垙鏃堕挓锛圵1路涓栫晫鍩哄骇锛?
// tick 鈫?15铏氭嫙鍒嗛挓 鈫?鏄煎鏇存浛 鈫?瀛ｈ妭娴佽浆
// 涓瑰厓琛屼负璋冨害銆佹诞鍏夊厜鐓с€佺毊鑲ゅ満鏅垏鎹㈢殕鐢辨鏃跺簭椹卞姩
// 鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺?
const CL = (() => {
  // 璧风偣锛氱珛鏄?00:00锛堝啘鍘嗘柊骞寸涓€澶╋級
  let yy = 1, season = 0, dd = 1, hh = 0, mm = 0;
  const SEASON_NAMES = ['鏄?, '澶?, '绉?, '鍐?];
  const MINUTES_PER_TICK = 15;  // 姣忎釜閫氳、 tick = 15 娓告垙鍒嗛挓
  const MINUTES_PER_DAY = 24 * 60;  // 1440 鍒嗛挓
  const DAYS_PER_SEASON = 28;  // 涓€瀛?= 28 澶╋紙绠€鍖栧啘鍘嗭級
  const TICKS_PER_DAY = MINUTES_PER_DAY / MINUTES_PER_TICK;  // 96 ticks

  function init() {
    T.register('鏃跺簭', ['time.tick'], p => {
      if (p.channel !== 'time.tick') return;
      advance();
      // 鏇存柊椤堕儴娓告垙鏃堕棿鏄剧ず
      document.getElementById('t-time').textContent = dayStr() + ' ' + timeStr();
      // 骞挎挱缁撴瀯鍖栨父鎴忔椂闂达細涓瑰厓璋冨害銆佹诞鍏夊厜鐓ч兘娑堣垂姝や俊鍙?
      T.send({ type: 'event', from: '鏃跺簭', to: 'broadcast', channel: 'time.pulse', payload: { yy, season: SEASON_NAMES[season], dd, hh, mm, isDawn: hh === 6 && mm < MINUTES_PER_TICK, isDusk: hh === 18 && mm < MINUTES_PER_TICK, isNewDay: hh === 0 && mm < MINUTES_PER_TICK, timeStr: timeStr(), dayStr: dayStr() } });
    });
  }

  function advance() {
    mm += MINUTES_PER_TICK;
    while (mm >= 60) { mm -= 60; hh++; }
    while (hh >= 24) { hh -= 24; dd++;
      document.getElementById('t-tick').textContent = '馃寘 绗? + dd + '澶?;
    }
    while (dd > DAYS_PER_SEASON) { dd -= DAYS_PER_SEASON; season++; }
    while (season >= 4) { season -= 4; yy++;
      document.getElementById('t-layer').textContent = '绗? + yy + '骞?;
    }
  }

  // 鏍煎紡鍖栵細杈版椂涓夊埢 / 鐢虫椂鍒?绛夛紙涓紡鏃惰景琛ㄨ揪锛屽師鍨嬫湡鐢ㄦ暟瀛楋級
  function timeStr() { return hh.toString().padStart(2,'0') + ':' + mm.toString().padStart(2,'0'); }
  function dayStr() { return '绗? + yy + '骞绰? + SEASON_NAMES[season] + '路绗? + dd + '澶?; }
  return { init, timeStr, dayStr, now: () => ({ yy, season: SEASON_NAMES[season], dd, hh, mm }) };
})();

// 鈺愨晲鈺?鍏嶇柅 路 涓ら亾鍑虹珯闃茬伀澧?鈺愨晲鈺?
// 濂冲ú闃茬伀澧欙細NPC鐢熸垚鏃跺鏍歌绂佸搧璐?
T.addFilter('濂冲ú', p => { const b = ['鎭舵剰', '鏀诲嚮鎬?, '鍐峰槻鐑', '铏氫吉', '鎿嶆帶']; for (const w of b) if (JSON.stringify(p.payload).includes(w)) return { pass: false, reason: '鍚绂佸搧璐?' + w + '"' }; return { pass: true }; });
// 鍛煎惛闃茬伀澧欙細鐜╁鍐呭瀹℃牳锛堝綋鍓嶄负楠ㄦ灦锛屾湭鏉ユ墿灞曟椂琛ラ綈杩囨护瑙勫垯锛?
T.addFilter('鍛煎惛', p => {
  // TODO: 鐜╁鍙戝竷鍐呭 鈫?鑴忚瘽/骞垮憡/鏀诲嚮鎬ф娴?
  // TODO: 鎿嶈鍒嗛槇鍊?鈫?浣庡垎鐜╁閮ㄥ垎娑堟伅鎷︽埅
  return { pass: true };
});

// 鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺?
// 闃靛厓 路 鏅哄瓙
// 鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺?
const S = (() => {
  const STREET_ROWS = 36;  // 钀ょ伀宸风旱鍚戝畾瀹?36 琛?
  const STREET_SEGMENT = 108;  // 姣?108 鍒?= 涓€娈?
  // 鍐呭娉ㄥ唽琛細鏍间綅 id 鈫?涓婂眰娉ㄥ叆鐨勫唴瀹?
  // 鍑犱綍璁＄畻浠嶇劧鏄函鍑芥暟锛坋xpand锛夛紝浣嗘牸浣嶅唴瀹瑰繀椤绘寔涔呭寲鈥斺€?
  // 鍚﹀垯姣忔 expand 閮借繑鍥炴柊瀵硅薄锛屾敞鍏ョ殑 terrain/npc 鍏ㄩ儴涓㈠け
  const contentRegistry = new Map();

  function cellId(col, row, grain) { return 's' + grain + '_' + col + '_' + row; }
  function expand(space, vp) {
    // 闃冲彴鍦烘櫙锛? 闈㈠ 脳 姣忛潰 16脳16锛屾í鍚戦摵鎴?16 琛?脳 64 鍒?
    if (space.scene === 'balcony') {
      const cells = [];
      const ROWS = 16, COLS = 64, SEG = 16;
      const WALL_LABELS = ['濂戠害澹?, '宸ヤ綔闈?, '闃冲彴闈?, '鐣欑櫧瑙掕惤'];
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const wallIdx = Math.floor(c / SEG);
          const label = WALL_LABELS[wallIdx];
          const pos = c % SEG;
          const subtype = pos === 0 ? 'door' : pos === 4 ? 'window' : pos === 8 ? 'window' : pos === 15 ? 'corner' : 'wall';
          const id = 'b_' + r + '_' + c;
          const attached = { terrain: 'wall', npc: null, label, subtype };
          cells.push({ id, space: { col: c, row: r, grain: 1, scale: 1 }, attached });
        }
      }
      return cells;
    }
    // 琛楅亾鍦烘櫙锛氬父瑙勫睍寮€
    const scale = space.scale || 1, x = space.x || 0, y = space.y || 0;
    const width = vp.width || 6, height = vp.height || 4;
    const grain = Math.max(1, Math.floor(scale));
    const startCol = Math.floor(x / grain) - Math.floor(width / 2);
    const startRow = Math.max(0, Math.floor(y / grain) - Math.floor(height / 2));  // 0 琛岃捣锛屼笉涓嬫帰璐熻锛堟渤宀镐笂鐣岋級
    const cells = [];
    for (let dc = 0; dc < width; dc++) for (let dr = 0; dr < height; dr++) {
      const col = startCol + dc, row = startRow + dr;
      if (row < 0 || row >= STREET_ROWS) continue;  // 钀ょ伀宸风旱鍚?36 琛岋紝瓒呭嚭涓嶇敓鎴?
      const id = cellId(col, row, grain);
      // 娉ㄥ唽琛ㄦ病鏈夋椂锛氭柊寤洪粯璁ゅ璞″苟銆愬啓鍥炴敞鍐岃〃銆戔€斺€?
      // 鍚﹀垯鍚庣画 attachBatch 娉ㄥ叆鏇存柊鐨勬槸娉ㄥ唽琛紝鑰?cells 閲岀殑 attached 鏄嫭绔嬪璞★紝姘歌繙鐪嬩笉鍒版敞鍏ョ殑鍦板舰
      let attached = contentRegistry.get(id);
      if (!attached) {
        attached = { terrain: null, npc: null };
        contentRegistry.set(id, attached);
      }
      cells.push({ id, space: { col, row, grain, scale }, attached });
    }
    return cells;
  }
  function init() {
    T.register('闃靛厓', ['grid.expand', 'grid.attach', 'grid.attachBatch'], p => {
      if (p.channel === 'grid.attachBatch') {
        // 鎵归噺娉ㄥ叆鍦板舰锛屽畬鎴愬悗纭
        const terrains = p.payload?.terrains || [];
        for (const t of terrains) {
          let content = contentRegistry.get(t.cellId);
          if (!content) { content = { terrain: null, npc: null }; contentRegistry.set(t.cellId, content); }
          content.terrain = t.terrain;
        }
        // 鏄惧紡纭锛氭敞鍏ュ畬鎴愪俊鍙?
        T.send({ type: 'event', from: '闃靛厓', to: '涓瑰厓', channel: 'terrain.injected', payload: { count: terrains.length } });
        return;
      }
      if (p.channel === 'grid.expand') {
        const cells = expand(p.payload.space || {}, p.payload.viewport || {});
        // 钀ょ伀宸锋钀藉悕锛氭瘡 108 鍒?= 涓€娈?
        const segIdx = Math.floor((p.payload.space?.x || 0) / STREET_SEGMENT);
        const segName = segIdx >= 0 ? '钀ょ伀宸仿风' + (segIdx + 1) + '娈? : '钀ょ伀宸?;
        T.send({ type: 'response', from: '闃靛厓', to: p.from, channel: 'grid.expand', payload: { cells, segment: segName }, replyTo: p.id });
      }
      if (p.channel === 'grid.attach') {
        const cellId = p.payload.cellId;
        if (!cellId) return;
        let content = contentRegistry.get(cellId);
        if (!content) { content = { terrain: null, npc: null }; contentRegistry.set(cellId, content); }
        if (p.payload.terrain !== undefined) content.terrain = p.payload.terrain;
        // 闃查噸澶嶏細NPC 鍙湪鏍间綅杩樻病鏈?NPC 鏃舵寕杞?
        if (p.payload.npc !== undefined && !content.npc) content.npc = p.payload.npc;
      }
    });
  }
  return { expand, cellId, init };
})();

// 鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺?
// 涓瑰厓 路 澶ц剳
// 鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺?
const D = (() => {
  const TERRAINS = ['road', 'road', 'road', 'building', 'building', 'shop', 'empty', 'crossroad', 'park', 'teahouse', 'library'];
  const WS = 0x72757368;
  function hash(col, row, salt) { return ((col * 0x45d9f3b + row * 0x9e3779b9 + WS + salt) >>> 0); }

  // 鍩虹鍦板舰锛堢‘瀹氭€у搱甯岋級
  function baseTerrain(col, row) {
    return TERRAINS[Math.abs(hash(col, row, 0)) % TERRAINS.length];
  }

  // 杩炵画鎬у湴褰細鍚屽満鏅粴鍔ㄦ椂鍦板舰鑷劧琛旀帴锛堟壄澶存劅锛?
  // 瑙勫垯锛氶亾璺紭鍏堣繛鎺ャ€佸缓绛戝潡鐘惰仛闆嗐€佸绔嬫牸浣嶆牎姝?
  function terrainFor(col, row) {
    const t = baseTerrain(col, row);
    const left = baseTerrain(col - 1, row);
    const right = baseTerrain(col + 1, row);
    const up = baseTerrain(col, row - 1);
    const down = baseTerrain(col, row + 1);

    const isRoad = (x) => x === 'road' || x === 'crossroad';
    const isBuilding = (x) => x === 'building' || x === 'shop' || x === 'teahouse' || x === 'library';

    // 鏍℃1锛氬绔嬪缓绛戝洓闈㈡槸璺?鈫?鍙橀亾璺紙涓嶅嚭鐜板宀涳級
    if (isBuilding(t) && isRoad(left) && isRoad(right) && isRoad(up) && isRoad(down)) return 'road';

    // 鏍℃2锛氬缓绛戜笌浠讳竴閭绘牸杩炵墖锛堝缓绛戠兢鎴愬潡锛?
    if (isBuilding(t) && (isBuilding(left) || isBuilding(right) || isBuilding(up) || isBuilding(down))) return t;

    // 鏍℃3锛氶亾璺繚鎸侊紙娴侀€氶鏋朵笉鏂锛?
    if (isRoad(t)) return t;

    return t;
  }
  let pendingConnection = null;  // 妯″潡绾э細绛夊緟杩炴帴搴﹀搷搴?
  let pendingBuildings = [];  // 寰呯敓鎴怤PC鐨勫缓绛戞牸浣?
  let currentCells = [];   // 鏈€杩戜竴娆″睍寮€鐨勬牸浣嶇紦瀛橈紙time.tick 寰皟鐢紝涓嶉噸鏂板睍寮€锛?
  let viewCenterX = 0;   // 褰撳墠瑙嗗彛涓績锛堟诞鍏夐€氱煡锛?
  let viewCenterY = 0;   // 褰撳墠瑙嗗彛涓績琛?
  let latestTime = null; // 鏈€杩戜竴娆?time.pulse 鏁版嵁锛圵2 琛屼负璋冨害鍣ㄧ敤锛?

  // 涓栫晫鍦ㄥ懠鍚革細寰皟 NPC 浣嶇疆锛堜笉閲嶆柊灞曞紑銆佷笉纰拌鍙ｏ紝鐩存帴鏀瑰叡浜紩鐢級
  function breathe(cells) {
    for (const cell of cells) {
      if (cell.attached?.npc) {
        const npc = cell.attached.npc;
        npc.dx += (Math.random() - 0.5) * 0.02;
        npc.dy += (Math.random() - 0.5) * 0.02;
        npc.dx = Math.max(0.05, Math.min(0.95, npc.dx));
        npc.dy = Math.max(0.05, Math.min(0.95, npc.dy));
      }
    }
    T.send({ type: 'event', from: '涓瑰厓', to: '娴厜', channel: 'render.refresh', payload: {} });
  }

  // 琛屼负璋冨害锛氭牴鎹父鎴忔椂闂村喅瀹氭瘡涓?NPC 鏄惁鍦ㄥ綋鍓嶆牸浣?涓婄彮"
  // 姣忎釜 NPC 鐨勬椿璺冩椂娈电敱濂冲ú鐢熸垚鏃剁殑 seed 鍐冲畾锛堢‘瀹氭€э紝涓嶅彈閲嶈浇褰卞搷锛?
  function scheduleNPCs(hh) {
    // 閬嶅巻鎵€鏈夊凡鐢熸垚鐨?NPC锛堜粠闃靛厓娉ㄥ唽琛ㄥ彇锛?
    // 鐢?NPC 鐨?id 鍝堝笇鍐冲畾瀹冪殑浣滄伅妯℃澘
    const SHIFTS = [
      { name: '鏃╃彮',   hours: [6, 7, 8, 9, 10, 11, 12] },     // 闈㈠寘搴?鑼堕
      { name: '鍗堢彮',   hours: [10, 11, 12, 13, 14, 15, 16] },  // 鍟嗛摵/鍥句功棣?
      { name: '鏅氱彮',   hours: [14, 15, 16, 17, 18, 19, 20] },  // 楹诲皢棣?淇悊閾?
      { name: '鍏ㄥぉ',   hours: [8, 10, 12, 14, 16, 18, 20] },   // 鍏洯鏁ｆ/鎶ゅ＋
      { name: '娣卞',   hours: [20, 22, 0, 2, 4] }               // 璺伅涓?澶滅彮
    ];
    const cells = currentCells;
    if (!cells || !cells.length) return;
    // 褰撳墠鏍间綅涓摢浜涙湁寤虹瓚
    const buildingCells = cells.filter(c =>
      c.attached?.terrain && ['building','shop','teahouse','library','holo'].includes(c.attached.terrain)
    );
    // 鐢?hh 鍜岃鍙峰仛绉嶅瓙锛岀‘瀹氳繖涓皬鏃跺摢鍑犱釜 NPC 鍑虹幇
    const seed = hh * 17 + Math.floor((cells[0]?.space?.row || 0) / 3);
    const count = hh >= 0 && hh < 5 ? 1 : hh >= 6 && hh < 9 ? 2 : hh >= 17 && hh < 23 ? 3 : 4;
    // 浠庡缓绛戞牸浣嶆睜涓€?count 涓紝鎸?(col + row + seed) 鐨勫搱甯岄€?
    const candidates = [...buildingCells].sort((a, b) => {
      const ha = hash(a.space.col, a.space.row, seed) % 100;
      const hb = hash(b.space.col, b.space.row, seed) % 100;
      return ha - hb;
    }).slice(0, count);
    const keepIds = new Set(candidates.map(c => c.id));
    // 娓呴櫎涓嶈鍦ㄥ満鐨?NPC
    for (const cell of cells) {
      if (cell.attached?.npc && !keepIds.has(cell.id)) {
        T.send({ type: 'command', from: '涓瑰厓', to: '闃靛厓', channel: 'grid.attach', payload: { cellId: cell.id, npc: null } });
      }
    }
    // 纭繚璇ュ湪鐨?NPC 鍦ㄥ満
    for (const cell of candidates) {
      if (!cell.attached?.npc) {
        // 杩欎釜鏍间綅搴旇鏈?NPC锛屼絾杩樻病鏈?鈫?鐢熸垚涓€涓?
        T.send({ type: 'command', from: '涓瑰厓', to: '濂冲ú', channel: 'npc.spawn', payload: { cells: [cell] } });
      }
    }
    // 涓栫晫浜烘暟鍙樺姩鍚庨€氱煡娴厜鍒锋柊
    if (candidates.length > 0) {
      T.send({ type: 'event', from: '涓瑰厓', to: '娴厜', channel: 'render.refresh', payload: {} });
    }
  }

  // 寰呯敓鎴怤PC鐨勫缓绛戞牸浣?鈫?浜ゅコ濞查€犺锛堟垚鍔熷悗娓呯┖锛?
  function spawnPendingNPCs() {
    if (pendingBuildings.length > 0) {
      T.send({ type: 'command', from: '涓瑰厓', to: '濂冲ú', channel: 'npc.spawn', payload: { cells: pendingBuildings.slice(0, 5) } });
      pendingBuildings = [];
    }
  }

  // 浼犺█绯荤粺锛歂PC 涔嬮棿鍋跺皵鎻愬埌浣犫€斺€斾笉鏄帹閫侊紝鏄綘鎭板ソ鍚
  const RUMOR_TEMPLATES = [
    '鍚鏈変釜鏂版潵鐨勶紝鍦ㄨ尪棣嗗潗浜嗗緢涔呫€?,
    '鏄ㄥぉ鏈変汉鍦ㄩ潰鍖呭簵闂ㄥ彛绔欎簡鍗婂ぉ銆?,
    '閭ｄ釜甯告潵鐨勪汉锛岃瘽涓嶅锛屼絾姣忔鏉ラ兘浼氬潗涓嬪惉浼氬効銆?,
    '鏈変釜骞磋交浜烘渶杩戝父鏉ヨ繖鏉¤銆備笉鍚碉紝鎸哄ソ鐨勩€?,
    '琛椾笂鏈€杩戝浜嗕釜浜恒€傛垜娌¤杩囷紝浣嗚€佸紶璇磋杩囥€?
  ];
  let lastRumorHour = -1, rumorPool = [];

  function recordRumorSource(npc) {
    if (!npc || !npc.id) return;
    const i = rumorPool.findIndex(r => r.npcId === npc.id);
    if (i >= 0) rumorPool[i].lastSeen = Date.now();
    else rumorPool.push({ npcId: npc.id, name: npc.name, lastSeen: Date.now() });
  }

  function trySpreadRumor(hh, currentCells) {
    // 纭畾鎬х瀛愶細鐢?hh+tick 璁℃暟浠ｆ浛 Date.now()鈥斺€斿悓涓€娓告垙鏃跺埢涓栫晫鐘舵€佷竴鑷?
    const seed = kindnessTicker + Math.floor(hh);
    if (Math.floor(hh) === lastRumorHour || hash(Math.floor(hh), seed, 88) % 7 !== 0) return;
    lastRumorHour = Math.floor(hh);
    if (!currentCells || !currentCells.length || rumorPool.length === 0) return;
    const source = rumorPool[hash(Math.floor(hh), seed, 89) % rumorPool.length];
    if (!source) return;
    const rumor = RUMOR_TEMPLATES[hash(Math.floor(hh), seed, 90) % RUMOR_TEMPLATES.length];
    const candidates = currentCells.filter(c => c.attached?.npc && c.attached.npc.id !== source.npcId);
    if (!candidates.length) return;
    const target = candidates[hash(Math.floor(hh), seed, 91) % candidates.length];
    const quote = source.name + '璇达細' + rumor;
    T.send({ type: 'event', from: '涓瑰厓', to: '娴厜', channel: 'render.bubble', payload: { npc: target.attached.npc, text: quote } });
  }

  // 鍋跺彂鍠勬剰浜嬩欢锛氫笘鐣岀殑鏃犲績涔嬩妇鈥斺€旀闃垮Ж澶氭斁浜嗕竴灞夊寘瀛愩€佸叕鍥暱妞呬笂鏈夊彧鐚?
  // 涓嶉€氱煡銆佷笉鎺ㄩ€併€佷笉鍠婂彛鍙封€斺€斾綘璧拌繃灏辩湅瑙侊紝璧拌繃娌＄湅瑙佷篃娌″叧绯?
  const KINDNESS_EVENTS = [
    { text: '锛堟闃垮Ж澶氭斁浜嗕竴灞夊寘瀛愬湪璺竟锛岃捀姹借繕娌℃暎銆傦級', icon: '馃', where: 'road' },
    { text: '锛堜竴鍙鐚洞鍦ㄩ暱妞呬笂鎵撶浌銆備綘璧拌繎锛屽畠缈讳簡涓韩銆傦級', icon: '馃悎', where: 'park' },
    { text: '锛堜慨鐞嗗伐搴楅棬鍙ｏ紝涓€鎶婁慨濂界殑浼為潬鍦ㄥ涓娿€備紴鏌勪笂璐翠簡寮犵焊鏉★細"涓嶇敤杩?銆傦級', icon: '鈽?, where: 'building' },
    { text: '锛堣尪棣嗛棬鍙ｇ殑灏忛粦鏉夸笂鍐欎簡涓€琛岀矇绗斿瓧锛?浠婃棩妗傝姳绯曪紝涓嶇敤閽憋紝鑷繁鎷?銆傦級', icon: '馃嵃', where: 'teahouse' },
    { text: '锛堝浘涔﹂闂ㄥ彛锛屼竴鏈棫涔︽斁鍦ㄥ彴闃朵笂銆傜炕寮€鐨勯偅椤靛す浜嗕竴鐗囧共鍙跺瓙銆傦級', icon: '馃摉', where: 'library' },
    { text: '锛堣矾鍙ｇ殑姘存醇閲屾紓鐫€涓€鍙焊鑸癸紝鏈変汉鍙犵殑銆傦級', icon: '鉀?, where: 'crossroad' }
  ];
  let kindnessTicker = 0, activeKindness = [];

  function trySpawnKindness(hh, cells) {
    // 鏀圭敤 kindnessTicker 缁濆璁℃暟鍋氳繃鏈熷垽鏂紙鏇夸唬 hh 寰幆 0-23 瀵艰嚧璺ㄥぉ涓嶈繃鏈燂級
    activeKindness = activeKindness.filter(k => k.expiresAt > kindnessTicker);
    kindnessTicker++;
    if (kindnessTicker % 20 !== 0 || (hash(Math.floor(hh), kindnessTicker, 99) % 3 !== 0)) return;
    if (!cells || !cells.length) return;
    // 鎸夋椂闂村亸濂介€変簨浠讹細娓呮櫒锛堝寘瀛?妗傝姳绯?鏃т功锛壜峰崍鍚庯紙鐚?绾歌埞锛壜峰倣鏅氾紙浼?鐚級路娣卞锛堟鑺辩硶/鏃т功锛?
    let preferred = KINDNESS_EVENTS;
    if (hh >= 5 && hh < 10) preferred = KINDNESS_EVENTS.filter(e => e.where === 'road' || e.where === 'teahouse' || e.where === 'library');
    else if (hh >= 10 && hh < 17) preferred = KINDNESS_EVENTS.filter(e => e.where === 'park' || e.where === 'crossroad' || e.where === 'library');
    else if (hh >= 17 && hh < 22) preferred = KINDNESS_EVENTS.filter(e => e.where === 'building' || e.where === 'park' || e.where === 'crossroad');
    else preferred = KINDNESS_EVENTS.filter(e => e.where === 'teahouse' || e.where === 'library');
    // 浠庡尮閰嶅綋鍓嶆椂娈电殑姹犱腑閫?
    const pool = cells.filter(c => c.attached?.terrain && preferred.some(e => e.where === c.attached.terrain));
    if (!pool.length) return;
    const picked = pool[hash(Math.floor(hh), kindnessTicker, 100) % pool.length];
    const evt = preferred.find(e => e.where === picked.attached.terrain) || preferred[0];
    activeKindness.push({ cellId: picked.id, event: evt, expiresAt: kindnessTicker + 16 });  // expiresAt 鐢?ticks 璁℃暟锛堢害 4 娓告垙灏忔椂锛?
    T.send({ type: 'event', from: '涓瑰厓', to: '娴厜', channel: 'render.refresh', payload: {} });
  }

  function init() {
    T.register('涓瑰厓', ['grid.inject', 'player.interact', 'npc.dialogue', 'memory.query', 'terrain.injected', 'time.tick', 'viewport.changed', 'time.pulse'], p => {
      if (p.channel === 'time.pulse') {
        // 琛屼负璋冨害鍣細鏍规嵁娓告垙鏃堕棿鍐冲畾璋佸嚭鐜般€佽皝娑堝け
        const tp = p.payload;
        if (tp) {
          latestTime = tp;
          scheduleNPCs(tp.hh);  // 姣忔鏃堕棿鍙樺寲閮借皟搴︿竴娆?
          trySpawnKindness(tp.hh, currentCells);  // 鍋跺彂鍠勬剰浜嬩欢锛氫笘鐣岀殑鏃犲績涔嬩妇
          trySpreadRumor(tp.hh, currentCells);  // 浼犺█绯荤粺锛歂PC 涔嬮棿鎻愬埌浣?
          // 鏂板ぉ/鏂板/鏂板勾 鈫?鍒锋柊涓€娆″湴褰㈡敞鍏ワ紙鍦拌矊澶栬闅忓鑺傚井鍙橈級
          if (tp.isDawn) {
            T.send({ type: 'event', from: '涓瑰厓', to: '娴厜', channel: 'render.refresh', payload: {} });
          }
        }
        return;
      }
      if (p.channel === 'viewport.changed') {
        viewCenterX = p.payload?.viewX || 0;
        viewCenterY = p.payload?.viewY || 0;
        return;
      }
      if (p.channel === 'time.tick') {
        // 涓栫晫鍦ㄥ懠鍚革細鐩存帴寰皟褰撳墠 cells 閲岀殑 NPC 浣嶇疆
        // 涓嶉噸鏂拌姹?grid.expand鈥斺€斾笉浜х敓鏂版暟缁勩€佷笉骞叉壈瑙嗗彛鐘舵€?
        breathe(currentCells);
        return;
      }
      if (p.channel === 'grid.expand' && p.type === 'response') {
        const cells = p.payload.cells || [];
        currentCells = cells;  // 缂撳瓨褰撳墠鏍间綅锛坱ime.tick 寰皟鐢級
        breathe(cells);   // 灞曞紑椤轰究寰皟涓€娆★紝涓栫晫鏈夊懠鍚告劅
        return;
      }
      if (p.channel === 'terrain.injected') {
        // 鍦板舰娉ㄥ叆瀹屾垚 鈫?閫氱煡娴厜鍒锋柊 + 璇锋眰NPC鐢熸垚
        T.send({ type: 'event', from: '涓瑰厓', to: '娴厜', channel: 'render.refresh', payload: {} });
        spawnPendingNPCs();
        return;
      }
      if (p.channel === 'npc.dialogue' && p.type === 'response') {
        // 濂冲ú宸叉寜杩炴帴搴︾粍瑁呭璇?鈫?杞彂娴厜娓叉煋 + 閫氱煡鍛煎惛鍥炲～瀹屾暣瀵硅瘽
        T.send({ type: 'event', from: '涓瑰厓', to: '娴厜', channel: 'render.dialogue', payload: { quote: p.payload.quote, npc: p.payload.npc, style: p.payload.style, connection: pendingConnection } });
        T.send({ type: 'event', from: '涓瑰厓', to: '鍛煎惛', channel: 'memory.update', payload: { npcId: p.payload.npc?.id, fullText: p.payload.quote } });
        pendingConnection = null;
        return;
      }
      if (p.channel === 'memory.query' && p.type === 'response') {
        // 杩炴帴搴﹀搷搴斿埌浜?鈫?缂撳瓨 鈫?鍙戝璇濇煡璇紙涓茶锛屽甫杩炴帴搴?涓婁笅鏂囷級
        pendingConnection = p.payload?.connection || null;
        const npc = p.payload?.npc;
        if (npc) {
          // AI棰勭暀锛歝ontext 鎼哄甫鍦烘櫙銆佹椂闂淬€佽蹇嗙嚎绱⑩€斺€斾緵瀵硅瘽缁勮鍣ㄥ仛娣卞害閫夋嫨
          const now = CL.now();
          const totalMemories = p.payload?.total || 0;
          T.send({ type: 'query', from: '涓瑰厓', to: '濂冲ú', channel: 'npc.dialogue', payload: { npc, connection: pendingConnection, context: { scene: 'street', hour: now.hh, memories: totalMemories } } });
        }
        return;
      }
      if (p.channel === 'grid.inject') {
        const cells = p.payload.cells || [];
        const terrains = [];
        const buildings = [];
        for (const cell of cells) {
          if (!cell.attached.terrain) {
            const t = terrainFor(cell.space.col, cell.space.row);
            terrains.push({ cellId: cell.id, terrain: t });
            if (t === 'building') buildings.push(cell);  // 鐩存帴瀛樻暣涓?cell锛屼笉閲嶆柊鏋勯€?
          }
        }
        pendingBuildings = pendingBuildings.concat(buildings);  // 绱姞鑰岄潪瑕嗙洊锛岃繛缁敞鍏ヤ笉涓㈠け
        if (terrains.length > 0) {
          // 鎵归噺娉ㄥ叆涓€娆″畬鎴愶紙闃靛厓 attach 鍚庝細鍙?terrain.injected 纭锛?
          T.send({ type: 'command', from: '涓瑰厓', to: '闃靛厓', channel: 'grid.attachBatch', payload: { terrains } });
        } else {
          // 绾凡鐭ュ尯鍩燂細鏃犳柊鍦板舰鍙敞鍏ワ紝terrain.injected 姘歌繙涓嶄細鏉?
          // 鐩存帴澶勭悊寰呯敓鎴?NPC + 閫氱煡娴厜鐢ㄥ凡娉ㄥ叆鐨勫湴褰㈤噸缁橈紙鍚﹀垯鐢婚潰鍋滃湪鍗犱綅鑹诧紝瑕佹粦鍔ㄦ墠鍑虹幇锛?
          T.send({ type: 'event', from: '涓瑰厓', to: '娴厜', channel: 'render.refresh', payload: {} });
          spawnPendingNPCs();
        }
      }
      
      if (p.channel === 'player.interact') {
        const cell = p.payload?.cell;
        // 鍋跺彂鍠勬剰鐗╀欢浼樺厛锛氱偣鍑绘棤澹扮殑娓╂殩 鈫?寮瑰嚭娓╂煍鏂囧瓧
        const kd = activeKindness.find(k => k.cellId === cell?.id);
        if (kd) {
          T.send({ type: 'event', from: '涓瑰厓', to: '娴厜', channel: 'render.dialogue', payload: { text: kd.event.text, npc: null } });
          return;
        }
        const npc = cell?.attached?.npc;
        if (npc) {
          // 璁板綍涓哄彲浼犺█鐨勬潵婧愶紙鐜╁涓?NPC 浜掑姩杩?鈫?鍏朵粬 NPC 鍙兘鎻愯捣锛?
          recordRumorSource(npc);
          // 1. 鍏堥€氱煡鍛煎惛鍐欒蹇嗭紙璁板綍杩欐浜掑姩锛?
          T.send({ type: 'command', from: '涓瑰厓', to: '鍛煎惛', channel: 'memory.write', payload: { npcId: npc.id, npcName: npc.name, npc } });
          // 2. 鍐嶆煡杩炴帴搴?鈫?鍝嶅簲鍚庡彂瀵硅瘽鏌ヨ
          T.send({ type: 'query', from: '涓瑰厓', to: '鍛煎惛', channel: 'memory.query', payload: { npcId: npc.id, npc } });
        } else {
          const t = cell?.attached?.terrain || 'empty';
          const descs = { 'building': '涓€搴у缓绛戠煑绔嬪湪杩欓噷銆?, 'road': '涓€鏉¤矾閫氬悜杩滄柟銆?, 'crossroad': '鍑犳潯璺湪杩欓噷浜ゆ眹銆?, 'empty': '涓€鐗囩┖鐧界殑绌洪棿銆?, 'shop': '涓€瀹跺皬搴楋紝闂ㄥ崐寮€鐫€銆?, 'teahouse': '鑼堕閲岄鍑烘贰娣＄殑鑼堕銆?, 'library': '涔︽灦浠庡湴闈㈠欢浼稿埌澶╄姳鏉裤€?, 'park': '鍑犳５鏍戦潤闈欏湴绔欏湪閭ｉ噷銆? };
          T.send({ type: 'event', from: '涓瑰厓', to: '娴厜', channel: 'render.dialogue', payload: { text: descs[t] || '涓€鐗囩┖鐧界殑绌洪棿銆?, npc: null } });
        }
      }
    });
  }
  return { terrainFor, init, getKindnessFor: (cellId) => activeKindness.find(k => k.cellId === cellId) || null };
})();

// 鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺?
// 濂冲ú 路 閫犺
// 鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺?
const N = (() => {
  const names = ['鍌呭吇姝?, '绗︿附', '绗﹀璇?, '榄忕伒绉€', '鏇瑰绀?, '榻愯笍闆?, '璐炬竻椋?, '璺畨姝?, '杈涢噰閲?];
  const roles = ['閫€浼戣€佷汉', '鍗栬姳濮戝', '楹诲皢棣嗚€佹澘', '闈㈠寘搴楄€佹澘', '鑼堕鑰佹澘', '鑼堕涓讳汉', '鍥句功绠＄悊鍛?, '淇悊宸?, '鎶ゅ＋'];
  const quotes = [
    // 娴呭眰锛堝彛澶寸锛?/ 涓眰锛堢啛浜郝风敓娲荤粏鑺傦級 / 娣卞眰锛堢壍鎸偮蜂汉鐢熸劅鎮燂級
    { q: '浜哄晩锛屾椿鐫€灏卞ソ銆?, t: '娓呴啋鐨?, mid: '閫€浼戜箣鍚庢病浠€涔堜簨锛屾瘡澶╂潵杩欏効鍧愬潗锛岀湅鐪嬩汉鈥斺€斾綘鐪嬮偅涓瀛愶紝姣忔鏀惧閮借鍦ㄨ矾鍙ｇ珯涓€浼氬効銆?, deep: '娲讳簡澶у崐杈堝瓙鎵嶅彂鐜帮紝娌′粈涔堟瘮娲荤潃鏇撮噸瑕佺殑浜嬩簡銆備綘涔熷ソ濂芥椿銆? },
    { q: '浠婂ぉ鐨勮姳锛屽垰浠庡煄澶栬繍鏉ャ€?, t: '璞佽揪鐨?, mid: '鍗栬姳涓嶈禋閽扁€斺€斾拱鑺辩殑浜哄績鎯呭ソ锛屾垜鐪嬬潃涔熼珮鍏淬€傛槰澶╂湁涓皬濮戝涔颁簡鍏湹锛岃閫佺粰澶栧﹩銆?, deep: '鑺辫阿浜嗗氨璋簡锛屾槑骞磋繕寮€銆備汉涔熸槸涓€鏍凤紝涓嶇敤澶籂缁撱€? },
    { q: '鍘傚瓙鍏充簡锛屼汉灏辨暎浜嗐€?, t: '鍦ㄨ矾涓?, mid: '浠ュ墠涓€璧峰共娲荤殑浜猴紝鐜板湪灏卞墿鎴戝拰鑰佸紶杩樺湪杩欐潯琛椾笂浜嗐€傝€佸紶鑵胯剼涓嶅ソ锛屾瘡澶╂棭涓婃垜鍘荤粰浠栧甫涓澶淬€?, deep: '鎴戞湁鏃跺€欎細鎯筹紝鏄笉鏄崲涓湴鏂逛細濂借繃涓€鐐广€備絾璧颁簡锛岃繖鏉¤灏辨洿灏戜汉浜嗐€? },
    { q: '浠婂ぉ鐢熸剰杩樿銆?, t: '娓呴啋鐨?, mid: '浠婂ぉ鎻変簡鍏枻闈紝鎵嬮兘鏈夌偣閰镐簡銆備笉杩囧浜鸿鍖呭瓙棣呭効璋冨緱濂斤紝姣斾笂鍥炶繕棣欍€?, deep: '璧氫笉璧氶挶鍏跺疄鏃犳墍璋撲簡鈥斺€旀湁浜哄枩娆㈡垜鍋氱殑涓滆タ锛屽氨澶熶簡銆? },
    { q: '濂界殑鑼跺彾浼氳璇濄€?, t: '娓╂煍鐨?, mid: '浠婂ぉ娉＄殑鏄槬鑼讹紝浣犻椈鈥斺€旀湁涓€鐐归潚鑽夌殑鍛抽亾銆傛柊鏉ョ殑锛屼綘灏濆皾銆?, deep: '浣犳槸鎳傝尪鐨勪汉銆傚潗涓嬫潵鍚э紝杩欏６鍒氭场濂姐€? },
    { q: '鏉ュ枬鑼剁殑浜猴紝涓嶆槸涓轰簡瑙ｆ复銆?, t: '璇濆皯鐨?, mid: '鏄ㄥぉ鏈変釜浜哄湪杩欏効鍧愬埌鍗婂銆傛垜娌″偓浠栥€傛湁浜涗汉灏辨槸闇€瑕佷竴涓笉浼氳刀浠栬蛋鐨勫湴鏂广€?, deep: '浣犳潵杩欏効锛屼篃涓嶆槸涓轰簡鍠濊尪鍚э紵' },
    { q: '閽ュ寵鍙湁涓€鎶婏紝涓簡灏遍夯鐑︿簡銆?, t: '鎱㈢儹鐨?, mid: '浠婂ぉ淇簡鍥涙牱涓滆タ锛氫竴鎶婇攣銆佷竴涓敹闊虫満銆佷竴涓鎵囥€佽繕鏈夆€斺€斿棷锛岀鍥涙牱鏄粈涔堟潵鐫€锛熷繕浜嗐€?, deep: '淇笢瑗垮鏄擄紝鎵句汉鑱婂ぉ闅俱€備慨浜嗚繖涔堝骞达紝璁よ瘑浜嗕笉灏戜汉銆? },
    { q: '淇笉濂戒笉鏀堕挶鈥斺€斾絾澶ч儴鍒嗚兘淇ソ銆?, t: '澶鐪熺殑', mid: '涓婂洖鏈変釜浜虹殑闂归挓涓嶈蛋浜嗭紝鎴戞媶寮€涓€鐪嬧€斺€斿彧鏄彂鏉℃澗浜嗐€備慨浜嗕簲鍒嗛挓锛屼粬闈炶缁欐垜閽便€傛垜娌℃敹銆?, deep: '浣犵湡鐨勬尯璁ょ湡鐨勩€傛潵杩欏効鍑犳浜嗭紝姣忔閮介棶寰椾粩缁嗐€傛垜鍠滄璁ょ湡鐨勪汉銆? },
    { q: '鐥呮埧閲岀殑浜虹瑧涓€涓嬶紝姣斾粈涔堣嵂閮界鐢ㄣ€?, t: '娓呴啋鐨?, mid: '涓夋ゼ鏈変釜鑰佺埛瀛愶紝姣忓ぉ鏃╀笂瑕佸悆鍗佸嚑绉嶈嵂銆備絾浠栨瘡娆＄湅鍒版垜杩涙潵锛屽氨鍧愯捣鏉ヨ"灏忔潕鏉ヤ簡"鈥斺€斿ソ鍍忛偅浜涜嵂閮戒笉鑻︿簡銆?, deep: '鏈夋椂鍊欐槸鐥呬汉缁欎簡鎴戝姏閲忋€備粬浠偅涔堢柤杩樿兘绗戯紝鎴戞湁浠€涔堝ソ鎶辨€ㄧ殑銆? }
  ];
  const WS = 0x72757368;
  function dr(col, row, s) { const h = ((col * 0x45d9f3b + row * 0x9e3779b9 + s) >>> 0); return (h % 1000) / 1000; }
  // 瀵硅瘽搴擄細姣忎釜 NPC 鎸?杩炴帴搴︽繁搴?鏈変笉鍚岀殑鏍稿績璇濊
  // 娴呭眰锛?-1 闄岀敓浜?闈㈢啛锛夛細瀵掓殑銆佽〃闈㈢殑鏃ュ父
  // 涓眰锛?-3 鐔熶汉/淇′换锛夛細鐪熷疄鐨勭敓娲汇€佸伓灏旂殑鎯呯华
  // 娣卞眰锛? 鐗垫寕锛夛細鎺忓績绐濆瓙鐨勮瘽銆佸郊姝ょ殑榛樺
  function coreQuote(npc, level, hour, memoryCount) { return coreQuoteFallback(npc, level, hour, memoryCount); }
  // 鏃堕棿鎰熺煡锛氭竻鏅?鍗堝悗/娣卞鐨勫璇濆€惧悜
  function timeMood(hour) {
    if (hour >= 5 && hour < 9) return 'early';    // 娓呮櫒锛氬垰閱掍笉涔咃紝璇濆皯鑰屾俯鍜?
    if (hour >= 9 && hour < 17) return 'daytime';  // 鐧藉ぉ锛氭甯?
    if (hour >= 17 && hour < 21) return 'evening'; // 鍌嶆櫄锛氭斁鏉撅紝璇濆浜?
    return 'night';  // 娣卞锛氬畨闈欙紝灏戣璇濓紝鎴栬€呮洿鏈夐噸閲?
  }
  // NPC 璁板繂绾跨储锛氭牴鎹簰鍔ㄦ鏁帮紝NPC 鐨勫弽搴斾笉鍚?
  function memoryClue(count) {
    if (count === 0) return 'first';
    if (count <= 2) return 'familiar';
    if (count <= 5) return 'regular';
    return 'oldfriend';
  }

  // AI 鏃ュ織锛氭瘡鏉″璇濋兘瀛樹竴浠斤紝鏂逛究鍥炴函 NPC 璇翠簡浠€涔?
  let aiLog = [];  // [{ npc, level, time, prompt, response, ms }]

  // AI 璇锋眰锛堟帴鍏ュ閮ㄦ帴鍙ｏ紝fallback 鍒版湰鍦板彴璇嶆睜锛?
  const AI_API = 'https://api.deepseek.com/v1/chat/completions';
  let aiKey = (() => { try { return localStorage.getItem('rushi_ai_key'); } catch(e) { return null; } })();  // 浠庢祻瑙堝櫒鏈湴瀛樺偍璇诲彇
  const AI_ENABLED = aiKey && aiKey.length > 10;  // 鏈?key 涓旈暱搴﹀悎鐞嗘墠鍚敤 AI
  const AI_TIMEOUT = 1500;  // 1.5s 鍐呮病鏈夎繑鍥炲氨闄嶇骇鍒版湰鍦板彴璇?

  async function callAI(npc, level, hour, memoryCount) {
    if (!AI_ENABLED || !npc || !npc.name) return null;
    const mood = timeMood(hour);
    const clue = memoryClue(memoryCount);
    // 缁勮 prompt
    const connectionNames = ['闄岀敓浜?, '闈㈢啛', '鐔熶汉', '淇′换', '鐗垫寕'];
    const moodDesc = { early: '娓呮櫒', daytime: '鐧藉ぉ', evening: '鍌嶆櫄', night: '娣卞' };
    const prompt = `浣犳槸涓€涓悕鍙?${npc.name}"鐨?{npc.role}锛岀敓娲诲湪涓€鏉″彨"钀ょ伀宸?鐨勮涓娿€俙 +
      `浣犵殑鎬ф牸鏍囩鏄?${npc.tag || '娓╁拰鐨?}"銆傜幇鍦ㄦ槸${moodDesc[mood] || '鐧藉ぉ'}銆俙 +
      `浣犲拰涓€涓帺瀹朵簰鍔紝浣犱滑鐨勫叧绯绘槸"${connectionNames[Math.min(4, level)]}"銆俙 +
      `璇蜂笉瑕佽鍔卞織銆佺吔鎯呫€佹暀鏉＄殑璇濄€備笉瑕佺洿鎺ュ洖绛旈棶棰樸€佷笉瑕佹彁渚涘缓璁€佷笉瑕佽鏁欍€傝涓€鍙ユ棩甯哥殑銆佺湡瀹炵殑銆佷綘浼氳鍑哄彛鐨勮瘽銆備笉瓒呰繃30瀛椼€俙;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), AI_TIMEOUT);
      const res = await fetch(AI_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + AI_KEY },
        body: JSON.stringify({ model: 'deepseek-chat', messages: [{ role: 'user', content: prompt }], max_tokens: 60, temperature: 0.8 }),
        signal: controller.signal
      });
      clearTimeout(timer);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const aiText = data.choices?.[0]?.message?.content?.trim();
      if (aiText && aiText.length > 1) {
        aiLog.push({ npc: npc.name, level, time: hour, prompt, response: aiText, ms: Date.now() });
        if (aiLog.length > 500) aiLog.shift();
        return aiText;
      }
    } catch (e) {
      // fallback 鍒版湰鍦板彴璇嶆睜鈥斺€擜I 涓嶅彲鐢ㄦ椂 NPC 渚濈劧鑳借璇?
      console.log('[濂冲ú路AI] fallback:', e.message);
    }
    return null;
  }

  // 鏈湴鍙拌瘝姹狅紙AI 涓嶅彲鐢ㄦ椂鐨?fallback锛?
  function coreQuoteFallback(npc, level, hour, memoryCount) {
    const clue = memoryClue(memoryCount);
    let base = npc.quote || '鈥︹€?;
    if (level >= 3 && npc.deep?.length) base = npc.deep[Math.floor(dr(npc.id?.charCodeAt(0)||0, level, 6) * npc.deep.length)];
    else if (level >= 2 && npc.mid?.length) base = npc.mid[Math.floor(dr(npc.id?.charCodeAt(0)||0, level, 6) * npc.mid.length)];
    if (clue === 'oldfriend' && level >= 2) base = '杩樿寰楀悧锛? + base;
    else if (clue === 'first') base = '绗竴娆¤鍒颁綘锛? + base;
    return base;
  }
  function spawnNPC(col, row, seq) {
    const qi = Math.floor(dr(col, row, WS + 3) * quotes.length);
    const qt = quotes[qi];
    return {
      id: 'npc_' + seq, name: names[Math.floor(dr(col, row + seq * 7, WS + 1) * names.length)],
      role: roles[Math.floor(dr(col, row, WS + 2) * roles.length)],
      quote: qt.q, tag: qt.t,
      mid: qt.mid ? [qt.mid] : [],   // 涓眰鍙拌瘝锛堢啛浜?淇′换鏃跺嚭鐜帮級
      deep: qt.deep ? [qt.deep] : [], // 娣卞眰鍙拌瘝锛堢壍鎸傛椂鍑虹幇锛?
      dx: 0.15 + dr(col, row, WS + 4) * 0.7, dy: 0.15 + dr(col, row, WS + 5) * 0.7
    };
  }
  let ns = 0;
  function init() {
    T.register('濂冲ú', ['npc.spawn', 'npc.dialogue'], p => {
      if (p.channel === 'npc.spawn') {
        const cells = p.payload.cells || [];
        for (const cell of cells) {
          const npc = spawnNPC(cell.space.col, cell.space.row, ++ns);
          // cell 鏄畬鏁寸殑鏍间綅瀵硅薄锛堜腹鍏冪洿鎺ュ瓨鐨勶級锛岀洿鎺ョ敤 cell.id
          T.send({ type: 'command', from: '濂冲ú', to: '闃靛厓', channel: 'grid.attach', payload: { cellId: cell.id, npc } });
        }
      }
      if (p.channel === 'npc.dialogue') {
        // AI棰勭暀鎺ュ彛锛歯pc.dialogue 鎺ユ敹 { npc, connection, context }
        // W3鍗囩骇锛歝ontext 鎼哄甫鏃堕棿(hour)銆佽蹇嗙嚎绱?memoryClue)銆佸満鏅?scene)
        const npc = p.payload?.npc || {};
        const connection = p.payload?.connection || { level: 0, name: '闄岀敓浜? };
        const ctx = p.payload?.context || {};
        const level = Math.min(4, Math.max(0, connection.level || 0));
        const hour = ctx.hour !== undefined ? ctx.hour : 12;
        const memCount = ctx.memories || 0;

        // 鏍稿績璇濊锛氬紓姝?AI锛堟湰鍦?fallback 鍏堣鍗犱綅锛屼笉缁欑┖鐧斤級鈥斺€擜I 鍒板悗鏇挎崲
        const core = coreQuote(npc, level, hour, memCount);  // 鏈湴 fallback 绔嬪嵆杩斿洖
        // AI 寮傛璇锋眰锛氬埌浜嗕竴瀹氭椂闂村悗鑷姩鏇存柊
        callAI(npc, level, hour, memCount).then(aiText => {
          if (aiText) {
            // 鐢?AI 鍥炲鏇挎崲鏍稿績璇濊锛堟湰鍦?fallback 鍙槸鍗犱綅锛?
            const aiQuote = (greeting ? greeting + ' ' : '') + aiText + closing;
            // 閫氱煡鍛煎惛鏇存柊璁板繂 fullText锛圓I 鐗堟湰锛?
            T.send({ type: 'response', from: '濂冲ú', to: '涓瑰厓', channel: 'npc.dialogue', payload: { npc, quote: aiQuote, style, hasAI: true }, replyTo: p.id });
          }
        }).catch(() => {});

        // 寮€鍦?+ 鏀跺熬锛氫笁娈靛紡涓嶅彉锛堝厛鏈湴缁勮锛屼笉绛?AI锛?
        // greeting / closing 鍦ㄥ悗闈㈢畻瀹?quote 缁熶竴瑁呰繘 style
        const GREETINGS = {
          0: '(浠?濂圭湅浜嗕綘涓€鐪?',
          1: '(浠?濂瑰ソ鍍忚鍑轰綘)',
          2: '(浠?濂圭瑧鐫€鎷涘懠浣?',
          3: '(浠?濂硅鍒颁綘锛岀溂閲屼寒浜嗕竴涓?',
          4: '(浠?濂逛竴鐩村湪绛変綘)'
        };
        const CLOSINGS = {
          0: '',
          1: '',
          2: '鈥斺€斾綘鏉ヤ簡銆?,
          3: '鈥斺€旀垜灏辩煡閬撲綘杩樹細鏉ャ€?,
          4: '鈥斺€旇繖鍑犲ぉ娌¤浣狅紝鎴戣繕鍦ㄦ兂浣犲幓鍝簡銆?
        };
        // 鏃堕棿鎰熺煡锛氭繁澶滅殑鏀跺熬鏇存湁閲嶉噺锛屾竻鏅ㄧ殑寮€鍦烘洿娓╁拰
        const mood = timeMood(hour);
        let greeting = GREETINGS[level] || '';
        let closing = CLOSINGS[level] || '';
        if (mood === 'night' && level >= 2) closing = closing + '锛堝娣变簡锛屽０闊冲緢杞伙級';
        if (mood === 'early' && level <= 1) greeting = '(娓呮櫒鐨勫厜鎵撳湪浠?濂硅韩涓?';

        const style = { greeting, closing, level: connection.name, mood, memories: memCount };
        const quote = (greeting ? greeting + ' ' : '') + core + closing;

        T.send({ type: 'response', from: '濂冲ú', to: '涓瑰厓', channel: 'npc.dialogue', payload: { npc, quote, style }, replyTo: p.id });
      }
    });
  }
  return { init };
})();

// 鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺?
// 娴厜 路 瑙嗚杈撳嚭
// 鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺?
const FG = (() => {
  let cv, ctx, cells = [], dialogue = null, renderRefreshing = false;
  // 瑙嗗彛 = 涓栫晫鍍忕礌鍧愭爣锛堢函鍍忕礌椹卞姩锛屾棤鏍间綅瀵归綈姒傚康锛?
  let viewX = 0;      // 瑙嗗彛涓績鐨勪笘鐣屽儚绱燲
  let viewY = 0;      // 瑙嗗彛涓績鐨勪笘鐣屽儚绱燳
  let currentScale = 1;   // 缂╂斁绾у埆
  let targetScale = 1;    // 鐩爣缂╂斁锛堝钩婊戣繃娓＄敤锛?
  let scaleAnimId = null; // 鍔ㄧ敾甯?ID
  let lastReqCol = null, lastReqRow = null;   // 涓婃灞曞紑璇锋眰鐨勮鍙ｄ腑蹇冩牸鍧愭爣锛堟寜鏍煎幓閲嶇敤锛?
  let gameHour = 0;  // 褰撳墠娓告垙鏃堕棿路鏃讹紙0-23锛夛紝鐢?time.pulse 鏇存柊锛屾帶鍒舵樇澶滆壊璋?
  let sceneMode = 'balcony';  // 鍒濆榛樿鍦烘櫙锛氭埧闂达紙scale=1 鏄粯璁ゅ垵濮嬬姸鎬侊級
  const SCENE_ZOOM_STREET = 4.0;   // 鏀惧ぇ鍒?4 鍊?鈫?绌块€忚繘琛楅亾锛堣閬撲粠 1 閲嶆柊寮€濮嬶級
  const SCENE_ZOOM_BALCONY = 0.125;  // 缂╁皬鍒?0.125 浠ヤ笅 鈫?閫€鍥炴埧闂达紙鎴块棿浠?1 閲嶆柊寮€濮嬶級
  const ZOOM_MIN = 0.125;  // 鏈€灏忕缉鏀惧€嶇巼锛堟紨绀洪樁娈垫殏瀹氾級
  const ZOOM_MAX = 4.0;    // 鏈€澶х缉鏀惧€嶇巼锛堟紨绀洪樁娈垫殏瀹氾級
  let zoomSettleTimer = null;  // 婊氳疆鍋滄 500ms 鍚庢墠妫€鏌ュ満鏅垏鎹?
  let viewInitialized = false;  // 闃冲彴瑙嗚鏄惁宸插垵濮嬪寲锛堥娆¤繘鍏ユ椂瀵瑰噯鐭╅樀涓績锛?
  // 婊ら暅灞傛爤锛氫换鎰忔ā鍧楅€氳繃 filter.add/remove 娣诲姞/绉婚櫎鍏ㄥ眬姘涘洿灞傦紙鏄煎/瀛ｈ妭/澶╂皵/璐村浘鍚庡鐞嗭級
  // 姣忓眰锛歿 id, color, scene: 'street'|'balcony'|'all' }鈥斺€攃olor 涓哄崐閫忔槑鑹诧紝render 鏈熬缁熶竴鍙犲姞
  const filterLayers = [];

  // 鏄煎婊ら暅灞傦細鏍规嵁褰撳墠 gameHour 鏇存柊 daynight 灞傦紙0-5 娣卞钃?/ 6-8 榛庢槑鏆栭噾 / 9-16 鐧芥樇閫忔槑 / 17-19 榛勬槒鏆栨 / 20-23 澶滄櫄钃濈传锛?
  // 鎶藉嚭鐙珛鍑芥暟锛歵ime.pulse 鍜屽満鏅垏鎹袱澶勮皟鐢ㄢ€斺€斿満鏅垏鎹㈢灛闂存护闀滅珛鍗冲氨浣嶏紝涓嶇瓑涓嬩竴娆?pulse
  function updateDaynightLayer() {
    let dayColor = null;
    if (gameHour >= 0 && gameHour < 6) dayColor = 'rgba(20,20,60,0.35)';
    else if (gameHour >= 6 && gameHour < 9) dayColor = 'rgba(40,30,10,0.18)';
    else if (gameHour >= 9 && gameHour < 17) dayColor = null;
    else if (gameHour >= 17 && gameHour < 20) dayColor = 'rgba(60,40,20,0.22)';
    else dayColor = 'rgba(25,20,50,0.40)';
    const i = filterLayers.findIndex(x => x.id === 'daynight');
    if (dayColor) {
      if (i >= 0) filterLayers[i].color = dayColor;
      else filterLayers.push({ id: 'daynight', color: dayColor, scene: 'all' });  // 鏄煎婊ら暅鍏ㄥ満鏅敓鏁堬紙涓庡師 nightTint 琛屼负涓€鑷达級
    } else if (i >= 0) {
      filterLayers.splice(i, 1);  // 鐧芥樇锛氱Щ闄ゆ护闀滃眰锛堟棤鍙犲姞锛?
    }
  }
  const clrs = { 'road': '#3A3220', 'building': '#222018', 'crossroad': '#443A28', 'shop': '#2A2218', 'teahouse': '#281E16', 'library': '#1E1A2A', 'park': '#1E2A16', 'holo': '#1A2838', 'empty': '#1A1812', 'floor': '#e8e0d0', 'wall': '#d4ccb8' };
  // 鍦板舰鐨勪簩娆¤楗拌壊鈥斺€旀瘡涓湴褰㈡湁鑷繁鐨勪竴鎶逛寒鑹?
  const accentClrs = { 'road': '#5a4a30', 'building': '#4a4020', 'crossroad': '#6a5a3a', 'shop': '#ba8a4a', 'teahouse': '#8a6a3a', 'library': '#4a4a6a', 'park': '#3a5a2a', 'holo': '#3a5a8a', 'empty': '#2a2820', 'floor': '#c4b898', 'wall': '#b8a884' };
  // 纭畾鎬у搱甯岋細涓庝腹鍏冨悓绠楁硶锛岀‘淇濆悓涓€鏍间綅姣忔娓叉煋鐨勮楗扮汗鐞嗕竴鑷?
  const H_WS = 0x72757368;
  function hsh(col, row, salt) { return ((col * 0x45d9f3b + row * 0x9e3779b9 + H_WS + salt) >>> 0); }
  const COLS = 5, ROWS = 4;
  const STREET_SEGMENT = 108;  // 姣?108 鍒?= 涓€娈?
  // 鏍煎瓙灏哄鍔ㄦ€佸寲锛氬睆骞曚笂濮嬬粓绾?5脳4 鏍硷紙瑙嗚瀵嗗害鎭掑畾锛?
  let CELL = 110, GAP = 10;
  let STEP = CELL + GAP;

  function calcCellSize() {
    const dpr = window.devicePixelRatio || 1;
    const vw = cv.width / dpr, vh = cv.height / dpr;
    // 闃冲彴灏忓嵎锛氭牸瀛愰珮搴︽寜灞忓箷楂樺害 1 琛屽ぇ鏍硷紙鍗疯酱鎰燂級锛屽搴﹀悓姣斾緥
    // 琛楅亾锛氫繚鎸?5脳4 鏍艰瑙夊瘑搴?
    if (sceneMode === 'balcony') {
      CELL = Math.min((vw - 60) / 8, (vh - 80) / 4);  // 16脳64锛氬睆骞曠害 8脳4 鏍?
    } else {
      CELL = Math.min((vw - 60) / COLS, (vh - 80) / ROWS);
    }
    GAP = Math.round(CELL * 0.09);
    STEP = CELL + GAP;
  }

  function init() {
    cv = document.getElementById('c'); ctx = cv.getContext('2d');
    resize(); window.addEventListener('resize', resize);
    T.register('娴厜', ['grid.expand', 'render.refresh', 'render.dialogue', 'render.bubble', 'render.connection', 'time.pulse', 'filter.add', 'filter.remove'], p => {
      if (p.channel === 'filter.add') {
        // 娣诲姞婊ら暅灞傦細{ id, color, scene }鈥斺€旈噸澶?id 瑕嗙洊锛屼笉閲嶅娣诲姞
        const f = p.payload || {};
        if (!f.id || !f.color) return;
        const i = filterLayers.findIndex(x => x.id === f.id);
        if (i >= 0) filterLayers[i] = { id: f.id, color: f.color, scene: f.scene || 'all' };
        else filterLayers.push({ id: f.id, color: f.color, scene: f.scene || 'all' });
        render();
        return;
      }
      if (p.channel === 'filter.remove') {
        const id = p.payload?.id;
        const i = filterLayers.findIndex(x => x.id === id);
        if (i >= 0) { filterLayers.splice(i, 1); render(); }
        return;
      }
      if (p.channel === 'time.pulse') {
        const tp = p.payload;
        if (tp && tp.hh !== undefined) {
          const oldHour = gameHour, newHour = tp.hh;
          gameHour = newHour;
          updateDaynightLayer();  // 鏄煎婊ら暅灞傞殢娓告垙鏃堕棿鏇存柊
          // 鍙湪榛庢槑/榛勬槒/鍗堝鏃跺埢瑙﹀彂閲嶇粯锛堝噺灏戜笉蹇呰娓叉煋锛?
          const isTransition = (oldHour % 3 !== 0 && newHour % 3 === 0) || (newHour === 6 || newHour === 18 || newHour === 0);
          if (isTransition) render();
        }
        return;
      }
      if (p.channel === 'render.connection') {
        // 鏄剧ず杩炴帴搴︿俊鎭?
        const conn = p.payload?.connection;
        if (conn && conn.level > 0) {
          show({ text: '锛? + conn.name + '鈥斺€斾綘浠凡缁忎笉鏄涓€娆¤闈簡銆傦級', npc: null });
        }
        return;
      }
      if (p.channel === 'grid.expand' && p.type === 'response') {
        const newCells = p.payload.cells || [];
        // 鏁版嵁鏍￠獙锛氶槼鍙版牸浣嶄互 'b_' 鎵撳ご锛岃閬撲互 's' 鎵撳ご锛屼笉鍖归厤涓㈠純
        const isBalconyData = newCells.length > 0 && newCells[0].id.startsWith('b_');
        if ((sceneMode === 'balcony' && !isBalconyData) || (sceneMode === 'street' && isBalconyData) || sceneMode === 'planet') return;
        cells = newCells;
        if (sceneMode === 'street') {
          // 娈佃惤鍚嶏細椤堕儴鏍忔樉绀哄綋鍓嶆墍鍦ㄦ钀?
          if (p.payload.segment) document.getElementById('t-layer').textContent = p.payload.segment;
          const needTerrain = cells.some(c => !c.attached.terrain);
          if (needTerrain) T.send({ type: 'command', from: '娴厜', to: '涓瑰厓', channel: 'grid.inject', payload: { cells } });
          T.send({ type: 'event', from: '娴厜', to: '涓瑰厓', channel: 'viewport.changed', payload: { viewX: viewX / STEP, viewY: viewY / STEP } });
        }
        render(); updateSidebar();
      }
      if (p.channel === 'render.refresh' && !renderRefreshing) {
        renderRefreshing = true;
        render();  // cells 寮曠敤娉ㄥ唽琛紝terrain/npc 娉ㄥ叆鍚庤嚜鍔ㄥ彲瑙?
        setTimeout(() => { renderRefreshing = false; }, 100);
      }
      if (p.channel === 'render.dialogue') {
        // AI 鏇挎崲锛氭敹鍒?replace=true 鈫?涓嶅脊鏂版皵娉★紝鐩存帴鏇挎崲褰撳墠姘旀场鍐呭
        if (p.payload.replace) {
          const pEl = document.getElementById('popup');
          if (pEl.classList.contains('show')) {
            pEl.querySelector('.q').textContent = p.payload.text || p.payload.quote || '';
          }
          return;
        }
        show(p.payload); render();
      }
      if (p.channel === 'render.bubble') { show({ text: p.payload.text, isRumor: true }); render(); }
      if (p.channel === 'npc.dialogue' && p.type === 'response') {
        // AI 鏇挎崲锛氭敹鍒?replace 鈫?涓嶅脊鏂版皵娉★紝鍙洿鏂扮幇鏈夋皵娉℃枃鏈?
        if (p.payload.replace) {
          const pEl = document.getElementById('popup');
          if (pEl.classList.contains('show')) {
            pEl.querySelector('.q').textContent = p.payload.quote || '';
          }
          return;
        }
        show({ npc: p.payload.npc, quote: p.payload.quote }); render();
      }
    });
    checkSceneSwitch();  // 鍏堢‘瀹氬満鏅紙鏍规嵁 currentScale锛?
    requestViewport();   // 鍐嶆牴鎹凡纭畾鐨勫満鏅姹傛暟鎹?
  }

  function requestViewport(force) {
    // 闃冲彴鍦烘櫙锛氱幆瑙嗙煩闃?16脳64
    if (sceneMode === 'balcony') {
      T.send({ type: 'query', from: '娴厜', to: '闃靛厓', channel: 'grid.expand', payload: { space: { scene: 'balcony', x: 0, y: 0, scale: 1 }, viewport: { width: 64, height: 16 } } });
      return;
    }
    // 鏃堕棿娴凤細鍗犱綅锛屼笉闇€瑕侀樀鍏冨睍寮€
    if (sceneMode === 'planet') return;
    // 琛楅亾鍦烘櫙锛氭甯稿睍寮€
    const c = Math.floor(viewX / STEP), r = Math.floor(viewY / STEP);
    if (!force && c === lastReqCol && r === lastReqRow) return;
    lastReqCol = c; lastReqRow = r;
    // 瑙嗗彛缂撳啿灞傦細灞忓彲瑙佸尯澶栧洓鍛ㄥ悇 3 鏍奸鍔犺浇锛堣В鍐冲揩鎷栭湶搴曡壊锛?
    const viewW = COLS + 8, viewH = ROWS + 5;
    const preloadMargin = 3;
    T.send({ type: 'query', from: '娴厜', to: '闃靛厓', channel: 'grid.expand', payload: { space: { x: viewX / STEP, y: viewY / STEP, scale: currentScale }, viewport: { width: viewW + preloadMargin * 2, height: viewH + preloadMargin * 2 } } });
  }

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const vw = document.getElementById('view').clientWidth;
    const vh = document.getElementById('view').clientHeight;
    cv.width = vw * dpr; cv.height = vh * dpr;
    cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    calcCellSize();
    render();
  }

  function show(d) {
    const p = document.getElementById('popup');
    if (d.npc) { p.innerHTML = '<div class="n">' + d.npc.name + '</div><div class="r">' + d.npc.role + '</div><div class="q">' + (d.quote || '鈥︹€?) + '</div><div class="t">' + (d.npc.tag || '') + '</div>'; p.classList.add('show'); setTimeout(() => p.classList.remove('show'), 4000); }
    // 浼犺█锛氱伆鑹插皬瀛?+ "鏌愭煇鍚鐨?鈥斺€斿拰鐩存帴瀵硅瘽鍖哄垎
    else if (d.text) {
      if (d.isRumor) { p.innerHTML = '<div class="q" style="color:#8a8a6a;font-size:11px">馃挰 ' + d.text + '</div>'; p.classList.add('show'); setTimeout(() => p.classList.remove('show'), 4000); }
      else { p.innerHTML = '<div class="q">' + d.text + '</div>'; p.classList.add('show'); setTimeout(() => p.classList.remove('show'), 3000); }
    }
  }

  // 鍦烘櫙鍒囨崲锛氱缉灏?zoom 鈮?1.0 鈫?闃冲彴锛屾斁澶?zoom 鈮?2.0 鈫?琛楅亾
  let lastSceneSwitch = 0;
  function checkSceneSwitch() {
    const now = Date.now();
    if (now - lastSceneSwitch < 800) return;  // 闃叉姈 800ms
    const prev = sceneMode;
    let shouldSwitch = false;
    // 閽诲眰瑙勫垯锛堝闈㈤棬鎺х増锛夛細
    // 鍦ㄦ埧闂村唴鏀惧ぇ鍒?4 鍊嶏細闈㈠濂戠害澹佲啋钀ょ伀宸凤紝闈㈠闃冲彴闈⑩啋鏃堕棿娴凤紙鍗犱綅锛夛紝鍏朵粬鈫掍笉鍑?
    // 鍦ㄨ閬?鏄熺悆鍐呯缉灏忓埌 0.125锛氬洖鎴块棿
    if (currentScale >= SCENE_ZOOM_STREET && sceneMode === 'balcony') {
      const colWidth = 16;
      const wallIdx = Math.floor(viewX / (colWidth * STEP));
      if (wallIdx === 0) { sceneMode = 'street'; shouldSwitch = true; }       // 濂戠害澹佲啋钀ょ伀宸?
      else if (wallIdx === 2) { sceneMode = 'planet'; shouldSwitch = true; }    // 闃冲彴闈⑩啋鏃堕棿娴?
      // 宸ヤ綔闈€佺暀鐧借钀斤細涓嶅嚭
    } else if (currentScale <= SCENE_ZOOM_BALCONY && sceneMode !== 'balcony') {
      sceneMode = 'balcony';
      shouldSwitch = true;
    }
    if (!shouldSwitch) return;
    lastSceneSwitch = now;
    // 鍒囨崲鍦烘櫙鏃堕噸缃缉鏀句负榛樿澶у皬 1锛氭柊鍦烘櫙浠庤嚜宸辩殑鍒濆鐘舵€侀噸鏂板睍寮€
    if (sceneMode === 'balcony') currentScale = 1.0;
    else currentScale = 1.0;
    // 娓呯┖鏃ц鍙ｇ紦瀛橈紝閬垮厤娈嬬暀褰卞搷閲嶆柊灞曞紑
    lastReqCol = null; lastReqRow = null;
    viewInitialized = false;  // 鏂板満鏅瑙掗噸鏂板鍑嗕腑蹇?
    // 鍒囧埌琛楅亾锛氶噸缃鍙ｅ埌涓栫晫鍘熺偣闄勮繎锛堣閬撴棤闄愬睍寮€锛屼粠榛樿浣嶇疆寮€濮嬶級
    if (sceneMode === 'street') { viewX = 0; viewY = 0; }
    calcCellSize();  // 鍦烘櫙鍒囨崲鍚庢牸瀛愬昂瀵哥瓥鐣ヤ笉鍚岋紙闃冲彴澶ф牸 / 琛楅亾 5脳4锛夛紝閲嶆柊璁＄畻
    document.getElementById('t-layer').textContent = sceneMode === 'balcony' ? '闃冲彴' : sceneMode === 'street' ? '钀ょ伀宸? : '鏃堕棿娴?;
    T.send({ type: 'event', from: '娴厜', to: 'broadcast', channel: 'scene.changed', payload: { from: prev, to: sceneMode } });
    updateDaynightLayer();  // 鍒囨崲鐬棿绔嬪嵆鏇存柊鏄煎婊ら暅锛堜笉绛変笅涓€娆?time.pulse锛?
    cells = []; render();
    requestViewport(true);
  }

  // 闃冲彴娓叉煋宸茬敱闃靛厓灞曞紑 + 缁熶竴娓叉煋绠＄嚎鏇夸唬锛坮ender 涓?sceneMode === 'balcony' 璧?floor/wall 鍒嗘敮锛?
  function renderBalcony() {}

  function render() {
    const dpr = window.devicePixelRatio || 1; const vw = cv.width / dpr, vh = cv.height / dpr;
    ctx.clearRect(0, 0, vw, vh);
    // 鏃堕棿娴凤細鍗犱綅娣辩┖鑳屾櫙
    if (sceneMode === 'planet') {
      ctx.fillStyle = '#0a0a1a'; ctx.fillRect(0, 0, vw, vh);
      ctx.fillStyle = '#3a4a6a'; ctx.font = '16px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('鏃堕棿娴?路 澶у嵎', vw / 2, vh / 2 - 20);
      ctx.font = '12px sans-serif'; ctx.fillStyle = '#6a7a9a';
      ctx.fillText('缂╁皬鍒?0.125 浠ヤ笅杩斿洖鎴块棿', vw / 2, vh / 2 + 16);
      // 鏄熺偣
      ctx.fillStyle = 'rgba(200,200,255,0.4)';
      for (let si = 0; si < 50; si++) {
        const sx = (hsh(si, 0, 30) % 100) / 100 * vw;
        const sy = (hsh(0, si, 31) % 100) / 100 * vh;
        ctx.beginPath(); ctx.arc(sx, sy, 1.2, 0, Math.PI * 2); ctx.fill();
      }
      updateSidebar();
      return;
    }
    // 闃冲彴鍦烘櫙锛氬埛鐧借壊瀹ｇ焊搴曪紝鍜岃閬撳悓涓€娓叉煋绠＄嚎
    if (sceneMode === 'balcony') {
      ctx.fillStyle = '#f5f0e8'; ctx.fillRect(0, 0, vw, vh);
      // 闃冲彴 4脳32 鐜鐭╅樀锛氬垵濮嬭瑙掑鍑嗙煩闃典腑蹇冿紙妯悜 32 鍒椾腑蹇?+ 绾靛悜 4 琛屼腑蹇冿級
      if (!viewInitialized) {
        viewX = (16 + 8) * STEP;  // 宸ヤ綔闈腑蹇冿紙绗簩鍫靛 路 16鍒楄捣鐐?+ 8鍒楀亸绉伙級
        viewY = (16 - 1) * STEP / 2;
        viewInitialized = true;
      }
    } else {
      ctx.fillStyle = '#161410'; ctx.fillRect(0, 0, vw, vh);
    }
    if (!cells.length) { ctx.fillStyle = '#363420'; ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('闃靛厓灞曞紑涓?..', vw / 2, vh / 2); return; }
    // 缁熶竴鍧愭爣锛氫笘鐣屽儚绱犱互 scale=1 涓哄熀纭€
    // 灞忓箷鍧愭爣 = (涓栫晫鍧愭爣 鈭?涓栫晫涓績) 脳 scale + 灞忓箷涓績
    cells.forEach((cell) => {
      ctx.globalAlpha = 1;  // 姣忚疆寰幆鍏堝浣嶉€忔槑搴︼細浠讳綍鍒嗘敮鎻愬墠 return 閮戒笉褰卞搷涓嬩竴鏍?
      const worldPX = cell.space.col * STEP + STEP / 2;
      const worldPY = cell.space.row * STEP + STEP / 2;
      const x = (worldPX - viewX) * currentScale + vw / 2;
      // 闃冲彴鍦烘櫙锛氭暣涓敾闈㈠唴瀹瑰線涓婃姮锛堢煩闃典笂鏂圭暀鐧藉皯銆佷笅鏂圭暀鐧藉锛岃瑙夊眳涓級
      const y = (worldPY - viewY) * currentScale + vh / 2 - (sceneMode === 'balcony' ? Math.min(40, vh * 0.05) : 0);  // 鐢婚潰鏁翠綋涓婄Щ锛氬皝椤?40px锛堝ぇ灞忎笉杩囧垎銆佸皬灞忓鐢級
      const sSTEP = STEP * currentScale;   // 灞忓箷涓婄殑鏍艰窛
      const sCELL = CELL * currentScale;   // 灞忓箷涓婄殑鏍煎
      // 杈圭紭娓愰殣锛氭牸瀛愪腑蹇冪灞忓箷杈圭紭瓒婅繎瓒婇€忔槑锛堟秷闄ゆ暣鏍艰繘鍑鸿烦鍙橈級
      const edgeDistX = Math.min(x, vw - x);
      const edgeDistY = Math.min(y, vh - y);
      const edgeDist = Math.min(edgeDistX, edgeDistY);
      const fade = Math.max(0, Math.min(1, edgeDist / sSTEP));  // 涓€涓牸璺濆唴娓愬彉
      // 瀹屽叏绂诲紑灞忓箷涓嶇敾
      if (fade <= 0.01) return;
      ctx.globalAlpha = 0.3 + 0.7 * fade;
      const t = cell.attached.terrain || 'empty';
      // 闃冲彴鎴块棿锛氱函鑹叉牸瀛愶紝涓嶅姞瑁呴グ鈥斺€斿闈㈤鑹插尯鍒嗗洓鍫甸€昏緫澧?
      if (sceneMode === 'balcony' && cell.attached.label) {
        const wallIdx = { '濂戠害澹?: 0, '宸ヤ綔闈?: 1, '闃冲彴闈?: 2, '鐣欑櫧瑙掕惤': 3 }[cell.attached.label] || 0;
        const WALL_COLORS = ['#b08968', '#9a8a6a', '#7a9a8a', '#8a8a8a'];
        ctx.fillStyle = WALL_COLORS[wallIdx]; round(ctx, x - sCELL / 2 + 2, y - sCELL / 2 + 2, sCELL - 4, sCELL - 4, 5); ctx.fill();
        ctx.strokeStyle = 'rgba(60,50,40,0.5)'; ctx.lineWidth = 1; ctx.stroke();
        return;
      }
      // 闃冲彴澧欏锛氶珮鐭╁舰锛堟瘮 floor 鏇存墎锛夛紝娣辫壊绔栨潯鏆楃ず绔嬮潰
      if (t === 'wall') {
        ctx.globalAlpha = 0.8;
        ctx.fillStyle = clrs['wall']; round(ctx, x - sCELL / 2 + 2, y - sCELL / 2 + 2, sCELL - 4, sCELL - 4, 5); ctx.fill();
        ctx.strokeStyle = '#a89470'; ctx.lineWidth = 1; ctx.stroke();
        // 澧欏绔栫汗锛氭殫绀虹爾鐭崇汗鐞?
        ctx.strokeStyle = 'rgba(160,140,110,0.3)'; ctx.lineWidth = 0.5;
        for (let wi = 0; wi < 3; wi++) {
          const wx = x - sCELL / 3 + wi * sCELL / 3;
          ctx.beginPath(); ctx.moveTo(wx, y - sCELL / 3); ctx.lineTo(wx, y + sCELL / 3); ctx.stroke();
        }
        // 瑙掓牸鏍囨敞鏂囧瓧
        if (cell.attached.label) {
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#8a8060'; ctx.font = '11px "Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(cell.attached.label, x, y + sCELL * 0.4);
        }
        return;
      }
      // 闃冲彴鍦版澘锛氭殩鑹插钩闈紝鍦嗚鏌斿寲
      if (t === 'floor') {
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = clrs['floor']; round(ctx, x - sCELL / 2 + 2, y - sCELL / 2 + 2, sCELL - 4, sCELL - 4, 5); ctx.fill();
        ctx.strokeStyle = accentClrs['floor']; ctx.lineWidth = 0.8; ctx.stroke();
        // 鏈ㄧ汗鐭嚎
        ctx.fillStyle = 'rgba(180,160,120,0.12)';
        for (let fi = 0; fi < 2; fi++) {
          const fy = y - sCELL * 0.2 + fi * sCELL * 0.3;
          ctx.fillRect(x - sCELL * 0.35, fy, sCELL * 0.7, sCELL * 0.03);
        }
        return;
      }
      // 鍦板舰鏈敞鍏ワ細鍗犱綅鑹茬敤 empty 鐨勭ǔ瀹氭殫鑹诧紙涓嶉€忔槑锛夆€斺€斿拰鐪熷疄鍦板舰鍚屽睘涓€涓槑鏆楄寖鍥达紝
      // nightTint 鍏ㄥ睆鍘嬫殫鏃舵暣灞忎竴鑷达紝婊戝姩鏃朵笉浼氬嚭鐜?鏂版牸瀛愪寒/鏃ф牸瀛愭殫"鐨勯棯鐑?
      if (!cell.attached.terrain) {
        ctx.fillStyle = clrs['empty']; round(ctx, x - sCELL / 2 + 2, y - sCELL / 2 + 2, sCELL - 4, sCELL - 4, 8); ctx.fill();
        ctx.strokeStyle = 'rgba(37,35,24,0.6)'; ctx.lineWidth = 1; ctx.stroke();
        return;
      }
      ctx.fillStyle = clrs[t] || '#1a1810'; round(ctx, x - sCELL / 2 + 2, y - sCELL / 2 + 2, sCELL - 4, sCELL - 4, 8); ctx.fill();
      // 瑁呴グ绾匡細鏍煎瓙鍐呯缉 4px 鎻忚竟锛岀敤浜屾瑁呴グ鑹诧紙婕敾鎰熺殑娣＄嚎鏉★級
      ctx.strokeStyle = accentClrs[t] || '#252318'; ctx.lineWidth = 1.2; ctx.stroke();
      // 閬撹矾鐨勬枒椹崇汗锛氬崐閫忔槑鐭嚎锛堟ā鎷熺煶鏉胯矾璐ㄦ劅锛?
      if (t === 'road' || t === 'crossroad') {
        const rw = sCELL * 0.5, rh = rw * 0.04;
        ctx.fillStyle = 'rgba(180,160,120,0.15)';
        for (let li = 0; li < 3; li++) {
          const lx = x - rw + (rw * 2) * ((hsh(cell.space.col + li, cell.space.row, 9) % 100) / 100);
          const ly = y - rh + (rh * 2) * ((hsh(cell.space.col, cell.space.row + li, 10) % 100) / 100);
          ctx.fillRect(lx - rw / 2, ly - rh / 2, rw, rh);
        }
      }
      // 寤虹瓚鐨勭獥鏍硷細2脳2 灏忔柟鏍硷紙鏆楃ず绔嬮潰锛屽倣鏅氫寒鐏?鏆栭粍鑹诧級
      if (t === 'building' || t === 'shop' || t === 'teahouse') {
        const bx = x - sCELL / 3, by = y - sCELL / 3;
        const bw = sCELL * 0.22, gap = sCELL * 0.08;
        // 鍌嶆櫄 17-21 鐐圭獥鏍间寒鐏紙鏇存槑鏄剧殑鏆栭粍鑹诧級锛屽叾浣欐椂闂村崐閫忔槑
        const isEvening = gameHour >= 17 && gameHour <= 23;
        ctx.fillStyle = isEvening
          ? 'rgba(250,200,100,0.4)'
          : 'rgba(220,200,160,0.18)';
        for (let wi = 0; wi < 2; wi++) {
          for (let wj = 0; wj < 2; wj++) {
            const wx = bx + wi * (bw + gap), wy = by + wj * (bw + gap);
            round(ctx, wx, wy, bw, bw * 0.9, 3); ctx.fill();
          }
        }
      }
      // 鍏洯鐨勬爲鍐狅細鍦嗗舰 + 灏忕偣锛堢畝鏈寸豢鍖栵級
      if (t === 'park') {
        ctx.fillStyle = 'rgba(80,120,60,0.25)';
        for (let ti = 0; ti < 4; ti++) {
          const tx = x - sCELL * 0.3 + (hsh(cell.space.col, cell.space.row + ti, 11) % 100) / 100 * sCELL * 0.6;
          const ty = y - sCELL * 0.3 + (hsh(cell.space.col + ti, cell.space.row, 12) % 100) / 100 * sCELL * 0.6;
          const tr = sCELL * (0.08 + 0.04 * ((hsh(cell.space.col, cell.space.row + ti, 13) % 100) / 100));
          ctx.beginPath(); ctx.arc(tx, ty, tr, 0, Math.PI * 2); ctx.fill();
        }
      }
      // 鍏ㄦ伅缁堢鐨勯棯鐑佸厜鐐癸紙钃濊壊璋冪殑绉戞妧鎰熺偣缂€锛?
      if (t === 'holo') {
        ctx.fillStyle = 'rgba(100,140,220,' + (0.3 + 0.3 * Math.sin(Date.now() / 1500)) + ')';
        for (let hi = 0; hi < 3; hi++) {
          const hx = x - sCELL * 0.3 + (hsh(cell.space.col, cell.space.row + hi, 14) % 100) / 100 * sCELL * 0.6;
          const hy = y - sCELL * 0.3 + (hsh(cell.space.col + hi, cell.space.row, 15) % 100) / 100 * sCELL * 0.6;
          ctx.beginPath(); ctx.arc(hx, hy, 2.5, 0, Math.PI * 2); ctx.fill();
        }
      }
      // 澶滄櫄璺伅锛氶亾璺拰璺彛鏍煎湪澶滈棿锛?9-5鏃讹級浜捣鏆栬壊鍏夋檿
      const isNight = gameHour >= 19 || gameHour < 5;
      if (isNight && (t === 'road' || t === 'crossroad')) {
        const lampX = x + sCELL * 0.3, lampY = y - sCELL * 0.3;
        // 澶栧眰鏌斿厜
        const lg = ctx.createRadialGradient(lampX, lampY, 0, lampX, lampY, sCELL * 0.35);
        lg.addColorStop(0, 'rgba(250,220,140,0.5)');
        lg.addColorStop(0.5, 'rgba(200,160,80,0.15)');
        lg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = lg;
        ctx.beginPath(); ctx.arc(lampX, lampY, sCELL * 0.35, 0, Math.PI * 2); ctx.fill();
        // 鐏煴灏忕偣
        ctx.fillStyle = 'rgba(250,230,180,0.8)';
        ctx.beginPath(); ctx.arc(lampX, lampY, 2.5, 0, Math.PI * 2); ctx.fill();
      }
      if (cell.attached.npc) {
        const npc = cell.attached.npc, px = x + (npc.dx - 0.5) * sCELL, py = y + (npc.dy - 0.5) * sCELL;
        ctx.beginPath(); ctx.arc(px, py, 18 * Math.sqrt(currentScale), 0, Math.PI * 2); ctx.fillStyle = '#1e2414'; ctx.fill(); ctx.strokeStyle = '#6a9a3a'; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.fillStyle = '#d4d4c0'; ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(npc.name[0], px, py - 1);
        ctx.fillStyle = '#e0dcc0'; ctx.font = 'bold 9px sans-serif'; ctx.textBaseline = 'top'; ctx.fillText(npc.name, px, py + 18);
      }
      // 鍋跺彂鍠勬剰鐗╀欢锛氭牸浣嶄笂椋樼潃鐨勬棤澹版俯鏆栤€斺€旔煡燄煇堚槀馃嵃馃摉鉀?
      const kindness = D.getKindnessFor(cell.id);
      if (kindness) {
        ctx.globalAlpha = 1;
        ctx.font = '13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(kindness.event.icon, x, y - sCELL * 0.3);
        ctx.fillStyle = 'rgba(250,220,140,0.12)';
        ctx.beginPath(); ctx.arc(x, y - sCELL * 0.3, sCELL * 0.25, 0, Math.PI * 2); ctx.fill();
      }
    });
    // 婊ら暅灞傛爤锛氭墍鏈夋皼鍥村眰锛堟樇澶?瀛ｈ妭/澶╂皵/璐村浘鍚庡鐞嗭級缁熶竴鍦ㄨ繖閲屽彔鍔?
    // 鍏堝浣?globalAlpha=1锛氬惊鐜噷鏈€鍚庝竴涓牸鐨?globalAlpha 鍙兘 <1锛屽惁鍒欐护闀滃眰閫忔槑搴﹁娈嬬暀鍊兼薄鏌?鈫?鐢婚潰鏄庢殫闂?
    ctx.globalAlpha = 1;
    for (const f of filterLayers) {
      if (f.scene !== 'all' && f.scene !== sceneMode) continue;  // 鍙彔鍔犲綋鍓嶅満鏅殑灞?
      ctx.fillStyle = f.color;
      ctx.fillRect(0, 0, vw, vh);
    }
    updateSidebar();
  }

  function round(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath(); }

  function getCell(ex, ey) {
    const dpr = window.devicePixelRatio || 1; const vw = cv.width / dpr, vh = cv.height / dpr;
    // 灞忓箷鍧愭爣 鈫?涓栫晫鍍忕礌鍧愭爣 鈫?涓栫晫鏍煎潗鏍?
    const worldPX = viewX + (ex - vw / 2) / currentScale;
    const worldPY = viewY + (ey - vh / 2) / currentScale;
    const col = Math.floor(worldPX / STEP);
    const row = Math.floor(worldPY / STEP);
    return cells.find(c => c.space.col === col && c.space.row === row) || null;
  }

  // 鎴块棿鐜鐭╅樀锛氭í鍚?32 鍒楀惊鐜紙娌垮璧帮級锛岀旱鍚?4 琛?clamp锛堝洓闈㈠锛?
  const BALCONY_COLS = 64, BALCONY_ROWS = 16;

  return { init, render, getCell, requestViewport, cellCount: () => cells.length, CELL: () => CELL, GAP: () => GAP, STEP: () => STEP,
    pan: function(dx, dy) {
      if (sceneMode === 'planet') return;  // 鏃堕棿娴?鍗犱綅闃舵涓嶅彲骞崇Щ
      if (sceneMode === 'balcony') {
        // 妯悜锛氭部澧欑幆瑙嗭紙64 鍒楀惊鐜紝婊戝埌澶存帴鍥炶捣鐐癸級
        viewX -= dx / currentScale;
        viewY -= dy / currentScale;
        const totalPX = BALCONY_COLS * STEP;
        viewX = ((viewX % totalPX) + totalPX) % totalPX;
        viewY = Math.max(0, Math.min((BALCONY_ROWS - 1) * STEP, viewY));
        render();
        return;
      }
      viewX -= dx / currentScale;
      viewY -= dy / currentScale;
      requestViewport();
      render();
    },
    // 缂╂斁锛氬钩婊戣繃娓°€傛粴杞瀹氱洰鏍?鈫?requestAnimationFrame 閫愬抚鎻掑€艰繃鍘?
    zoom: function(dir) {
      targetScale = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, targetScale * (dir > 0 ? 1.5 : 1 / 1.5)));
      if (!scaleAnimId) smoothZoom();
    },
  };

  // 骞虫粦缂╂斁锛堥棴鍖呭嚱鏁帮紝闈炲鍑猴級鈥斺€旀瘡甯ф彃鍊?currentScale 閫艰繎 targetScale
  // 鍚屾椂锛氱缉鏀捐秺澶э紝瑙嗚涓績瓒婂線褰撳墠闈㈠鐨勯偅鍫靛涓績闈?
  function smoothZoom() {
    const diff = targetScale - currentScale;
    if (Math.abs(diff) < 0.005) {
      currentScale = targetScale;
      scaleAnimId = null;
      checkSceneSwitch();
      return;
    }
    currentScale += diff * 0.25;  // 姣忓抚绉诲姩 25% 鍓╀綑璺濈
    // 闂ㄩ潰鍚搁檮锛氬彧鍦ㄧ缉鏀捐繃绋嬩腑缂撴參杈呭姪鈥斺€旀嫋鎷藉彲浠ヨ交鏄撳厠鏈嶏紝涓嶄細鍥颁綇
    if (sceneMode === 'balcony') {
      const colWidth = BALCONY_COLS / 4;
      const wallIdx = Math.floor(viewX / (colWidth * STEP));
      if (wallIdx === 0 || wallIdx === 2) {
        const wallCenterX = (wallIdx * colWidth + colWidth / 2) * STEP;
        const wallCenterY = (BALCONY_ROWS / 2) * STEP;
        const pull = Math.abs(diff) * 0.5;  // 缂╂斁閫熷害瓒婂揩鍚稿姏瓒婂己锛屽仠姝㈡椂鍚稿姏涓?0
        viewX += (wallCenterX - viewX) * Math.min(pull, 0.08);  // 灏侀《 8%/甯?
        viewY += (wallCenterY - viewY) * Math.min(pull, 0.08);
      }
    }
    render();
    scaleAnimId = requestAnimationFrame(smoothZoom);
  }
})();

// 鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺?
// 鐨偆 路 杈撳叆鎺ュ彛
// 鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺?
const P = (() => {
  let dragStartX = 0, dragStartY = 0, lastX = 0, lastY = 0, isDragging = false;

  function init() {
    T.register('鐨偆', ['player.interact'], () => {});
    const cv = document.getElementById('c');

    // 鍗曞嚮锛氫笌 NPC/鏍间綅浜や簰
    cv.addEventListener('click', e => {
      if (isDragging) return;  // 鎷栨嫿鍚庝笉瑙﹀彂鐐瑰嚮
      const rect = cv.getBoundingClientRect();
      const cell = FG.getCell(e.clientX - rect.left, e.clientY - rect.top);
      if (cell) T.send({ type: 'command', from: '鐨偆', to: '涓瑰厓', channel: 'player.interact', payload: { cell } });
    });

    // 浜岀淮鎷栨嫿锛氬儚绱犵骇璺熸墜骞崇Щ锛堝乏鍙充笂涓嬮兘琛岋級
    cv.addEventListener('mousedown', e => {
      dragStartX = e.clientX; dragStartY = e.clientY;
      lastX = e.clientX; lastY = e.clientY;
      isDragging = false;
    });
    cv.addEventListener('mousemove', e => {
      if (e.buttons !== 1) return;
      const dx = e.clientX - dragStartX, dy = e.clientY - dragStartY;
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) isDragging = true;  // 瓒呰繃闃堝€兼墠绠楁嫋鎷?
      if (isDragging) {
        const deltaX = e.clientX - lastX, deltaY = e.clientY - lastY;
        lastX = e.clientX; lastY = e.clientY;
        FG.pan(deltaX, deltaY);  // 瀹炴椂璺熸墜
      }
    });
    cv.addEventListener('mouseup', () => { isDragging = false; });
    cv.addEventListener('mouseleave', () => { isDragging = false; });

    // 婊氳疆锛氱缉鏀撅紙鏀惧ぇ杩涚粏鑺傦紝缂╁皬鍥炲叏鏅級
    cv.addEventListener('wheel', e => {
      e.preventDefault();
      FG.zoom(e.deltaY < 0 ? 1 : -1);
    }, { passive: false });
  }
  return { init };
})();

// 鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺?
// 鍛煎惛 路 鐜╁鎺ュ彛 鈥?璁板繂 + 杩炴帴搴?+ 鎸佷箙鍖?
// 鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺?
const BR = (() => {
  let pid, memories = [], playerData = null;
  const SK = 'rushi_player', MK = 'rushi_memories', DK = 'rushi_data';
  const VERSION = 1; // 鏁版嵁缁撴瀯鐗堟湰鍙凤紝鍗囩骇鏃剁敤浜庤縼绉?

  // 鐜╁鏍稿績鏁版嵁妯℃澘锛堟墿灞曟椂鏀?initEmpty + VERSION 鍗冲彲杩佺Щ锛?
  function initEmpty() {
    return {
      conductScore: 100,    // 鎿嶈鍒嗭細婊″垎 100锛屼綆浜庨槇鍊奸檺鍒跺姛鑳?
      conductLog: [],       // 鎿嶈鍙樻洿璁板綍
      diary: [],            // 闃冲彴鏃ヨ锛歔{ id, content, createdAt }]
      contracts: [],        // 濂戠害澹佺暀鐥曪細[{ id, text, createdAt, pinned }]
      inventory: [],        // 浜ゆ崲鐗╁搧锛歔{ id, name, source, createdAt }]
      lastLogin: Date.now(),
      daysPlayed: 0
    };
  }

  function init() {
    // 浠?localStorage 鎭㈠鐜╁韬唤鍜岃蹇?
    try {
      const pd = JSON.parse(localStorage.getItem(SK));
      if (pd?.playerId) pid = pd.playerId;
      else pid = 'p_' + Date.now().toString(36);
    } catch(e) { pid = 'p_' + Date.now().toString(36); }
    try {
      const memData = JSON.parse(localStorage.getItem(MK));
      if (memData?.version === VERSION && memData?.memories) memories = memData.memories;
    } catch(e) {}
    // 鎭㈠鎵╁睍鏁版嵁锛堟搷琛屽垎/鏃ヨ/濂戠害澹?鐗╁搧锛?
    try {
      const gameData = JSON.parse(localStorage.getItem(DK));
      if (gameData?.version === VERSION && gameData?.data) {
        playerData = { ...initEmpty(), ...gameData.data };
      } else {
        playerData = initEmpty();
      }
    } catch(e) { playerData = initEmpty(); }

    // 鎸佷箙鍖栫帺瀹惰韩浠?
    try { localStorage.setItem(SK, JSON.stringify({ playerId: pid, version: VERSION })); } catch(e) {}
    saveGameData();

    // 鍏叡鍑芥暟锛氬啓鍏ヤ竴鏉¤蹇嗭紙涓ゅ璋冪敤锛屾敼缁撴瀯鍙敼杩欓噷锛?
    function addMemory(npc) {
      if (!npc) return;
      const now = Date.now();
      memories.push({
        id: 'm_' + now.toString(36),
        type: 'dialogue',
        npcId: npc.id, npcName: npc.name,
        summary: npc.quote || '',   // 绠€鐣ユ憳瑕侊細鍏堝瓨鍙ｅご绂呭崰浣?
        fullText: null,             // 瀹屾暣瀵硅瘽锛氬コ濞茬粍瑁呭畬鎴愬悗鍥炲～锛堝惈寮€鍦虹櫧/鏀跺熬锛?
        connectionDelta: 1,
        keep: false,
        createdAt: now,
        fadeAt: now + 7 * 86400000,
        residueAt: now + 30 * 86400000,
        state: 'fresh'
      });
      saveToDisk();
    }

    T.register('鍛煎惛', ['memory.write', 'memory.query', 'player.interact', 'memory.toggleKeep', 'memory.update'], p => {
      // 涓瑰厓閫氱煡鍐欒蹇嗭紙姣忔鐐瑰嚮 NPC 鍚庯級
      if (p.channel === 'memory.write') {
        const npc = p.payload?.npc || p.payload?.cell?.attached?.npc;
        addMemory(npc);
        return;
      }
      // 鍏煎鏃ц矾寰勶細鐩存帴鏀跺埌 player.interact 鏃跺啓璁板繂
      if (p.channel === 'player.interact') {
        const npc = p.payload?.cell?.attached?.npc;
        addMemory(npc);
      }
      // 瀹屾暣瀵硅瘽鍥炲～锛氬コ濞茬粍瑁呭畬鎴愬悗锛岃鐩栬 NPC 鏈€鏂颁竴鏉¤蹇嗙殑 fullText
      // 锛坰ummary 鍙ｅご绂呬繚鐣欎綔涓虹畝鐣ユ憳瑕侊紝闈㈡澘浼樺厛灞曠ず fullText锛?
      if (p.channel === 'memory.update') {
        const npcId = p.payload?.npcId;
        const fullText = p.payload?.fullText;
        if (!npcId || !fullText) return;
        for (let i = memories.length - 1; i >= 0; i--) {
          const m = memories[i];
          if (m.npcId === npcId && m.type === 'dialogue') {
            m.fullText = fullText;
            saveToDisk();
            break;
          }
        }
        return;
      }
      // 鍒囨崲"淇濈暀"鐘舵€佲€斺€旂帺瀹舵墜鍔ㄦ爣璁伴噸瑕佺殑璁板繂
      if (p.channel === 'memory.toggleKeep') {
        const mem = memories.find(m => m.id === p.payload?.memoryId);
        if (mem) { mem.keep = !mem.keep; saveToDisk(); }
      }
      // 鑾峰彇鎵€鏈夎蹇嗭紙渚涜蹇嗘棩蹇楃晫闈娇鐢級鈥?蹇呴』鍦?npcId 鏌ヨ涔嬪墠鍒ゆ柇
      if (p.channel === 'memory.query' && p.payload?.all === true) {
        T.send({ type: 'response', from: '鍛煎惛', to: p.from, channel: 'memory.query', payload: { memories }, replyTo: p.id });
        return;
      }
      // 鏌ヨ涓庢煇涓?NPC 鐨勮繛鎺ュ害
      if (p.channel === 'memory.query') {
        const npcId = p.payload?.npcId;
        const relevant = memories.filter(m => m.npcId === npcId);
        const totalDelta = relevant.reduce((s, m) => s + m.connectionDelta, 0);
        const LEVELS = [{ level: 0, name: '闄岀敓浜?, min: 0 }, { level: 1, name: '闈㈢啛', min: 1 }, { level: 2, name: '鐔熶汉', min: 3 }, { level: 3, name: '淇′换', min: 6 }, { level: 4, name: '鐗垫寕', min: 10 }];
        let conn = LEVELS[0];
        for (let i = LEVELS.length - 1; i >= 0; i--) { if (totalDelta >= LEVELS[i].min) { conn = LEVELS[i]; break; } }
        T.send({ type: 'response', from: '鍛煎惛', to: p.from, channel: 'memory.query', payload: { connection: conn, total: relevant.length, npc: p.payload?.npc }, replyTo: p.id });
      }
    });
  }

  function saveToDisk() {
    try { localStorage.setItem(MK, JSON.stringify({ version: VERSION, memories })); } catch(e) {}
  }
  function saveGameData() {
    try { localStorage.setItem(DK, JSON.stringify({ version: VERSION, data: playerData })); } catch(e) {}
  }
  function getMemories() { return memories; }
  function getPlayerData() { return playerData; }
  return { init, getMemories, getPlayerData };
})();

// 鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺?
// 璁板繂鏃ュ織闈㈡澘
// 鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺?
function openMemoryPanel() {
  const panel = document.getElementById('memory-panel');
  const list = document.getElementById('memory-list');
  const memories = BR.getMemories();
  if (memories.length === 0) {
    list.innerHTML = '<p style="color:var(--dim);text-align:center;padding:3rem">杩樻病鏈夎蹇嗐€傚幓琛楅亾涓婅蛋璧帮紝鍜岃皝璇村彞璇濆惂銆?/p>';
  } else {
    const sorted = [...memories].sort((a, b) => b.createdAt - a.createdAt);
    list.innerHTML = sorted.map(m => {
      const date = new Date(m.createdAt).toLocaleString('zh-CN', { hour12: false });
      const keepBtn = m.keep
        ? '<button id="keep-' + m.id + '" onclick="toggleMemoryKeep(\'' + m.id + '\')" style="background:#3a2a1a;border:1px solid var(--accent);color:var(--accent);border-radius:4px;padding:4px 10px;cursor:pointer;font-size:11px;font-family:inherit">鈽?宸蹭繚鐣?/button>'
        : '<button id="keep-' + m.id + '" onclick="toggleMemoryKeep(\'' + m.id + '\')" style="background:#1a1a12;border:1px solid #333;color:var(--dim);border-radius:4px;padding:4px 10px;cursor:pointer;font-size:11px;font-family:inherit">鈽?淇濈暀</button>';
      return '<div id="card-' + m.id + '" style="background:#1e1c16;border:1px solid ' + (m.keep ? 'var(--accent)' : '#2a2820') + ';border-radius:8px;padding:1rem;margin-bottom:.8rem">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.5rem">' +
        '<span style="color:var(--accent);font-weight:600;font-size:.95rem">' + (m.npcName || '涓栫晫') + '</span>' +
        '<span style="color:var(--dim);font-size:.75rem">' + date + '</span>' +
        '</div>' +
        '<p style="color:var(--text);font-size:.9rem;font-style:italic;margin-bottom:.8rem">銆? + (m.fullText || m.summary || '鈥︹€?) + '銆?/p>' +
        keepBtn +
        '</div>';
    }).join('');
  }
  panel.style.display = 'block';
}

function closeMemoryPanel() {
  document.getElementById('memory-panel').style.display = 'none';
}

function toggleMemoryKeep(memoryId) {
  T.send({ type: 'command', from: '鐨偆', to: '鍛煎惛', channel: 'memory.toggleKeep', payload: { memoryId } });
  // 涔愯鏇存柊锛氶€氳、鏄湰鍦版秷鎭紙0ms 鍚屾娲惧彂锛夛紝鍛煎惛蹇呭畾鏀跺埌骞舵洿鏂扳€斺€?
  // 鏈湴缈昏浆鍙槸璁?UI 绔嬪嵆鍙嶉锛屾渶缁堢姸鎬佺敱鍛煎惛妯″潡鍐欏叆 localStorage 淇濇寔涓€鑷?
  const mem = BR.getMemories().find(m => m.id === memoryId);
  const btn = document.getElementById('keep-' + memoryId);
  if (!mem || !btn) return;
  const keep = !mem.keep;  // 鏈湴缈昏浆鏄剧ず锛堝懠鍚稿湪涓嬩竴杞紓姝ュ悓姝ュ唴瀛樻€侊級
  btn.textContent = keep ? '鈽?宸蹭繚鐣? : '鈽?淇濈暀';
  btn.style.background = keep ? '#3a2a1a' : '#1a1a12';
  btn.style.border = keep ? '1px solid var(--accent)' : '1px solid #333';
  btn.style.color = keep ? 'var(--accent)' : 'var(--dim)';
  const card = document.getElementById('card-' + memoryId);
  if (card) card.style.border = keep ? '1px solid var(--accent)' : '1px solid #2a2820';
}

// 鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺?
// 鐘舵€侀潰鏉?+ 鏃ュ織
// 鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺?
function updateSidebar() {
  document.getElementById('s-msgs').textContent = T.getLog().length;
  let npcC = 0;
  const log = T.getLog();
  for (const l of log) {
    if (l.payload?.cells) for (const c of l.payload.cells) if (c.attached?.npc) npcC++;
  }
  document.getElementById('s-npc').textContent = npcC > 0 ? npcC : '-';
  document.getElementById('s-cells').textContent = FG.cellCount() + ' 鏍?;
  document.getElementById('s-mem').textContent = BR.getMemories().length;
  document.getElementById('s-blk').textContent = log.filter(l => l.type === 'blocked').length;
  document.getElementById('s-err').textContent = log.filter(l => l.type === 'error').length;
}

const clrs = { '鐨偆': '#d4a574', '濂冲ú': '#5a9a5a', '涓瑰厓': '#8a5aaa', '闃靛厓': '#9a9a6a', '閫氳、': '#4a8aba', '娴厜': '#5a8a9a', '鏃跺簭': '#6a9a8a' };

function renderLogPanel() {
  const logs = T.getLog().slice(-25);
  document.getElementById('log-list').innerHTML = logs.map(l => {
    const t = new Date(l.ts).toLocaleTimeString('zh-CN', { hour12: false });
    const fc = clrs[l.from] || '#6a6a5a';
    if (l.type === 'blocked') return '<div class="le"><span class="ts">' + t + '</span><span class="arrow" style="color:#c04040">鉁?/span><span class="content"><b style="color:#c04040">鍏嶇柅</b>: ' + (l.reason || '') + '</span></div>';
    if (l.type === 'error') return '<div class="le" style="background:rgba(255,80,40,0.08)"><span class="ts">' + t + '</span><span class="arrow" style="color:#ff6040">鈿?/span><span class="content"><b style="color:#ff6040">鑷</b>: ' + l.reason + '</span></div>';
    if (l.type === 'reg') return '<div class="le"><span class="ts">' + t + '</span><span class="arrow" style="color:#4a4a3a">+</span><span class="content"><span style="color:' + fc + '">' + l.from + '</span> 宸叉敞鍐?/span></div>';
    const icon = l.type === 'command' ? '鈻? : l.type === 'query' ? '?' : l.type === 'response' ? '鈫? : '~';
    return '<div class="le"><span class="ts">' + t + '</span><span class="arrow" style="color:' + fc + '">' + icon + '</span><span class="content"><span style="color:' + fc + '">' + l.from + '</span> 鈫?<span style="color:' + (clrs[l.to] || '#6a6a5a') + '">' + l.to + '</span> <span style="color:#4a4a3a">' + l.channel + '</span></span></div>';
  }).join('');
}

// 鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺?
// 鍚姩
// 鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺?
// 鍚姩鍓嶏細閫氳、鑷繁涔熼渶瑕佸湪娉ㄥ唽琛ㄤ腑锛堝績璺充俊鍙烽渶瑕侊級
T.register('閫氳、', ['system.default'], () => {});
CL.init(); S.init(); D.init(); N.init(); FG.init(); P.init(); BR.init();
T.startHb(3000);  // 姣?3 绉?= 15 娓告垙鍒嗛挓锛? 娓告垙澶?= 4.8 鐜板疄鍒嗛挓锛?

console.log('鈺斺晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晽');
console.log('鈺?濡傛槸 路 闆嗘垚闂幆            鈺?);
console.log('鈺?8鏈埪蜂笘鐣屽熀搴? 鈻忔椂搴?鈻忛杞? 鈺?);
console.log('鈺?闃靛厓灞曞紑 鈫?涓瑰厓鍦板舰        鈺?);
console.log('鈺?鈫?濂冲úNPC 鈫?娴厜娓叉煋     鈺?);
console.log('鈺?鐨偆鐐瑰嚮 鈫?閫氳、 鈫?涓瑰厓    鈺?);
console.log('鈺?鈫?濂冲ú瀵硅瘽 鈫?娴厜姘旀场     鈺?);
console.log('鈺氣晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨暆');

