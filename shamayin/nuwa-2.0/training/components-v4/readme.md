# components-v4 组件库（v4 模型首产）

> 2026-08-25 首批 · 三角验证（树/店）· 生产规范见 `training/组件生产器-生成规范v2-2026-08-25.html`
> 原始出图：`components-v4/{树,店}/`（hash 名）· 透明底：`components-v4-t/{树,店}/`（语义名）

## 本批清单（12 张）

### 树（17 张，保留基座）

**第一批（三角验证 · 权重 0.7）**

| 语义名 | 颜色/特征 | 状态 |
|---|---|---|
| tree-v4-green-01 | 黄绿渐变冠 + 圆形草地基座 | ✅ 已抽查（刻度 35 / 切面清晰 / 无水印） |
| tree-v4-lightgreen-01 | 浅黄绿冠 | ✅ |
| tree-v4-darkgreen-01 | 深绿冠 | ✅ |
| tree-v4-yellowgreen-01 | 亮黄绿冠 | ✅ |
| tree-v4-red-01 | 红冠 | ✅ |
| tree-v4-gold-01 | 金棕冠 | ✅ |

**第二批（17:41 后 Casey 补充 · 根目录发现归入树/）**

| 语义名 | 颜色/特征 | 状态 |
|---|---|---|
| tree-v4-red-02 | 红冠（已确认） | ✅ |
| tree-v4-teal-01 | 青绿冠 | ✅ |
| tree-v4-darkgreen-02 | 深绿冠 | ✅ |
| tree-v4-olive-01 | 橄榄绿冠 | ✅ |
| tree-v4-maroon-01 | 红棕冠 | ✅ |
| tree-v4-ash-01 | 灰冠+红细节 | ✅ Casey 裁决保留（9-1），后续可换色复用 |
| tree-v4-green-02 | 深绿冠 | ✅ |
| tree-v4-grey-01 | 灰冠+红棕干 | ✅ Casey 裁决保留（9-1），后续可换色复用 |
| tree-v4-amber-01 | 橙棕冠+蓝细节 | ✅ |
| tree-v4-gold-02 | 浅绿金冠 | ✅ |
| tree-v4-brown-01 | 棕灰冠 | ✅ |

### 店（6 张，平底 · 权重 0.7）

| 语义名 | 颜色/特征 | 状态 |
|---|---|---|
| shop-v4-blue-01 | 浅蓝墙 + 方形平台（店内盆栽） | ✅ 已抽查（刻度 35-40 / 切面清晰 / 无水印） |
| shop-v4-orange-01 | 橙墙 | ✅ |
| shop-v4-brown-01 | 深棕墙 | ✅ |
| shop-v4-red-01 | 红墙 | ✅ |
| shop-v4-red-02 | 橙红墙 | ✅ |
| shop-v4-yellow-01 | 亮黄墙（渐变背景，逐行边缘采样抠图） | ✅ |

## 基底处理备注

- 树全部保留基座（草地平台/土丘）✅ 符合基座政策
- 店全部平底（方形平台/无草地）✅ 符合基座政策
- 全部无水印、无文字

## 抠图参数

容差 40 / 过渡带 18 / 四角采样（渐变背景图用逐行边缘采样）· 脚本：`.openclaw/tmp/抠图v4.js`、`抠图渐变v4.js`
## 温度版 A 组（2026-08-26 新视觉首批入库）

| 语义名 | 类别 | 说明 | 状态 |
|---|---|---|---|
| tree-v4-warm-01 | 树 | 黄绿蘑菇冠·温度版（A） | ✅ 抠图入库 |
| shop-v4-warm-01 | 店 | 暖橙小屋·平底·温度版（A） | ✅ 抠图入库 |
| lantern-v4-warm-01 | **灯（首张）** | 暖黄提灯·温度版（A） | ✅ 抠图入库 |

- B 版（数字呼吸：叶缘微光/全息招牌/冷蓝光）3 张：发光词在 rushi LoRA 下未生效，保留在 components-v4/ 根作试验基线（tree-b/house-b/light-b.png）
- 定调：**数字呼吸由光效层承载**（渲染层加法光晕+冷光），组件出温度版

## P0 第二轮入库（2026-08-27 · 人物/场景件/灯）

### 场景件（8 张，全部合格 · c6 售货机为现代感样板）

| 语义名 | 物件 | 状态 |
|---|---|---|
| scene-v4-stone-table-01 | 石桌（四腿落地无基座，合理） | ✅ |
| scene-v4-well-01 | 水井（自带地貌底座） | ✅ |
| scene-v4-potted-plant-01 | 陶盆绿植（方形托盘） | ✅ |
| scene-v4-bamboo-basket-01 | 竹筐（边缘轻微穿插，风格内） | ✅ |
| scene-v4-street-lamp-01 | 现代路灯（层叠基座） | ✅ |
| scene-v4-vending-machine-01 | 自动售货机（现代感样板·非赛博） | ✅ |
| scene-v4-stone-bench-01 | 石凳（双足原石结构） | ✅ |
| scene-v4-mailbox-01 | 绿色邮筒（双层底座） | ✅ |

### 人物（5 张，v2 提示词产出 · r4 待处理）

| 语义名 | 角色 | 状态 |
|---|---|---|
| character-v4-young-man-hoodie-01 | 靛蓝卫衣青年男 | ✅ 优秀（无技术瑕疵） |
| character-v4-woman-bun-01 | 米白棉麻丸子头女 | ✅ 可用（头身比偏极端，风格内） |
| character-v4-woman-scarf-01 | 砖红围巾长发女 | ✅ 可用（外套偏驼色小偏差） |
| character-v4-elder-01 | 温和老者白发白须 | ✅ 优秀 |
| character-v4-farmer-01 | 草帽农人 | ✅ 可用（服饰与描述偏差但形象成立） |
| character-v4-middle-aged-worker-01 | 中年大叔工装（8-28 重出版） | ✅ 9-1 复核 90 分：中年气质成立（粗眉八字胡·工装），非萌系，可直接用 |

### 灯（新增 3 张，共 4 张）

| 语义名 | 状态 |
|---|---|
| lantern-v4-faceted-01/02 | ✅ 多面体棱角灯（low-poly 风格成立，底座稍重） |
| lantern-v4-stone-pillar-01 | ✅ 石座小柱灯（基座契合） |

（历史快照：P0 轮末曾计 54 张；信物 12 张入库后总数见文末最新盘点 55 张）

## P1 信物入库（2026-08-29 · 9 张）

| 语义名 | 物件 | 状态 |
|---|---|---|
| keepsake-v4-celadon-bowl-01 | 青瓷碗 | ✅ 35分 |
| keepsake-v4-folding-fan-01 | 折扇（墨笔扇面） | ✅ 35分 |
| keepsake-v4-brass-key-01 | 铜钥匙 | ✅ 35分 |
| keepsake-v4-cloth-shoes-01 | 蓝白板鞋 | ✅ low-poly 纯正 |
| keepsake-v4-teapot-01 | 陶土茶壶 | ✅ 35分 |
| keepsake-v4-access-card-01 | 门卡（含 RUSII 字样小瑕疵，可接受） | ⚠️ 可用 |
| keepsake-v4-earphones-01 | 耳机+充电盒 | ✅ 38分 |
| keepsake-v4-radio-01 | 橄榄绿收音机 | ✅ 35分 |
| keepsake-v4-umbrella-01 | 明黄雨伞 | ✅ 38分 |
| keepsake-v4-old-book-01 | 旧书（v2 重出·黛蓝+宣纸米黄·切面硬朗） | ✅ 35分 |
| keepsake-v4-camera-01 | 复古相机（v2 重出·几何盒形+紫砂质感） | ✅ 38分 |
| keepsake-v4-wooden-comb-01 | 木梳（厚圆齿·切面清晰） | ✅ 85分完成度 |

### 重出清单（P1 补）——✅ 已全部完成（8-29/30 重出入库，9-1 复核确认）
- ~~x2 旧书~~ → keepsake-v4-old-book-01 ✅ 35分
- ~~x9 复古相机~~ → keepsake-v4-camera-01 ✅ 38分
- ~~x12 木梳~~ → keepsake-v4-wooden-comb-01 ✅ 85分完成度

**组件库总计：55 张透明底（树 18 / 店 7 / 场景件 8 / 人物 6 / 灯 4 / 信物 12）——六类收口，全部合格（9-1 盘点核实）**
