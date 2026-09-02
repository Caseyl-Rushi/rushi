# 文件结构盘点报告：《如是》nuwa-2.0 目录

> 整理员：subagent_C（文件结构整理员） | 执行时间：2026-08-25 22:35
> 盘点范围：`A:\如是AI\shamayin\nuwa-2.0\` 全目录（1149 个文件，共约 2008.7 MB）
> 辅助产物：`_scan_files.csv`（全量文件清单，1149 行，含路径/大小/时间，可作核对与回滚依据）

---

## 1. 现状总览

| 目录 | 文件数 | 大小 | 时间跨度 | 性质 |
|---|---:|---:|---|---|
| **live/** | 497 | 6.8 MB | 07-31 ~ 08-25 | 活体产品目录（当前唯一入口 = integrated.html） |
| **training/** | 448 | 1956.3 MB | 08-21 ~ 08-25 | AI 训练资产生态（不入库，点数量即可） |
| **docs/** | 91 | 0.7 MB | 07-27 ~ 08-25 | 文档区（70 md + 21 html，含 周报/5、如是·公开日志/1 子目录） |
| **rushiyuanxing/** | 41 | 12.8 MB | 07-27 | Godot 试做项目（含 .godot/ 缓存 29 文件 / 8.1 MB） |
| **archive/** | 26 | 0.3 MB | 07-27 | 既有历史归档（第一阶段旧原型，结构合理，不动） |
| **prototype/** | 21 | 0.3 MB | 07-27/28 | P1~P5 原型验证引擎（07-27 冻结） |
| **assets/** | 14 | 31.4 MB | 07-27 ~ 08-13 | 视觉资产 concept-art（结构合理，不动） |
| **展示/** | 7 | 0.1 MB | 07-27 ~ 08-13 | 展示用 HTML 存档（结构合理，不动） |
| **scripts/** | 4 | 0.03 MB | 07-27/28 | 旧原型 Node 工具（与 prototype/ 同代，待归并） |

**training/ 内部（AI 资产，不入库，仅供计数）：**

| 子目录 | 文件数 | 大小 | 内容 |
|---|---:|---:|---|
| components/ + components-t/ + components-v4/ + components-v4-t/ | 205 | 266.7 MB | 组件 PNG 图库（v4 含 .gitkeep/README） |
| models/ | 5 | 966.5 MB | .safetensors 模型 ×5 |
| train-set/ + -clean/ + -v4/ + -v4b/ + -v4b-final/ | 186 | 508.4 MB | 五版训练集（存在版本演进，**保留现状**） |
| v4-参考池/ | 32 | 55.0 MB | 参考图 |
| 根目录杂项 | 22 | ~160 MB | zips ×2（159.5 MB）、ps1 ×2、md/html 指引文档 ×18 |

---

## 2. live/ 明细分类（重点）

live/ 是污染最严重的目录：497 个文件中 **474 个是 `_` 前缀调试/临时产物**（783 KB），真正的产品文件只有 23 个。

### 2.1 产品文件（23 个，保留原地）

| 文件 | 大小 | 日期 | 说明 |
|---|---:|---|---|
| integrated.html | 213.6 KB | 08-25 | **唯一当前产品**（自包含单文件） |
| techdebt.md | 0.9 KB | 08-11 | 技术债清单（与 docs/techdebt.md 重复，见 §3c） |
| live/assets/bg/*.png | 4×1.25~1.79 MB | 08-21 | 背景图（产品资源） |
| *-core.js + *-verify.js（breath/danyuan/nuwa/sophon/thoroughfare ×2） | 10 个文件，36.9 KB | 08-03 | 早期模块成对验证脚本（**07-31/08-03 代**，已融入 integrated.html 之前的产品） |

### 2.2 下划线调试脚本（474 个，按前缀分类统计）

| 前缀 | 数量 | 大小 | 时间范围 | 说明 |
|---|---:|---:|---|---|
| `_fix*` | 257 | 454 KB | 08-09 ~ 08-21 | 一次性改文件脚本（改 integrated.html / memory 日志等） |
| `_dbg*` | 37 | 16 KB | 08-13 ~ 08-14 | 调试打印脚本 |
| `_show*` | 35 | 10 KB | 08-14 ~ 08-15 | 状态查看脚本 |
| `_find*` | 34 | 19 KB | 08-12 ~ 08-15 | 代码检索脚本 |
| `_chk*` | 17 | 8 KB | 08-14 ~ 08-15 | 检查脚本 |
| `_reorg*.ps1` | 6 | 17 KB | 08-13 | **一次性的文件归位脚本（GBK/BOM 双份重复 ×3 组），已执行完毕** |
| `_t_out*.txt` | 3 | 2 KB | 08-13 | 终端输出日志（纯临时） |
| `_issue* / _terminal* / _audit* / _deepcheck* / _display* / _extract* / 其余单例` | ~85 | ~250 KB | 08-12 ~ 08-21 | 杂项一次性脚本 |
| `.openclaw_tmp_check.js` | 1 | 89.8 KB | 08-09 | 工具临时文件（临时产物） |
| integrated.html.bak-2026-08-15 | 1 | 199.7 KB | 08-15 | 旧版备份（应入 archive，无需留在现场） |

**关键时间信号**：全部 `_*.js` 最后修改日为 **08-21**；integrated.html 最后修改日为 **08-25**（其后 4 天无任何调试脚本产生）→ 调试脚本时代已结束。

### 2.3 其他 HTML（6 个）

| 文件 | 大小 | 日期 | 判定 |
|---|---:|---|---|
| sophon.html | 34 KB | 08-02 | 旧代单页（08-02 前作品）→ 归档候选 |
| hello-world.html | 38.8 KB | 07-31 | 最早原型页 → 归档候选 |
| debug-minimal.html | 3.9 KB | 08-02 | 调试用最小页 → 归档候选 |
| fuguang-verify.html / piying-verify.html | 4.4 KB ×2 | 08-03 | 模块验证页 → 归档候选 |

---

## 3. 冗余 / 错位 / 命名混乱清单

### a) 明显冗余/临时产物（可安全处理）
1. `.openclaw_tmp_check.js`（89.8 KB，工具遗留临时文件）
2. `_t_out*.txt` ×3（终端输出日志）
3. `_reorg*.ps1` ×6（三个脚本各存 GBK 与 BOM 双份，均为已执行完的一次性迁移脚本）
4. `integrated.html.bak-2026-08-15`（旧备份，留在现场只剩混淆作用）
5. `rushiyuanxing/.godot/`（29 文件 / 8.1 MB，Godot 可再生成的缓存；删除仅影响下次打开时重新导入）

### b) 历史调试脚本（应整体归档，见 §4-A）
6. live/ 下 465 个 `_*.js`（08-09 ~ 08-21 一次性脚本）
7. 10 个 `*-core.js / *-verify.js` 配对（08-03 代早期模块，已成对木乃伊）
8. 5 个旧代 HTML（sophon/hello-world/debug-minimal/fuguang-verify/piying-verify）

### c) 命名不规范的重复/多版本文档（docs/）
9. **被取代的规划文档**：`开发计划.md`(07-27)、`两周计划-2026-07-27.md`、`三个月诞生计划-2026-08-04(.md/.html)`、`两个月作战计划-2026-08-04(.md/.html)`、`两个月路线图-2026-08-04.html` —— 当前主线是「三个月诞生计划-进度更新」系列（08-13、08-15）+ `如是-项目状态与决策档案`(08-25)；旧 07-27/08-04 规划已历史化。
10. **techdebt.md 双份**：`docs/techdebt.md`(08-04, 1.4 KB) 与 `live/techdebt.md`(08-11, 0.9 KB) 并存 → 建议人工核对后合并保留一份至 docs/。
11. html/md 成对文档 13 组（如 组合方案-背景贴图接入、视觉一体化方案 等）——**保留**（md 为源、html 为渲染版，是工作惯例），仅需在 docs/ 内按类分组。

### d) 位置错乱
12. **training/ 根目录混入 18 份文档 + 2 个 ps1 脚本**（组件生产器-生成规范 v1/v2、组件生成工作单、触手训练指引、liblibai 训练指引、抠图脚本.ps1、清洗脚本.ps1 等）——资产目录里混了流程文档。
13. **training/ 根目录 zips ×2**：`train-set-v4b-final.zip`(132.9 MB) + `如是训练集-26张-2026-08-21.zip`(26.6 MB)——与已解压目录高度重复，拖慢 git 且占空间。
14. **scripts/**（4 文件：array-engine.js、server.js、thoroughfare.js/.test.js）与 prototype/ 同代（07-27/28）且无任何引用方，身份尴尬。
15. live/ 近 500 个调试文件与 23 个产品文件混居（§2 已述）。

---

## 4. 关键安全检查：integrated.html 引用核对

对 live/ 下全部 6 个 HTML 做了逐文件扫描（`src`/`href`/动态加载/任意 `_xxx.js` 字样正则）：

- ✅ **integrated.html：0 个外部引用，完全自包含**（仅 1 个内联 `<script>`；脚本内的 `res.js` 字样为 `res.status`/`res.json()` 误匹配，非文件引用）
- ✅ **其余 5 个 HTML 同样无任何 `_*.js` 引用**（debug-minimal、fuguang-verify、hello-world、piying-verify、sophon）
- ✅ **非下划线 JS 之间的依赖**：仅 `*-verify.js → require('./*-core.js')` 一种依赖关系。**核心结论：移动 live/ 下任何 `_*.js` 都不会破坏任何 HTML 的运行**；唯一约束是 **core/verify 必须成对移动**（相对路径依赖）。
- ✅ 无任何文件引用 `_reorg*.ps1`、`.openclaw_tmp_check.js`、`scripts/`、`prototype/`。
- ✅ 仓库根 `A:\如是AI` 是 git 仓库（近期提交在训练资产，历史可回溯），移动操作均为纯 `Move-Item`，不动内容。

---

## 5. 归类整理方案（按动作分组，含风险分级）

> 风险说明：绿=绝对安全（已核实零引用 / 纯临时物）；黄=低风险（移动后路径变化，但无代码引用，仅人为查找习惯变化）；橙=中风险（需二次确认）；红=删除候选（必须 Owner 确认）。

### 动作组 A：live/ 调试脚本整体归档（绿，465 个文件）
| 动作 | 对象 | 理由 |
|---|---|---|
| 移动 | live/ 全部 465 个 `_*.js` → `archive/live-debug-2026-08/`（按前缀建子目录 `fix/ dbg/ show/ find/ chk/ misc/`） | 已核实 zero 引用；08-21 后无新增；git 可回溯 |
| 移动 | 10 个 core/verify 配对 → `archive/live-legacy-modules/`（配对同目录移动） | 依赖仅限配对内部；产品已内联进 integrated.html |
| 移动 | 5 个旧代 HTML → `archive/live-legacy-html/` | 无引用，历史价值保留 |

**绝对安全依据**：§4 全量扫描 = 0 处引用；移动不改内容；目标均在 nuwa-2.0 内。

### 动作组 B：临时产物清理（绿，11 个文件）
| 动作 | 对象 |
|---|---|
| 移动 | `_t_out*.txt` ×3 → archive/live-debug-2026-08/misc/（或直接删，先归档稳妥） |
| 移动 | `.openclaw_tmp_check.js` → archive/live-debug-2026-08/misc/ |
| 移动 | `_reorg*.ps1` ×6 → `archive/reorg-scripts/`（保留 GBK/BOM 双份不动，防误操作丢参考） |
| 移动 | `integrated.html.bak-2026-08-15` → `archive/backups/` |

### 动作组 C：docs/ 按语义分子目录（黄，仅移动不改内容）
- `docs/gdd/`：gdd-01~09（9 份）
- `docs/规划/`：当前主线文档（三个月诞生计划-进度更新-2026-08-15、如是-项目状态与决策档案、todo.md、想法汇总 等）
- `docs/规划/_archive/`：被取代的旧规划（开发计划、两周计划、三个月诞生计划-2026-08-04、两个月作战计划-2026-08-04、两个月路线图-2026-08-04）
- `docs/设计决策/`：论证-* 系列、架构决策、方案类（三层空间布局定义、相控阵实体层-架构决策、中层设计、上层架构 等）
- `docs/报告/`：回响系统报告、工作整理、图册、进度更新 html 等
- 周报/、如是·公开日志/ 保持原位
- techdebt.md 双份 → 合并到 docs/（人工核对一次内容差异，**需 Owner 拍板**，橙）

> 风险说明：docs 无任何代码引用方，纯人工阅读；历史计划入 `_archive/` 不丢失。

### 动作组 D：training/ 根目录瘦身（黄）
| 动作 | 对象 |
|---|---|
| 移动 | 18 份 md/html 指引文档 → `training/_docs/`（训练日志.md、组件生产器-生成规范 v1/v2、触手训练指引、liblibai 训练指引、v4训练集方案、组件生成工作单、训练集说明、训练集水印清洗记录 等） |
| 移动 | `抠图脚本-透明底-2026-08-24.ps1`、`清洗脚本-裁剪水印-2026-08-22.ps1` → `training/_scripts/` |
| 移动 | zips ×2 → `training/_zips/`（先移不删；与已解压目录重复判定留待 Owner） |

### 动作组 E：回可归档的旧项目区（黄）
| 动作 | 对象 |
|---|---|
| 移动 | `scripts/` 整体（4 文件）→ `prototype/_legacy-server/`（与 prototype 同代同族，合并后可后续评估整体归档） |
| 保持 | prototype/、archive/、assets/、展示/ 现状不动（结构已合理） |

### 动作组 F：删除候选（红，必须先 git commit + Owner 确认）
| 候选 | 大小 | 理由 | 备注 |
|---|---:|---|---|
| rushiyuanxing/.godot/ | 8.1 MB | Godot 自动再生成 | 删前确认不再需要该项目的编辑器缓存；`project.godot` 等源码保留 |
| train-set-v4b-final.zip | 132.9 MB | 与 train-set-v4b-final/ 目录重复 | 先比对 zip 内清单与目录文件哈希一致后再删 |
| 如是训练集-26张-2026-08-21.zip | 26.6 MB | 与 train-set/ 目录重复 | 同上 |

### 明确不建议动的部分（保持现状）
- **integrated.html**：唯一产品，08-25 仍活跃
- **training/ 的 components/models/train-set 各版本**：训练工作流在演进中（v4/v4b/v4b-final 是迭代替换关系，由训练环节自己管理；`v4-参考池`保留）
- **13 组 html/md 成对文档**：md 源 + html 渲染是既有惯例
- **rushiyuanxing/ 源码部分**（scenes/assets/scripts/project.godot）：Godot 试做，保留

---

## 6. 整理后目标目录树

```
nuwa-2.0/
├── live/                          # ← 清爽：只剩产品
│   ├── integrated.html            # 唯一入口（自包含）
│   ├── techdebt.md                # （或并入 docs/，二选一）
│   └── assets/bg/                 # 4 张背景图
│
├── docs/                          # 唯一文档区
│   ├── gdd/                       # gdd-01 ~ 09
│   ├── 规划/                       # 当前主线：三个月诞生计划-进度更新、项目状态与决策档案、todo 等
│   ├── 设计决策/                   # 论证-*、架构决策、方案设计
│   ├── 报告/                       # 系统报告、图册、工作整理
│   ├── 周报/                       # （原位）
│   ├── 如是·公开日志/               # （原位）
│   └── 规划/_archive/             # 被取代的旧规划（两周计划、两个月作战计划…）
│
├── training/                      # AI 资产（不入库）
│   ├── components/ components-t/ components-v4/ components-v4-t/
│   ├── models/                    # 5 × safetensors
│   ├── train-set/ -clean/ -v4/ -v4b/ -v4b-final/
│   ├── v4-参考池/
│   ├── _docs/                     # ← 指引/规范/工作单文档收拢于此
│   ├── _scripts/                  # ← 抠图/清洗 ps1
│   └── _zips/                     # ← 两个 zip（待 Owner 定删留）
│
├── assets/concept-art/            # 视觉资产（原位）
├── 展示/                          # 展示 HTML（原位）
├── prototype/                     # P1~P5 原型引擎（冻结）
│   └── _legacy-server/            # ← scripts/ 并入
├── rushiyuanxing/                 # Godot 试做（删除 .godot 缓存后可瘦身 8MB）
│
└── archive/                       # 历史归档（扩充分类）
    ├── live-debug-2026-08/        # ← 465+ 调试脚本（按 fix/dbg/show/find/chk/misc 子分类）
    ├── live-legacy-modules/       # ← 10 个 core/verify 配对
    ├── live-legacy-html/          # ← 5 个旧代 HTML
    ├── reorg-scripts/             # ← 6 个 _reorg*.ps1
    ├── backups/                   # ← integrated.html.bak
    └── （保留既有 26 个旧原型文件）
```

**预期效果**：live/ 497 → 约 8 个文件；根目录叙事 = live（活的）+ docs（想清楚）+ training（正在养）+ archive（历史），一眼可读。

---

## 7. 实施建议（给主代理/执行代理）

1. **执行姿势**：全部用 `Move-Item`，绝不 COPY+DELETE，也不改文件内容；先 `git add -A && git commit`（或至少记录 `_scan_files.csv` 快照）再动手。
2. **顺序**：组 B（临时物）→ 组 A（调试脚本）→ 组 C/D（文档归类）→ 组 E（scripts 归并）→ 组 F 仅列清单等 Owner 批示。
3. **回滚**：任何一步 Move-Item 出错，用 `_scan_files.csv` 中的原路径反查即可恢复；毫无破坏性。
4. **统计口径**：占空间大头在 training/（1.96 GB），live/ 的 474 个调试文件总量仅 783 KB——本次整理追求的是**目录可读性**而非省空间；省空间要等组 F 的 zip/.godot 删除（约 168 MB）。