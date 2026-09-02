# 代码核验报告：integrated.html 渲染架构（AI 贴图替换接入点）

- **核验时间**: 2026-08-20
- **目标文件**: `A:\如是AI\shamayin\nuwa-2.0\live\integrated.html`（3315 行，约 214KB，单文件 HTML+CSS+JS）
- **核验方式**: grep -n 定位 + 分段读取，未通读全文
- **总体结论**: 纯 Canvas 2D 程序化绘制（fillRect/arc/fillText），**全文件零图片机制**（无 `<img>`、`new Image()`、`drawImage`、`ImageBitmap`、`background-image`，已逐一 grep 确认）。渲染是**事件驱动**（非持续 rAF 主循环），单函数 `render()` 集中绘制全部内容，贴图替换可在一个函数内完成绝大多数工作。

---

## 0. 架构总览（背景知识）

多模块 IIFE + 消息总线（通衢 T）：
- `通衢 T`（L127）：消息总线，`T.send` 异步派发
- `时序 CL`（L160）、`阵元 S`（L200）：格子数据源，`expand()` 纯函数 + `contentRegistry` 持久化
- `丹元 D`（L597）：地形注入（terrainFor）+ NPC 调度 + 议题
- `女娲 N`（L802）：NPC 生成（spawnNPC）
- `浮光 FG`（L1029）：**全部渲染**，唯一渲染函数 `render()` L1535–L2304
- `呼吸 BR`（L2945）：记忆/信物；`皮肤 P`（L2687）：输入事件
- 启动：`CL.init(); S.init(); BR.init(); D.init(); N.init(); FG.init(); P.init();`（L3396），心跳 `T.startHb(3000)`（L3397，每 3 秒 = 15 游戏分钟）

**渲染驱动方式**：无 rAF 主循环。`render()` 由事件触发：pan/zoom/点击（皮肤模块 → FG.render）、消息 `render.refresh`（L1395，丹元地形注入/NPC 变动后发）、`time.pulse` 过渡时刻（L1383）。持续动画仅三处 rAF：契约矩阵（L2355）、缩放平滑（L2657/L2677）、惯性拖拽（L2909）。心跳每 3s 触发 `time.tick` → 丹元 `breathe()`（L699-704）→ `render.refresh` → 重绘。

---

## 1. 图层顺序（按代码实际顺序，render() L1535–L2304）

| 顺序 | 行号 | 内容 |
|---|---|---|
| 1 | L1538 | `ctx.clearRect` 清屏 |
| 2 | L1539–1540 | 街道暗色底 `#1e1c16` 全屏填充（任何未覆盖区域不露白） |
| 3 | L1542–1556 | 【时间海】占位背景 `#0a0a1a` + 50 星点，**early return**（此场景无格子） |
| 4 | L1559 | `clampCamera(false,'free')` 每帧相机兜底 |
| 5 | L1561–1565 | 场景底色：阳台 `#f5f0e8` 宣纸白 / 街道 `#161410` |
| 6 | L1567–1575 | cells 为空 → 「阵元展开中...」文字并 return |
| 7 | L1578–1590 | `getMinVisual` 计算最小视觉比例，`visualScale = max(currentScale, minVisual)` |
| 8 | L1602–1620 | **兜底地形**：视口内尚未展开的格子先用 `fbTerrainFor` 填色（撕裂根治） |
| 9 | L1622–1897 | `cells.forEach` 主循环——**格子本体 + 全部装饰 + NPC**（见下） |
| 10 | L1899–1923 | 建筑内部覆盖层（放大到 4 倍进入建筑：半透明遮罩 + 3×3 九宫格） |
| 11 | L1925–1930 | **滤镜层栈**：昼夜/气候等全屏半透明色叠加（`filterLayers`） |
| 12 | L1932–2038 | 对话气泡（Canvas 绘制，非 DOM） |
| 13 | L2040–2120 | 檐下面板 / L2122–2135 契约矩阵（阳台）/ L2137–2220 拾光板 / L2222–2288 展示位 / L2290–2301 全息终端 |
| 14 | L2303 | `updateSidebar()` 更新 DOM 侧栏 |

**第 9 层内部（每格绘制顺序，cells.forEach 内）**：
- L1623–1626：格子中心世界坐标 `col*STEP+STEP/2, row*STEP+STEP/2` → `worldToScreenX/Y` 变换
- L1627–1628：`sSTEP/sCELL` 屏上格距；`detail = sCELL>=40 ? 1:0`（全景 ~2000+ 格时降级不画装饰，L1629 注释）
- L1630–1640：视口裁剪 + 边缘渐隐 `globalAlpha = 0.3+0.7*fade`（半格内渐变）
- 阳台分支：edge 呼吸边 L1643 / 四堵墙 label 分支 L1644（契约壁 L1646-1661、其余 L1663-1688）/ wall L1696-1714 / floor L1715-1729
- 街道分支：无地形占位 L1731-1735 / 通用地形底色+描边 L1737-1740
- 地形装饰（都画在格中心 x,y 上，用 sCELL 比例定位）：
  - landmark 萤火巷菱形+字 L1738 / notice 拾光板 L1739-1750 / edge 卷首卷终 L1752-1767 / eaves 檐下 L1769-1790 / env 议题提示 L1792-1799
  - road/crossroad 石板纹 L1801-1809（detail 门控）/ **建筑窗格 2×2 L1811-1828**（傍晚 17-23 时亮灯，detail 门控）/ **park 树冠圆点 L1834-1842** / **holo 闪烁光点 L1844-1851** / **夜晚路灯 L1853-1866**（19-5 时径向渐变光晕）
  - **NPC L1868-1873** / **偶发善意物件 L1875-1881**

---

## 2. 相机/视口变换（贴图锚定必经之路）

全部在 FG 模块，**四函数互逆，唯一公式来源**（L2447 注释）：

- **`worldToScreenX(worldPX)` L2448–2453**：
  ```js
  return sceneMode === 'street'
    ? (viewX - worldPX) * visualScale + vw / 2   // 街道：X 翻转（col 大 → 屏幕左，地标 col0 在右）
    : (worldPX - viewX) * visualScale + vw / 2;  // 阳台：常规
  ```
- **`worldToScreenY(worldPY)` L2455–2459**：`(worldPY - viewY) * visualScale + vh / 2`（两场景一致）
- `screenToWorldX` L2461–2466 / `screenToWorldY` L2468–2472（点击/缩放锚点用，同公式逆运算）

**关键变量**（L1031–1038）：
- `viewX/viewY`：视口中心的世界像素坐标（纯像素，无格位对齐）
- `visualScale`：视觉缩放 = `max(currentScale, getMinVisual(vw,vh))`；`currentScale` 逻辑缩放（0.125–4.0，L1044-1045，钻层检测走真实值）
- 缩放聚焦锚点 `zoomAnchor`（L1036），`screenToWorld` 换算（L2552-2558）
- `clampCamera(elastic, xMode)` L2596+：纵向硬锁 20 行，横向卷轴边界 `(STREET_END_COL+0.5)*STEP + 4*STEP`（L2626）；`getMinVisual` L2579

**贴图锚定公式（结论）**：格子贴图 = 以 `worldToScreenX/Y` 算出的 (x,y) 为中心、`sCELL = CELL*visualScale` 为边长绘制；格子中心世界坐标 = `col*STEP + STEP/2`。街道 X 翻转由 worldToScreenX 自动处理，贴图本身不用镜像（但如需"翻面"多样性可自行镜像）。**任何贴图替换必须走这两函数，不得自己复制公式**（L2447 注释强调唯一来源）。

---

## 3. 阵元（格子）数据结构——"一格子一贴图"的数据对接点

**顶层常量**（L99–101）：
- `STREET_LEADING_MARGIN = 4`（卷首卷终留白格数）
- `STREET_END_COL = 216`（2×108 段，卷终）
- `STREET_ROWS = 20`（行 -10~9，地标 (0,0) 居中）

**格尺寸**（L1296–1298）：`CELL=110, GAP=10, STEP=CELL+GAP`；`calcCellSize()` L1300 按视口动态重算（近观 10×8 格密度，L1293）。

**格对象结构**（`expand()` 生成，L218 阳台 / L237 街道）：
```js
{ id: 's{grain}_{col}_{row}' | 'b_{r}_{c}',
  space: { col, row, grain, scale },
  attached: { terrain, npc, label?, subtype? } }   // label/subtype 仅阳台（契约壁/工作面/阳台面/留白角落 + door/window/corner）
```
- `contentRegistry` Map（L210）：格位 id → attached 对象，**跨展开持久化**（地形/NPC 注入不丢，L242-255 注释）
- 地形类型：街道 `FB_TERRAINS = ['road','road','road','building','building','shop','empty','crossroad','park','teahouse','library']`（L2436）；另含 landmark(0,0)、edge(边界)、eaves、notice、holo；阳台 floor/wall/edge
- 地形注入流程：FG `requestViewport()` L1417 → `grid.expand` query → 阵元响应（L1384-1393）→ FG 发 `grid.inject` → 丹元 `terrainFor(col,row)` L317（确定性哈希）→ `grid.attachBatch` → 阵元写 registry → `terrain.injected` → 丹元 `render.refresh` → FG 重绘
- 配色表：`clrs` L1286（地形底色）、`accentClrs` L1287（装饰亮色）、`FB_COLORS` L2445（兜底地形色）
- 确定性哈希 `hsh(col,row,salt)` L1295（与丹元同算法）→ **贴图变体选种的现成工具**

**结论**：数据对接点 = `cells.forEach` 里每个 `cell`：`cell.attached.terrain` 决定类型、`cell.space.col/row` 决定变体种子（`hsh`）、`cell.id` 稳定可作缓存键。

---

## 4. NPC 绘制方式（纯几何，无精灵）

**绘制**（L1868–1873，在 cells.forEach 内，格子主循环的最后）：
```js
const npc = cell.attached.npc, px = x + (npc.dx - 0.5) * sCELL, py = y + (npc.dy - 0.5) * sCELL;
ctx.beginPath(); ctx.arc(px, py, 18 * Math.sqrt(currentScale), ...);  // 深绿圆 #1e2414，描边 #6a9a3a 2.5px
ctx.fillText(npc.name[0], px, py - 1);       // 圆内首字
ctx.fillText(npc.name, px, py + 18);         // 圆下全名
```
- 定位：格子内**分数偏移** `dx/dy ∈ 0.15–0.85`（spawnNPC L900-908 生成），屏上 = 格心 + `(dx-0.5)*sCELL`
- 尺寸随缩放：半径 `18*sqrt(currentScale)`（注意：用**逻辑缩放**而非 visualScale，全景时 NPC 不缩小太多）
- 微动：丹元 `breathe()` L463-472 每心跳随机 ±0.01（0.05–0.95 钳制）
- 调度：`scheduleNPCs(hh)` L475-517 按时段选建筑格（building/shop/teahouse/library/holo）驻场，女娲 `npc.spawn` 生成（L930-941），`grid.attach` 写入 `cell.attached.npc`
- NPC 对象字段：`{ id, name, gender, role, quote, tag, mid, deep, dx, dy }`——**无形象字段**（无立绘/发色/服装），替换贴图时需自行加字段或按 id 哈希派生

**结论**：NPC 是画在格子上层的圆+文字。贴图替换点：L1868-1873 换成 `drawImage(npcTile, px - w/2, py - h/2)`，锚定格内分数坐标。

---

## 5. 背景处理现状（纯色 + 滤镜，无天空/远景/渐变）

- 街道：双暗色填充 `#1e1c16`（L1539 兜底底）+ `#161410`（L1563 场景底）；无天空、无远景、无渐变
- 阳台：宣纸白 `#f5f0e8`（L1561）
- 时间海：深空 `#0a0a1a` + 50 个确定性星点（L1544-1554）
- 兜底地形网格（L1602-1620）：视口内未展开格先按 `fbTerrainFor` 填 `FB_COLORS`，展开后自然覆盖
- **滤镜层栈**（可视为"后处理背景"）：`filterLayers` 数组 L1254，昼夜 `updateDaynightLayer()` L1258-1279（0-5 深蓝 0.35 / 6-8 暖金 / 17-19 暖橙 / 20-23 蓝紫），气候 `updateClimateLayer()` L1281-1295（热度→五层氛围），render 末尾统一全屏半透明填充 L1925-1930；另支持 `filter.add/remove` 消息（L1342-1357）——注释明确写着"昼夜/季节/天气/**贴图后处理**"（L1252），说明滤镜栈本来就是给贴图期预留的

---

## 6. 图片加载机制现状：**完全没有**

- grep 全文件：`<img>`、`</img>`、`drawImage`、`createImageBitmap`、`HTMLImageElement`、`new Image`、`.src=`、`assets`、`sprite`、`texture`、`background-image`、`background:url` → **0 命中**
- 仅两处 `image: null` 预留字段：信物对象 L3175（"预留：物品贴图（将来「查看」可放大显示）"）、种子信物 L3253
- 注释提到"贴图期"（L1579、L1252）——项目方已计划贴图化，但代码尚未实现
- 已有网络基建：女娲 `fetch(AI_API)` 调 deepseek（L864）——如需从服务器拉图，网络层现成
- 加载遮罩：`#loading` div（L81）现成，可扩展为"等待贴图资源"

---

## 7. 贴图替换接入点建议清单

每条格式：**替换什么 | 在哪改 | 注意什么**

1. **格子地形底纹 → 贴图瓦片（核心方案）**
   - 替换：L1737-1740 通用地形 fillRect+描边 及 L1738-1790 各地形装饰分支（landmark/notice/edge/eaves）
   - 改：cells.forEach 内，`x,y,sCELL` 已备好，在 L1737 前插入 `drawImage` 瓦片（中心 (x,y)，尺寸 sCELL）
   - 注意：① 渐隐 `globalAlpha=0.3+0.7*fade`（L1640）作用于每格，drawImage 需在相同 alpha 范围内；② `detail` 门控（L1629）决定装饰画不画——瓦片本体应无条件画，装饰叠层才走 detail；③ 阳台 floor/wall/墙 label 分支（L1643-1729）也全是格子，可同样替换底色，但**契约壁微光/文字必须保留在贴图之上**（L1646-1661）

2. **建筑窗格/树冠/路灯等动态装饰 → 贴图变体或保留叠画**
   - 替换：L1811-1828（窗格，傍晚亮灯）、L1834-1842（树冠）、L1853-1866（路灯光晕）、L1844-1851（holo 闪烁）
   - 改：两选一——a) 烘焙进瓦片变体（按 gameHour 选"昼/夜"两套）；b) 保留程序叠画（贴图打底 + 动态光效叠上，实现成本最低）
   - 注意：这些分支依赖 `Date.now()`/`gameHour` 做动画，若烘焙则需在 `time.pulse` 切换时换瓦片（L1383 已触发重绘）

3. **兜底地形网格 → 同款贴图**
   - 替换：L1602-1620 的 `ctx.fillRect`
   - 改：用同一 `fbTerrainFor(col,row)`（L2438）取类型，画同款瓦片
   - 注意：兜底只填色不画装饰，贴图也建议只画瓦片底（展开后 cells 覆盖自然补上装饰），避免双重绘制闪烁

4. **NPC 圆+文字 → NPC 贴图（半身像/立绘）**
   - 替换：L1868-1873
   - 改：`drawImage` 锚定 (px,py)（格内分数坐标已算好），尺寸参考 `18*sqrt(currentScale)`；名字文字可保留在贴图下方
   - 注意：① NPC 对象（L900-908）无形象字段，需新增字段或按 `npc.id`/`hsh(col,row)` 确定性派生形象索引（女娲本来就是确定性生成，风格一致）；② `breathe()` 微动（L463-472）只动 dx/dy，贴图跟随即可；③ NPC 在 `detail=0` 全景时也画（无门控），贴图需有低分辨率版本或缩小绘制

5. **背景（L1539/L1561/L1563）→ 渐变天空/远景层**
   - 替换：三处纯色 fillRect
   - 改：在 L1538 clearRect 之后、cells 之前插入独立的背景绘制（渐变或远景贴图）；或预渲染 offscreen canvas 缓存
   - 注意：① 滤镜层栈（L1925-1930）会在最上层叠加半透明色，背景和瓦片都会被压暗——贴图建议按"中性明度"制作，接受滤镜染色（这正是滤镜栈注释"贴图后处理"的意图）；② 街道 X 翻转只影响格子，全屏背景不受影响；③ 兜底地形（L1602）画在背景之上，背景要有足够暗的兜底色

6. **图片加载机制（必须新建，当前为 0）**
   - 新建：`FG` 模块内加 `assets` 注册表（`{terrainType: {variantKey: HTMLImageElement}}`）+ `loadAssets()`（Promise.all 预载），在 `FG.init()` L1314 或启动序列 L3396 处调用；`#loading`（L81）等资源就绪再隐藏
   - 注意：① **render() 内禁止异步加载**（会闪白/闪缺）；② canvas 已设 dpr transform（L1460），drawImage 用 CSS 像素坐标，贴图建议 2× 分辨率保证高清屏清晰；③ 少量瓦片用 sprite atlas 单图裁切（`drawImage(img, sx,sy,sw,sh, dx,dy,dw,dh)`），避免几十个请求；④ 瓦片尺寸跟随 sCELL 缩放绘制（同一贴图任意缩放），变体按 `hsh(col,row,salt)` 确定性选种（L1295）——同一格永远同贴图，滚动回来不跳变

7. **滤镜栈可直接复用为"贴图后处理"通道**
   - 替换：无（现成机制）
   - 改：L1252 注释已预留；用 `filter.add` 消息（L1342）推季节色调层
   - 注意：滤镜是全屏统一色，做不了按格调色——按格需求走瓦片变体

8. **缩放/场景切换的兼容性**
   - 注意：① 场景缩放动画（smoothZoom L2677）每帧 render，瓦片每帧 drawImage，性能 OK（drawImage 比路径填充更快）；② 全景 ~2000+ 格（L1629 注释），瓦片建议预渲染 offscreen canvas 变体缓存，避免每帧重复裁切；③ 阳台环视 64 列循环（L2522-2526）瓦片绘制无需特殊处理（都在 worldToScreen 之后）；④ 建筑内部覆盖层（L1899-1923）是屏幕空间 UI，不受贴图影响

---

## 附：关键行号速查表

| 项 | 行号 |
|---|---|
| render() 定义 | L1535 |
| render() 结束（updateSidebar） | L2303 |
| 场景底色（背景） | L1539/L1544/L1561/L1563 |
| 兜底地形 | L1602–1620 |
| cells.forEach 主循环 | L1622–1897 |
| 格子中心世界坐标→屏幕 | L1623–1626 |
| detail 降级 / 渐隐 | L1629 / L1636–1640 |
| 地形装饰分支 | L1738–1866 |
| NPC 绘制 | L1868–1873 |
| 滤镜层应用 | L1925–1930 |
| worldToScreenX / Y | L2448 / L2455 |
| screenToWorldX / Y | L2461 / L2468 |
| clampCamera | L2596 |
| getMinVisual | L2579 |
| FB_TERRAINS / FB_COLORS | L2436 / L2445 |
| clrs / accentClrs | L1286 / L1287 |
| hsh 确定性哈希 | L1295 |
| CELL/GAP/STEP | L1296–1298 |
| calcCellSize | L1300 |
| STREET_ROWS / STREET_END_COL | L101 / L100 |
| expand()（格对象结构） | L218（阳台）/ L237（街道） |
| contentRegistry | L210 |
| terrainFor（丹元） | L317 |
| 女娲 spawnNPC | L900–908 |
| 丹元 breathe | L463–472 |
| scheduleNPCs | L475–517 |
| requestViewport | L1417 |
| FG.init | L1314 |
| updateDaynightLayer / updateClimateLayer | L1258 / L1281 |
| 启动序列 | L3396–3397 |
| 信物 image 预留字段 | L3175 / L3253 |
