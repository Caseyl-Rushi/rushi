# 如是·Canvas 2D 视觉增强技术清单（可落地）

> 调研员产出 · 2026-08-26
> 背景：单文件 integrated.html，纯 Canvas 2D（非 WebGL），等距/顶视长卷，格位渲染 + 透明 PNG 贴图（1024²，分级缓存）+ filterLayers 全屏叠色层。
> 现状核对（已 grep 源码确认）：已用 DPR 缩放（`cv.width/dpr` 模式）、已用 filterLayers 做昼夜/气候全屏 fillRect 叠色、已有多种 rAF 动画、已有分级缓存。本文在此基础上给增强方案。
> 每条 = 主流做法 + 本项目适用性 + 来源链接。

---

## 1. Canvas 高分屏适配（DPR 缩放 / resize / 防模糊）

**主流做法**
- 物理缓冲 = CSS 尺寸 × devicePixelRatio：`cv.width = cssW * dpr; cv.height = cssH * dpr`，CSS 尺寸保持逻辑像素，每帧开头 `ctx.setTransform(dpr, 0, 0, dpr, 0, 0)`，之后全部用 CSS 像素坐标绘制。
- **不要**反复 `ctx.scale()`（会叠加变换导致漂移），用 `setTransform` 一次性复位。缩放/平移相机用统一 transform 矩阵管理。
- resize 处理：监听 `resize` + `matchMedia('(resolution)')`（跨屏拖动/浏览器缩放时 dpr 会变），**debounce** 后重建缓冲并重绘；不要在每帧里读布局尺寸（layout thrash）。
- 高分屏不要无限放大缓冲：移动端/低端机把 dpr 封顶 2~3（`Math.min(dpr, 2)`），高 DPR 下清晰度收益递减但显存/填充率翻倍。
- 绘制时避免小数物理像素：DPR 下整数化对齐（`Math.round(x*dpr)/dpr`），否则细线/贴图边缘发虚。

**本项目适用性：直接可用（微改造）**
- 项目已用 `cv.width/dpr` 模式，说明缓冲已按 DPR 建。补两点：① 把散落的 `const dpr = window.devicePixelRatio||1` 收敛成一个 `getTransform()`/统一 setup 函数，resize 时统一重建；② dpr 变化（窗口跨屏）目前只监听了 resize，建议加 `matchMedia('(resolution)')` 监听重算。

**来源**
- https://developer.mozilla.org/en-US/docs/Web/API/Window/devicePixelRatio
- https://www.kirupa.com/canvas/canvas_high_dpi_retina.htm
- https://cmdcolin.github.io/posts/2014-05-22 （backingStoreRatio 历史方案）
- https://www.cnblogs.com/moqiutao/p/16439373.html （高清屏 canvas 模糊中文详解）

---

## 2. 高质量图像渲染（imageSmoothing / 多级缓存 / 防闪烁）

**主流做法**
- `imageSmoothingEnabled`：像素风开 `false`（nearest）；本项目是低多边形+微缩质感的**平滑美术**，应保持 `true`。缩放缩小时设 `imageSmoothingQuality='high'` 抗混叠。
- **多级分辨率缓存（关键）**：加载时把每张贴图预渲染出 1.0x / 0.5x / 0.25x 等多档离屏变体，绘制时按当前缩放取最近一档 drawImage。避免每帧实时缩放（又糊又慢），这就是"软件 mipmap"。项目已有分级缓存，建议升级为"预缩放变体"而非"实时算档位"。
- 放大超过原生分辨率：平滑美术继续用平滑；像素风才用 pixelated。本项目的 1024² 贴图放大到 1:1 以上时应限制相机最大缩放（超过原生 1:1 会糊，用低分辨率重采样顶一下即可）。
- **防闪烁/闪白**：① 图片必须完全解码后才画——用 `img.decode()` 或 onload 后再入渲染队列，避免"空图→白闪→出图"；② 清屏用 `clearRect`（透明）或直接画背景，**不要用白色 fillRect 清屏**；③ 整帧按序绘制，浏览器自带双缓冲，不要在帧中清一半画一半；④ 大量贴图异步加载时先显示占位/背景，避免逐个弹出。
- 性能上限意识：Canvas 2D 单帧 drawImage 千级（~1k-5k/帧）是实际天花板，超了就掉帧。远景合并成一张预渲染大图（把远山/远景一次性画进离屏 canvas）可省大量 drawImage。

**本项目适用性：直接可用（贴图管线即主战场）**
- 透明 PNG 1024² + 分级缓存 = 已经有正确骨架；补"预缩放变体 + decode 门控 + 相机缩放上限"三件事即可把糊/闪/锯齿基本消灭。
- 白边问题（验收清单里的"白边"）：透明贴图边缘半透明像素在叠加时会出现亮边，建议贴图管线里做"去白边/去黑边"（dilate 处理），或绘制时在边缘用 multiply 压一档。

**来源**
- https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/imageSmoothingEnabled
- https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/imageSmoothingQuality
- https://phoboslab.org/log/2012/09/drawing-pixels-is-hard （"Drawing Pixels is Hard"，游戏向像素级贴图渲染权威）
- https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas （预渲染离屏）
- https://fcanvas.js.org/guide/extra-topics/performance （缓存多尺寸变体）
- https://konvajs.org/docs/performance/All_Performance_Tips.html

---

## 3. 光影与氛围（柔和光 / 光晕 / 暗角 / 昼夜渐变）

**主流做法**
- **柔和光晕**：`ctx.createRadialGradient` 画光斑（内亮外透明），叠在灯源/窗口上；配合 `globalCompositeOperation='lighter'`（加法）做发光，**小半径、低 alpha、多盏**是"暖灯夜景"的廉价正确做法。发光贴图可预渲染成离屏变体，每帧只 drawImage。
- **暗角 vignette**：预渲染一张径向暗角（或四个 linearGradient 角），`multiply` 或 `source-over` 低 alpha 整屏盖一层。画面基本不变时**只画一次到离屏，每帧 drawImage 一张**，成本≈一次贴图绘制。
- **软阴影/AO**：贴图底部画半透明黑色椭圆渐变（`radialGradient` 压扁），模拟落地接触阴影，提升立体感且极廉价。
- **昼夜渐变（避免硬切）**：
  - 颜色插值用 **HSL**（白天→黄昏→夜晚沿色相/亮度走），不要 RGB 直插——RGB 直插会在中间发灰发脏。
  - 现有 filterLayers 是"全屏 alpha fillRect"（sRGB 直叠），**会洗掉色相**。改法：夜间用 `multiply`（变暗但保色相结构）+ 低 alpha；黄昏暖光用 `screen`/`overlay` 暖色层；整体把"叠色"和"光效"拆成两层。
  - 过渡用时间函数（如 easeInOut）驱动插值 t，而不是跳变量；帧率无关（见 §5 dt 方案）。
- **夜景暖灯**：整体先乘一层暗蓝（multiply），再在灯位叠暖黄加法光晕（lighter）——明暗对比立刻出"万家灯火"质感。

**本项目适用性：直接可用（光效层已预留）**
- 骨架里已有"光效层（昼夜渐变 + 暖灯光晕 + 暗角）"，方向完全正确。落地顺序建议：① 暗角预渲染离屏；② 暖灯光晕=加法渐变光斑数组（可池化）；③ 昼夜/气候滤镜从"fillRect 直叠"升级为"multiply 暗调层 + overlay/screen 暖调层 + HSL 插值过渡"。

**来源**
- https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/globalCompositeOperation （multiply/screen/overlay/lighter 语义）
- https://gamedev.stackexchange.com/questions/31918/lighting-effects-with-2d-sprites
- https://www.ashleysheridan.co.uk/blog/Animated+Glowing+Lines+in+Canvas
- https://www.clipstudio.net/how-to-draw/archives/154182 （混合模式直觉）

---

## 4. 后处理（无 WebGL 的轻量方案）

**核心思路：穷人的后处理管线 = 场景画到离屏 → 降分辨率 → 在低分辨率小画布上做效果 → 放大回屏。**
低分辨率上做像素级效果，放大用 drawImage 回屏，全程走合成器（GPU），比全屏 getImageData 快几十倍。**禁止**在全分辨率上 getImageData 逐像素操作。

- **泛光/辉光（bloom 的 2D 近似）**：把场景画到 1/4 或 1/8 小画布 → `ctx.filter='blur(8~16px)'`（或 box blur/stackblur 手动做）→ 用 `lighter`/`screen` 把模糊小图盖回主画布。成本=一次低分辨率模糊+一次整屏 drawImage，完全可控。更省的做法是**预烘焙发光贴图**（灯、窗口直接叠发光 PNG，§3），很多情况根本不需要整屏 bloom。
- **胶片颗粒**：预生成一张 128/256px 噪声小画布，低 alpha（3~8%）平铺叠加（`overlay`/`soft-light`）；静止或每 2~4 帧重绘一次噪声（太低频会闪，太高频费 CPU）。极廉价，质感立增。
- **纸张纹理（宣纸感）**：同上——预渲染宣纸纹理小图，`multiply` 5~15% 整屏盖一层。和项目的"宣纸材质参数"直接呼应，是**本项目最值得先做**的一条（比颗粒更贴合皮影/宣纸风格）。
- **色差/边缘渐变遮罩**：只做预计算的边缘色差（离屏边缘区红色通道偏移一档）+ 渐变遮罩（`multiply` 暗边、`screen` 远处雾），不做全屏逐像素色差。
- **边缘柔化**：依赖暗角 + 低分辨率后处理链的天然柔和即可；不要对整屏做实时高精度模糊。
- **ctx.filter 注意**：`filter='blur()'` 在多数浏览器不是 GPU 加速路径，大画布上很慢——**只在低分辨率小画布上用**；或手动 box blur（两次 1D 卷积，参考 stackblur），同样只在小画布。

**本项目适用性：直接可用（性价比极高）**
- 建议固定一套"后处理链"（可选开关，性能档位）：场景 → 降采样 → [颗粒/宣纸纹理] → 放大回屏 → [暗角] → [加法光晕]。
- 泛光只在特定时刻（如节气/幻境切换、全息场景）开，平时关——避免把 60fps 吃掉。

**来源**
- https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/filter
- https://semisignal.com/gaussian-blur-on-an-html5-canvas （canvas 高斯模糊）
- https://observablehq.com/@jobleonard/mario-klingemans-stackblur （快速近似模糊）
- https://github.com/keithwhor/canvasBlurRect （实时 box blur）
- https://www.gremlich.dev/blog/software-engineering/2025/offscreen-canvas （离屏渲染能力）

---

## 5. 动画顺滑（rAF / deltatime / 对象池 / 时间同步）

**主流做法**
- **单 rAF 主循环**：所有视觉更新收敛到一个 `requestAnimationFrame(loop)`，不要 setTimeout/setInterval 做视觉。rAF 自动对齐刷新率（60/120/144Hz），后台标签页自动暂停（省电）。
- **deltatime 插值**：`dt = (now - last)/1000`，并**钳制上限**（`dt = Math.min(dt, 0.05)`，防切后台回来大跳）；所有位移/动画乘 dt，帧率无关。
- **避免 GC 抖动**：每帧不新建对象/数组/字符串。粒子、浮动文字、光晕、浮动数字用**对象池**（预分配、用完回收复用）。循环里避免 `+` 拼字符串、避免 `Array.prototype` 高频调用、避免每帧 `getImageData`。
- **时间同步动画（呼吸/摆动/飘动）**：用累计时间 t 驱动相位：`v = base + amp * Math.sin(t * speed + phase)`。同一 t 全局共享 → 所有动效相位一致、帧率无关、暂停/恢复自然。比"每帧 += 步长"稳。
- 固定步长（accumulator）方案：本项目无物理需求，用"可变 dt + 钳制"即可，简单够用。
- 逐帧需要大量 drawImage 时，先按视口裁剪（只画屏幕内的格位/贴图）+ 行序 painter 已有；再不够就上"静态层离屏缓存"（整帧不变的层只画一次）。

**本项目适用性：直接可用（结构性改造）**
- 项目已有多处 rAF（缩放、惯性、收缩动画），但要确认是否"单循环"。建议收敛成一个主循环 + 一份共享全局 dt/t，否则多处 rAF 各算各的，低端机会互相抢帧。
- 对象池：浮动点击反馈、光晕、粒子是新需求点，落地时直接上池子。
- 呼吸/摆动（皮影关节、树、NPC）统一走全局时间函数。

**来源**
- https://33jsconcepts.com/beyond/concepts/requestanimationframe
- https://www.aleksandrhovhannisyan.com/blog/javascript-game-loop （高性能游戏循环最佳实践）
- https://gamedev.stackexchange.com/questions/83786/why-cap-game-loop-delta-time （dt 钳制原因）
- https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas

---

## 6. 色彩与视觉舒适（sRGB / 莫兰迪保持 / 中文渲染）

**主流做法**
- **sRGB 是 2D canvas 的默认且唯一工作空间**：Canvas 2D 内部就是 sRGB，广色域屏由浏览器负责转换，**不要在 2D 里手写色彩管理**（那是 WebGL/Shader 的领域）。要做的只有：全程用 sRGB 色值、在广色域显示器上实际验证观感（很多"过艳"其实是屏的问题不是代码）。
- **低饱和/莫兰迪色在滤镜下保持**：flat alpha 叠色（现在 filterLayers 的 fillRect）会"漂白+洗色"。保持莫兰迪的方法：① 降低叠层 alpha（宁可多叠两层 5% 也别一层 30%）；② 暗调用 `multiply`（保色相只压亮度）、暖调用 `screen`/`overlay`；③ 渐变/过渡在 **HSL 空间**插值（避免中间灰）。
- **中文文本渲染（fillText 优化）**：
  - 字体栈给足系统字体：`"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif`；不要依赖未加载的 webfont 画 canvas（会先画 fallback 再闪一下）。
  - 清晰度靠 DPR：文字绘制必须发生在 DPR 缓冲上（§1 满足即清晰），整数字号、整数坐标。
  - 小字号中文（≤14px）容易糊：UI 中文至少 14px，或预渲染 2x 文字精灵再 drawImage。
  - **静态文字预渲染成离屏文字精灵**（名字、标题、面板文字），fillText 每帧调用又慢又糊（尤其带阴影时）；`ctx.shadowBlur` 在文字上每帧用极贵，发光用预渲染加法光斑替代。
  - Chrome 支持 `ctx.letterSpacing`，行距用 `textBaseline` 控制。
- 全屏暗色 UI 注意：整屏 `rgba(0,0,0,.5)` 会把低饱和画面压成一团，面板用"局部暗 + 边缘柔光"，不要全局压暗。

**本项目适用性：直接可用（滤镜层改造 + 文字管线）**
- 最该动的是 §3 已说的 filterLayers 复合模式改造——这直接决定"莫兰迪在滤镜下会不会失真"（验收红线）。
- 文字：UI/气泡/名字走"文字精灵缓存"。

**来源**
- https://webkit.org/blog/12058/wide-gamut-2d-graphics-using-html-canvas （canvas 色彩空间权威）
- https://developer.mozilla.org/zh-CN/docs/Web/API/CanvasRenderingContext2D/fillText
- https://cloud.baidu.com/article/3922402 （canvas 文字模糊成因与方案）
- https://www.rgraph.net/blog/2025/how-to-get-crisp-lines-on-canvas-without-antialiasing.html

---

## 7. 主流游戏化 UI 视觉（等距遮罩 / 景深 2D 近似 / 近中远分层）

**主流做法**
- **UI 遮罩**：游戏 UI 单独一层画布叠在场景上；面板=半透明深色 + 圆角 + 细描边 + 轻微阴影；对话/菜单只压暗焦点区域（局部遮罩），不全局压暗。透明面板底下放"场景的低分辨率模糊副本"（预渲染）→ 磨砂玻璃感，极廉价。
- **景深模糊（2D 近似）**：不做逐像素深度模糊。做法=**按层预模糊**：场景各层（背景/远景/近景）各预渲染一份"模糊变体"，需要 DOF 时交叉淡入淡出。Hollow Knight 式的"前景背景虚化"就是每层各自 blur 后合成，不是整屏实时模糊。
- **背景虚化层级（近中远）**：项目已有视差 0.15x/0.3x 分层。增强：远层加"大气透视"（远处叠一层 `screen` 的蓝白雾/低饱和），中景轻微压暗+略模糊，近景清晰+暗角收边；每层 blur 量不同 → 自然景深。
- **聚焦反馈（Casey 偏好：从模糊到清晰）**：同一元素准备"模糊版/清晰版"两张预渲染，交叉淡入 = "聚焦"；不用实时 blur。
- 等距 UI 细节：名字/对话浮字用加法光晕+描边（读得到），点击反馈用浮动数字+缩放+淡出（走对象池 + 全局时间函数）。

**本项目适用性：直接可用（与现有渲染分层天然契合）**
- 骨架的渲染分层（天空→格面→贴图→NPC→光效→UI）已经天然支持"近中远 + 层预模糊"。落地：为 61-64 背景和远景预渲染 blur 变体 + 雾层，背景就立刻有"纵深+镜头感"。

**来源**
- https://gamemaker.io/blog/creating-depth-and-immersion-parallax （2D 视差纵深权威）
- https://en.esotericsoftware.com/forum/d/15204-depth-of-field-post-processing-effect-is-this-possible （Hollow Knight 式 2D DOF 可行性讨论）
- https://discussions.unity.com/t/depth-of-field-blur-for-parallax/1698411 （2D 视差景深=多层相机/分层 blur）

---

## 8. 边界判断：纯 Canvas 2D 能达到主流视觉效果吗？（诚实版）

**纯 2D 能做且能做好（本项目范围内足够）：**
- DPR 高分屏锐度、多级缓存贴图（无糊/无闪/无锯齿）
- 预烘焙发光、径向渐变光晕、加法暖灯、暗角、软阴影、大气透视、分层景深
- 低分辨率后处理链：bloom 近似、胶片颗粒、宣纸纹理、色调遮罩、色差边缘
- HSL 昼夜过渡、multiply/screen 复合调色、莫兰迪保持
- 60fps 单循环 + dt + 对象池，动效全平滑
- **结论：等距长卷 + 微缩质感 + 昼夜光效这套视觉目标，纯 Canvas 2D + 预烘焙 + 低分辨率后处理链，可以达到"主流精致 2D 手游/独立游戏"水准的 80~90%。** 差距主要在"动态实时光照"和"高密度粒子"。

**纯 2D 能做但贵/别扭（建议绕开）：**
- 全屏逐像素实时后处理（getImageData 每帧全分辨率——性能自杀，用降采样替代）
- 真·动态光照/动态阴影投射（逐像素光源需要像素级处理；用预烘焙光贴图 + 有限个加法光斑模拟）
- 全屏高精度实时模糊（用层预模糊/低分辨率 blur 替代）

**必须 WebGL/Shader 才能做的（2D 做不到，诚实说）：**
- **逐像素实时动态光照**：法线贴图光照、实时阴影贴图（shadow map）、动态光源给任意物体投影——2D 只能近似。
- **真 HDR + 色调映射**：亮度超过 1.0 的浮点缓冲、filmic tonemap——2D 是 8bit sRGB，只有"看起来像"的模拟。
- **多 pass 全屏 shader 链**：数十次全屏采样的电影级后处理（真实 bloom 多塔、体积光、屏幕空间反射/折射、扭曲水面）——2D 单帧做不了几次整屏操作。
- **万级粒子/大量动态对象**：WebGL 可轻松上万实例，2D drawImage 单帧几千就是极限。
- **像素级水/流体/布料模拟**、真·径向模糊、真·景深（按深度逐像素散焦）。

**对本项目的建议**：维持纯 2D，把"预烘焙 + 低分辨率后处理链 + 分层景深"做足，视觉目标可达成；只有当出现"实时动态光照"或"全屏电影级后处理"需求时，才值得评估引入 WebGL 层（可用 PixiJS 或自写 shader 仅做光效层，游戏主体仍 2D）。
