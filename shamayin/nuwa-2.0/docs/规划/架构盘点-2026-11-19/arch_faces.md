# 六面实现现状盘点（架构技术注事实底座）

> 盘点日期：2026-11-19 ｜ 代码基线：shamayin/nuwa-2.0/web/（box.html 为主，约 6084 行；js/faces-rack.js、js/faces-lane.js 为面模块）
> 事实来源：代码逐段阅读（grep 定位 + 定点 read，未通读）；文档《六面-接口与骨架.md》《六面-一句话（在建）.md》全文。
> 口径：面号=代码索引（契约壁 0 / 灯语墙 1 / 物候架 2 / 萤火巷 3 / 时间海顶 4 / 底面 5）。引用格式 文件:行号。

## 〇 装配与公共契约（六面共用，先读这节）

**脚本挂载链**：box.html:41-52 依序挂 palette.js → layout-phi.js → spring.js → **faces-rack.js** → **faces-lane.js** → stars-catalog.js → planets.js，其余主体全部内联（box.html:54-6084）。faces-rack / faces-lane 是仅有的两个外置面模块，404 或语法崩时由 typeof 守卫降级 stubFace（box.html:5869、5871，注释「10-27 外审⑥-二」）。

**装配段**（box.html:5865-5881）：
- `FaceHoloScreen = EMIS_TEST ? emisTestFace('holo-screen','灯语墙',…) : FaceLampWall`（:5865；EMIS_TEST=`?emis=1`，:4835）
- `FaceAlmanacRack = FaceRack ?? stubFace('almanac-rack','物候架')`（:5869）
- `FaceFireflyLane = EMIS_TEST ? emisTestFace(…) : FaceLane ?? stubFace('firefly-lane','萤火巷')`（:5871）
- `FaceTimeSea = stubFace('time-sea','时间海')`（:5873）；`FaceBase = stubFace('base','现实')`（:5875）
- `FACES_ORDER = [契约壁, 灯语墙, 物候架, 萤火巷, 时间海, 底]`（:5881），面数断言不 match 进错误台账不 throw（:5882）

**面接口形状**（box.html:3929-3932 注释「接口(与《六面 v0.3》一致)」）：`init(host,busRef) / wake() / sleep() / draw(g,env) / input(evt) / snapshot() / send(to,msg) / on(type,fn)`，另有自发光通道 `__hiExtract`（契约壁、灯语墙、emisTestFace 有）。stubFace 实现见 :4019-4065（512 素纸；`__isStub:true` 对测试可见——「?test=1 遇已出生面落 stub 必须判失败，不许假全绿」，:4023）。

**bus**（box.html:3905-3916）：纯内存事件表（Map<type, fn[]>）+ 环形 log 200 条，无持久化。事件一览（代码+《六面-接口与骨架.md》立约）：
| 事件 | 方向 | 出处 |
|---|---|---|
| face.ready | 面→box（init 完成时） | 各面 init；契约 box.html:4804 段 |
| box.wake / box.sleep | box→面（醒眠调度） | box.html:3268、3272 |
| box.retract | box→面（回缩，与 input.retract 同刻） | box.html:3453 |
| lamp.letter | 灯语墙→订阅方（letter 只读引用，订阅方自拷贝） | box.html:5343；消费方 faces-rack.js:222 |
| mail.sent | 灯语墙→订阅方（投刊；契约壁收下亮新光） | box.html:5429；唯一监听方=契约壁 box.html:4805 |
| rack.picked | 物候架→订阅方（收藏 picked 翻转；契约壁拓印候选池消费，**待接**） | faces-rack.js:165；《六面-接口与骨架.md》「已知待接」自认 |
| face.msg | 面通用 send 通道 | 各面 send() |

**醒眠调度**（box.html:3259-3284）："被看见=激活，离开=休眠"；盒态=统一素面（内容不渲染，10-09 修订）；toRoom 只醒 enterFace（:3284）；fold 前 20% 房面仍醒（:3285）；toCube/catch 全眠。

**input(evt) 契约**（《六面-接口与骨架.md》第一节）：type= down/move/up/retract；x,y=屏幕像素；**u,v=面纸坐标**（fwdInput 实现 box.html:3640-3674：11-13 版式模式下 u 线性、v 含滚动偏移 roomScroll；旧模式按面投影四角反算、u 有镜像翻转 :3667-3672）。注意：**长按 300ms 是宿主退面手势，面内"按住"类交互必须落 DOM 层**（接口文档原话；实现在 box.html:3704 room 按下 300ms 不动即 beginRetract）。

**进入路径（2026-11 器物化定本，与旧文档有出入）**：
- 现行手势：盒态摁住盒子（hitOnBox，:805，Path2D 精确判定）→ T1≈350ms armed（六面灯亮+摆正到萤火巷方位，:792-797）→ T2 再 600ms 击发 fireHold（:799-803）→ 转正后起展（快照）→ UNFOLD_MS=3000 开花动画（:744）→ finishUnfoldOpen 进 room（:768-781）。
- **击发目标面固定=萤火巷（面3）**：`unfoldFace = 3`（:741、:801），armHold 摆正 `axisOf(3)`（:794），兜底 beginEnter(3)（:3564）。这是 11-3 方位定本"正面=萤火巷"的落地——当前日常交互唯一可进入的面是萤火巷，其余五面靠 `?still&face=0..5` 静帧钩子查看（:5967，测试/验收路径）。
- 轻点 tap 只记账不触发（:815-822，11-11 定本②）；**双击已退役**（:727 注释，10-28 外审八轮——"连点两下=进两次→退一次，手感无损"）。
- ⚠ 文档差异：《六面-一句话（在建）.md》（10-23 定本 v2）附录写"导航、旋转、停面、双击进入不变"——该句为 10-23 快照，代码在 10-28（双击退役）与 11 月（两段式摁住+固定进萤火巷）已改，文档滞后。
- room 内：拖动=滚动（11-13 长页，:3758）；按住不动 300ms=收回（:3704）；导航手势归盒子、指针事件原样转发醒着的面（:3638 注释）。

**localStorage 键位总表**（六面线，grep 全量核对）：
| 键 | 归属 | 内容 | 出处 |
|---|---|---|---|
| rushi.lamp.mail.v1 | 灯语墙 | 信箱（append-only，永不删改） | box.html:4865 |
| rushi.mail.replyAt | 灯语墙（寄宿邮差） | 萤火巷回信到期时刻；邮差未搬家，将来邮路独立时整体迁出 | box.html:4913；接口文档§四 |
| rushi.rack.v1 | 物候架 | 文档夹（信/日记/收藏/物） | faces-rack.js:17 |
| rushi.lane.v1 | 萤火巷 | 帖/批注树 | faces-lane.js:15 |
| rushi.bonsai.frac | 盒态 | 盆景比例 | box.html:609-629 |
| rushi.wx.cache | 宿主天候 | 天气缓存 | box.html:1124 |
| （rushi.save） | **旧 index.html 线** | 旧契约壁刻痕200/日记100/设置 | js/store.js:8；**box.html 不挂 store.js**（:41-52 无它），六面契约壁 v9 不写用户数据 |

---

## 一 · 契约壁 FaceContractWall（面0 · box.html:4067-4842）——出生（v9 现役）

**版本线**：v7-search 头注释（:4063-4066，2026-10-16，三星寻点·稠密星图）→ v8 升级口子（:4327-4337，2026-10-17 落正本，只列口子不改行为）→ **v9 刻字之墙（:4453 起，2026-10-26 Casey 八答④⑤，现役）**。`__cwDebug.state().v = 9`（:4759）。

**v9 机理**（:4453-4462 注释）：机理反转——字不发光、深刻在墙上（静·恒常）；三团游走光+余光是唯一照明（动·不停歇）；被光照到的笔画才可见（"拂过碑面的手电"）；字亮过不灭（余烬缓沉）；**每次进入重新布字**。参数：EMBER_MAX=60s 余光、LANTERN_N=3 团光、WALL_CHARS_N=5 字（:4464-4470）。

**内容池现状**：字库=内置六字种子 `CHARS = ['裂','钟','光','净','陪','慢']`（:4321），字体楷体 210px（FONT2，:4081）。字骨架=楷体离屏渲染→Zhang-Suen 细化→最远点采样 64-120 点（:4140-4147 注释段）。**用户内容（自留文字/收留文章/文明积累）尚未接入**——v8 口子②就是为此留的（"换字/换体只动 CHARS+FONT2 两处"）。布字=φ 横组（RSPHI.group，:4478-4480），seed=进入时刻取整秒，同会话稳定、重进换字（ensureLayout :4492-4499）；sleep() 清 wallLayout（:4821）+ resetLayout() 生命周期钩子（:4838）。

**与宿主的联动**：天候真源口子 setWeather(k)（:4386-4389，clear/overcast/rain/snow，partly 归 overcast 为 11-14 改），`window.__cwSet` 暴露 + 启动时若天气缓存先到立即对齐（:4388-4389）；四况四色 CW_WALL/CW_LINE/CW_DOT/CW_TORCH（:4339-4352）；时辰系数 cwTimeK 驱动底图烘焙 paintField，跨档自动重烘（:4354-4389）；夜灯自发光通道 hiExtract（:4777，`__hiExtract` 接口 :4840）。

**跨面通信**：init 里 `busRef.on('mail.sent', …)`（:4805）——灯语墙投刊→这面墙亮一点新光 6s 渐隐（draw 内第4段，:4713 注释）+ `window.__cwMails` 计数。

**交互**：`input(evt) {}` 为空（:4826）——纯观赏面，无面内手势。**存储：无 localStorage**（布局纯内存态；刻的内容来自内置种子）。

**成熟度判断**：出生。v9 完整现役（布字/照明/余烬/夜灯/天候/时辰/邮路回执全通），生长点=内容池从六字种子扩展（一句话文档面一状态栏同此口径）。

## 二 · 灯语墙 FaceLampWall（面1 · box.html:4847-5862）——出生（v1 全链路）

**定位**：v1 私人写字台（2026-10-20）。机理注释 :4839-4845："一封信的一生——落笔→成形→封缄→投递→在路上→风化"；三层=墨层（纸面信流·风化变淡）+光层（hi·字光夜不压）+**DOM 写态层（输入零延迟·IME）**；红线"手感快氛围慢——打字零延迟；重量只在封缄与投递"。

**状态机**：`state='read'`（:4975）→ 读态触纸 openWrite（input 'down'，:5849）→ 'write'（:5493）→ 停笔 1.2s 邮戳/朱印浮现（:5271-5287）→ **按住朱印 320ms 封缄** sealLetter（:5297-5310，RSSPRING.haptic('seal') 触觉反馈；印章后信纸回落日期+节气式 letterDate，八答⑧ :5318-5322）→ 分两去向（:5313-5340）：
- **私藏**（draft.to='me'）：直接封口沉入信流——store.add + **bus.emit lamp.letter**（:5343）→ 物候架落档；
- **致刊**（draft.to='kan'）：折信成封 → **信封拖拽**（起点纸·终点刊匣·miss 松手弹回——"信永远拖不丢" :5342-5383）→ 命中刊匣：store.add(to:'kan') + **bus.emit mail.sent**（:5429）+ schedulePostmanReply（:5431）。
- 第三去向"寄给朋友"（外邮路）未实现，等后端——与一句话文档面二"三去向"的校准状态一致（文档=意图，代码=现状）。

**邮差回信（占位）**（:4907-4968 注释"萤火巷邮差回信(占位·10-20): 面3 尚未出生, 调度先寄宿在信箱侧"——注：此注释写于 10-20，萤火巷 10-26 已出生但回信调度未搬家）：投刊后随机延时 45-90s（`?mailFast=1`→8s）投一封回信（REPLY_LINES 四句 :4915-4920）；到期时刻存 `rushi.mail.replyAt`，**关页期间到期→下次载入补投**（resumeReply :4955-4968，"等信"的仪式）。

**存储**：`rushi.lamp.mail.v1`（:4865）append-only 信箱（add 只 push 永不删改）；出厂种子=如是的第一封来信（SEED :4869，"你来啦。这面墙是你的写字台…"）；`?lampFresh` 重置（:4887）；`?mail` 演示三封信（:4874-4879）。

**对外**：事件 lamp.letter / mail.sent / face.ready；接口 send/on/__hiExtract（:5857）；`__lampDebug`（open/close 等验写态钩子 :5795-5797）。input：retract→closeWrite 收笔草稿保留（:5847）；sleep→closeWrite（:5839）。

**成熟度判断**：出生。写信/朱印/私藏/投刊/回信全链路已通；生长点=朋友外邮路（等后端）、邮差迁回萤火巷（远期）。

## 三 · 物候架 FaceRack（面2 · js/faces-rack.js 全文 253 行）——出生（v1，一处待接）

**定位**：v1「文件夹」面三·私域（头注释：2026-10-26 设计稿 v2 落码·Casey"物候架就这么办"）。本体跨呈现存活，皮=纸面列表+DOM 抽出卡，"够用就停"。

**数据**：`rushi.rack.v1`（:17）存 docs 数组；四标签 TABS=信 letters/日记 diary/收藏 keep/物 things（:23-28）；doc 结构 `{id, tab, kind, title, body, ts, picked?, srcTs?}`；种子 7 条（:30-41，含如是第一封信的引用档）。**与设计稿差异**：一句话文档面三状态栏引 10-25 设计稿"三层柜：信/日记/物"，落码为**四标签**（多出的"收藏"=拓印候选池配套）。

**风化**：ageWord/ageAlpha 三档——新近(<3天,α1)/搁了些时候(<21天,α.78)/很久没动(α.55)，无精确日期（:55-63），"物候=记忆按时令浮现，不是按日期归档"的直译。

**皮**：纸面=竖排标签列（RSPHI.group φ 布局）+文档区五行纸条+空态"这一格还空着"+天头藏书票位"此夹属于你"+页脚"只属于你"（paint :69-121）；DOM 抽出卡 #rackCard（标题/正文/风化meta/"拓上墙·已拓再点收回"按钮/放回，:124-163）。

**事件**：收 `lamp.letter` → 信标签**引用式落档**（init 内 busRef.on，:222-229——srcTs 去重 + Object.assign 浅拷贝隔离，10-27 外审⑥-三，"灯语墙是正文真源，这里存条目"）；发 `rack.picked`（:165，picked 翻转时）——设计给契约壁拓印候选池消费，**契约壁侧尚未监听（待接）**，《六面-接口与骨架.md》"已知待接"第一条自认。

**交互/命中**：input down + u,v → hitTab（标签列）/hitDoc（纸条行）→ openCard；retract→closeCard（:244-252 与 :225-238）。

**成熟度判断**：出生。四标签/看卡/落档/收藏翻转已通；待接=契约壁消费 rack.picked（拓印闭环差半步）。

## 四 · 萤火巷 FaceLane（面3 · js/faces-lane.js 全文 401 行）——出生（v1 本机版）

**定位**：v1「巷口+井边+批注+当日报」（头注释：2026-10-26 设计稿 v4 落码·Casey"动手"）。门槛口径（头注释 :13）："读公开；写=入巷（出生版: 本机即已入巷; 真门槛等后端）"。

**版与数据**：四版 BOARDS（:19-24）=井边 well·闲谈 / 灯下 lamp·手艺 / 檐下 eaves·交换 / 告示 notice·巷务（与当日报同名同源）；`rushi.lane.v1`（:15）存 threads 帖/批注树（种子 5 帖，:37-54：井婆/老墨/邮差=AI NPC 标 ai:true，陈舟/小满/匿名=人）。**信纸色**：AI 同族靛青 dianlan（女娲管），个人色=六国色族按名 hash（:25-33）。

**三层视图**（view 状态机 :77）：**gate 巷口**（巷名+木牌四块版心等距+"今日在聊"一句话——"AI 整理·唯一一处·点进不跳" :82-88+"当日报·见巷口邮袋" :158）→ **board 版内**（帖列表一行一条·长则滚动+"← 回巷口"+发帖入口在内容末尾"滚到底才见" :189）→ **thread 看帖**（DOM 批注树缩进 :242-283）。另有 DOM：发帖 renderNew（:295）、**当日报样张 renderPaper**（:316，四版同名同源）。双排序=最新回复浮起/沉（lastReplyTs :62-66）；批注可嵌套回复（addNote :286）。

**11-13 全场景自适应**：paperMeta 版式独立——"host 版式/滚动读 h=内容高; paint 同步"（:76）；laneLayout(pagePh,pageWc)（:90）；命中域与 paint 同源布局（:338 注释），input 前补一帧保证同步（:371）。

**交互**：gate→hitGate（木牌进版 / `__paper__` 开当日报）；board→hitBoard（`__gate__` 回巷口 / `__new__` 发帖 / t* 看帖）（:373-385）；retract→closeLane。

**对外**：face.ready；send/on；`__laneDebug`（threads/view/reseed/openPaper :391-397）。

**特殊地位**：11 月器物化定本后，萤火巷=**唯一日常进入面**（摁住盒子击发固定 unfoldFace=3，见〇节）。

**成熟度判断**：出生（本机版全通：巷口/版内/看帖/发帖/批注树/当日报样张）。生长点=多用户、AI 真源（今日在聊现为静态）、入巷真门槛——全部等后端。

## 五 · 时间海 FaceTimeSea（顶面4）——stub

`stubFace('time-sea','时间海')`（box.html:5873）：512 素纸、wake/sleep 空、input 空、无存储、无事件（仅 face.ready）。一句话文档面五状态栏"星层视觉已有"指的是**盒心天空层**（stars-catalog.js=HYG v40 裁剪 8920 颗可见星 + planets.js 开普勒历算五星五色，box.html:51-52 挂载注释），属宿主画的天空，**不是 time-sea 面纸内容**——面本身无任何实现。定义已齐（10-23："如是的记忆与未来，全览、只读…有话说就去灯语墙"），去时钟化、合订本/年表呈现均为待做。

## 六 · 底面 FaceBase（底5）——stub

`stubFace('base','现实')`（box.html:5875）：素纸 stub，同上无实现。命名=10-23 定（旧名预留/烟火世界退役为品质词）；11-13 已补定义级原话（小型商业联合体：显著门槛/无抽成/纯粹="只有真实且如是，才如实"），全部停留在文档层，索引形态、路引范围待设计（一句话文档面六状态栏自述）。

---

## 成熟度总表（回执同口径）

| 面 | 代码名 | 位置 | 成熟度 | 一句话 |
|---|---|---|---|---|
| 0 契约壁 | FaceContractWall | box.html:4067 | **出生**（v9 刻字之墙现役） | 纯观赏·无存储·内容池=六字种子（生长点） |
| 1 灯语墙 | FaceLampWall | box.html:4847 | **出生**（v1） | 写/朱印/私藏/投刊/邮差回信全通；朋友外邮路等后端 |
| 2 物候架 | FaceRack（js/faces-rack.js） | 外置模块 | **出生**（v1） | 四标签+落档+看卡通；rack.picked 消费端（契约壁拓印）待接 |
| 3 萤火巷 | FaceLane（js/faces-lane.js） | 外置模块 | **出生**（v1 本机版） | 巷口/版内/看帖/发帖/当日报通；多人/AI/门槛等后端；唯一日常入口面 |
| 4 时间海 | stubFace | box.html:5873 | **stub** | 素纸；"星层"在盒心天空层，不在此面 |
| 5 底面 | stubFace | box.html:5875 | **stub** | 素纸；商业联合体定义已入文档，代码零 |

## 待证项 / 文档-代码差异清单

1. **进入手势文档滞后**（前述〇节）：《六面-一句话》10-23"停面、双击进入不变" vs 代码 10-28 双击退役 + 11 月两段式摁住、击发固定进萤火巷。写架构注时应以代码现状为准并注明改版时间线。其余五面的日常进入路径在 11 月版中暂缺（仅 ?still 静帧可看）——是"Step B 替换"中间态还是终态，未见文档定论，**待证**（建议查 11 月复述稿/决策档案）。
2. **接口文档键名缩略**：《六面-接口与骨架.md》§四把灯语墙两键写作"rushi.…"/"rushi.…lyAt"，实际键名 rushi.lamp.mail.v1 / rushi.mail.replyAt（box.html:4865/:4913）——建议回填文档。
3. **rack.picked→契约壁拓印**：事件已立约已发出，消费端未写（接口文档"已知待接"第一条）。lamp.letter→物候架 已闭环可作对照。
4. **旧线并存**：index.html（旧四面：wall-contract/wall-terminal/faces-respond + store.js rushi.save）与 box.html（六面）并存于 web/；六面线不引用 store.js。架构注应说明两条线的数据不互通（旧契约壁刻痕 rushi.save 未迁入六面契约壁 v9）。
5. 邮差回信注释"面3 尚未出生"（box.html:4907，10-20 写）已过时（萤火巷 10-26 出生）——仅注释陈旧，行为不变（回信仍寄宿信箱侧）。
