# nuwa-2.0 · 项目目录说明

> **项目一句话**：如是 = 以「找回选择的理由」为核心的数字茶馆世界；原型期 = Canvas 2D 长卷游戏（萤火巷）+ AI 生成组件管线（LoRA 训练闭环）。当前唯一产品入口：`live/integrated.html`（自包含单文件）。
> 本说明成文于 **2026-08-25**（全目录整理归档之后）。详细版见 `docs/报告/项目目录结构说明-2026-08-25.html`。

---

## 目录总览

```
nuwa-2.0/
├── live/                            # 活体产品目录（唯一入口）
│   ├── integrated.html              # 唯一产品 · 自包含单文件
│   ├── techdebt.md                  # 技术债清单
│   └── assets/bg/                   # 4 张背景图（产品资源）
│
├── docs/                            # 唯一文档区
│   ├── gdd/                         # 游戏设计文档 gdd-01 ~ 09
│   ├── 规划/                        # 当前主线：进度更新、项目状态与决策档案、todo 等
│   │   └── _archive/                # 被取代的旧计划（7 份）
│   ├── 设计决策/                    # 论证-*、架构决策、方案设计（35）
│   ├── 报告/                        # 系统报告、图册、工作整理（13）
│   ├── 素材/                        # 文案 / 设定素材（7）
│   ├── 周报/                        # （原位）
│   ├── 如是·公开日志/               # （原位）
│   ├── readme.md
│   └── techdebt.md
│
├── training/                        # AI 训练资产（不入库）
│   ├── components/ components-t/ components-v4/ components-v4-t/  # 组件 PNG 图库（205）
│   ├── models/                      # 5 × safetensors（含 rushi-style-v4 定稿）
│   ├── train-set/ -clean/ -v4/ -v4b/ -v4b-final/                   # 训练集五版演进（186）
│   ├── v4-参考池/                    # 参考图（32）
│   ├── _docs/                       # 指引 / 规范 / 工作单（16）
│   ├── _scripts/                    # 抠图 / 清洗 ps1（2）
│   └── _zips/                       # 备份 zip ×2（159.5 MB，待 Owner 定删留）
│
├── assets/concept-art/              # 视觉概念资产（原位）
├── 展示/                            # 展示用 HTML 存档（原位）
├── prototype/                       # P1~P5 原型验证引擎（07-27 冻结）
│   └── _legacy-server/              # 旧代 Node 服务端脚本（原 scripts/ 并入）
├── rushiyuanxing/                   # Godot 试做项目（源码保留，缓存待删）
│
└── archive/                         # 历史归档区
    ├── live-debug-2026-08/          # 原 live/ 的调试脚本（fix/dbg/show/find/chk/misc 六类）
    ├── live-legacy-modules/         # 10 个 core/verify 配对早期模块
    ├── live-legacy-html/            # 5 个旧代单页 HTML
    ├── reorg-scripts/               # 6 个 _reorg*.ps1 一次性迁移脚本
    ├── backups/                     # integrated.html.bak 等备份
    └── （既有 26 个第一代旧原型文件，原位）
```

---

## 各目录一句话说明

| 目录 | 说明 | 文件数 | 时间跨度 |
|---|---:|---:|---|
| `live/` | **活体产品**：`integrated.html` 是唯一入口（自包含、零外部引用）；`assets/bg/` 是产品背景图 | 6 | 07-31 ~ 08-25 |
| `docs/` | **唯一文档区**：按 gdd / 规划 / 设计决策 / 报告 / 素材 五类 + 周报、公开日志 | 91 | 07-27 ~ 08-25 |
| `training/` | **AI 训练资产**（不入库）：组件图库、模型、五版训练集 + `_docs/_scripts/_zips` 收拢区 | 448 | 08-21 ~ 08-25 |
| `assets/` | 视觉概念资产（concept-art） | 14 | 07-27 ~ 08-13 |
| `展示/` | 展示用 HTML 存档 | 7 | 07-27 ~ 08-13 |
| `prototype/` | P1~P5 原型验证引擎（已冻结），`_legacy-server/` 为并入的旧代服务端 | 25 | 07-27/28 |
| `rushiyuanxing/` | Godot 试做项目，源码保留；`.godot/` 缓存为删除候选 | 41 | 07-27 |
| `archive/` | **历史归档区**：本次整理新增 5 个子类 + 既有第一代旧原型 | ~500 | 07-27 起 |

---

## 符号约定

- **`_` 前缀文件**（`_fix*` / `_dbg*` / `_show*` / `_find*` / `_chk*` 等）= 一次性调试脚本 / 临时产物。调试时代已于 **08-21** 结束，全部归档至 `archive/live-debug-2026-08/`。看到 `_` 开头的脚本即知是历史产物，不参与产品运行。
- **`_archive/`** = 被取代的旧规划（docs/规划 下）。
- **`_legacy-server/`** = 旧代服务端脚本（prototype/ 下）。
- **`_docs/` `_scripts/` `_zips/`** = training/ 内的支撑物收拢区（指引文档 / 工具脚本 / 备份压缩包），下划线表示「杂项，非训练资产本体」。
- **纪律**：任何新写入 `live/` 的 `_` 前缀文件，当天归档，不留夜。

---

## 删除候选（⏳ 待 Owner 确认，勿自行删除）

| 候选 | 大小 | 理由 |
|---|---:|---|
| `rushiyuanxing/.godot/` | 8.1 MB | Godot 编辑器缓存，可自动再生成；`project.godot` 等源码保留 |
| `training/_zips/train-set-v4b-final.zip` | 132.9 MB | 与 `train-set-v4b-final/` 目录重复；决策档案标注「仅备份」——删除前建议先比对 zip 内清单与目录哈希 |
| `training/_zips/如是训练集-26张-2026-08-21.zip` | 26.6 MB | 与 `train-set/` 目录重复，同上 |

> 提示：`docs/techdebt.md`（08-04）与 `live/techdebt.md`（08-11）内容部分重复，建议人工核对后合并保留一份（放 docs/）。