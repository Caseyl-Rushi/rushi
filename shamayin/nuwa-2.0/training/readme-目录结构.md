# training/ 目录结构与保留策略（2026-09-02 整理定档）

> 本轮整理原则：旧版本资产不删除（可回溯），移入 `_legacy/` 归档区；现役区只放正在使用的东西。

## 现役区（顶层）

| 目录/文件 | 内容 | 状态 |
|---|---|---|
| `models/` | v1/v3/v4 五个 safetensors（各 193MB） | ✅ 现役：v4 正式版；v1/v3 历史版本（决策 #4 资产不入 git） |
| `train-set-v4b/` | v4 正式训练集 48 张 | ✅ 现役（v4b-final 副本已删，zip 备份在 `_zips/`） |
| `components-v4/` | v4 原始出图（哈希文件名，白底） | ✅ 现役：回溯出图源头 |
| `components-v4-t/` | **55 张透明底组件母库**（树18/店7/灯4/人物6/场景件8/信物12） | ✅ 现役：最重要资产；live 内 43 张是它的部分副本，12 张信物待接入 |
| `_docs/` | 训练指引/方案/手册 | ✅ 现役 |
| `_scripts/` | 抠图等脚本 | ✅ 现役 |
| `_zips/` | train-set-v4b-final.zip 等 | ✅ 保留（已撤出 git 跟踪） |
| `如是组件图块集.tsx` | Tiled 图块集 | ✅ 现役 |

## 归档区 `_legacy/`（2026-09-02 移入，不删除）

| 目录 | 内容 | 归档理由 |
|---|---|---|
| `train-set-v1/` | 第一代训练集 28.5MB | v1 时期产物，已被 v4b 取代 |
| `train-set-clean/` | v1 清洗版 94.8MB | 同上 |
| `train-set-v4/` | v4 初版训练集 117MB | 已被 v4b（48张定稿）取代 |
| `components-v1-raw/` | v1 组件原始出图 84MB（哈希文件名） | 已被 v4 组件取代 |
| `components-v1-transparent/` | v1 透明底组件 129MB | 已被 v4-t 取代 |
| `v4-参考池/` | Qwen 参考图池 55MB | v4b 已吸收（Qwen 质感 20 张在列），原池留档 |

## 历史删除记录（本轮）

- `train-set-v4b-final/`（134.5MB）：与 train-set-v4b 逐字节一致（仅红灯笼一图为 final 内高分辨率版，与 zip 一致）——纯冗余副本，zip 已留档，删除。
- `live/assets/components/` 的 git 跟踪（47.8MB）：决策 #4 AI 资产不入库，撤出跟踪盘上保留。
- `training/_zips/*.zip` 的 git 跟踪：同上。
- `docs/规划/yinghuoxiang-blueprint-v1.png`：与"萤火巷蓝图预览v1.png"同哈希，重命名残留。
- `.openclaw/tmp/` 全部：sophon 七核心在 docs/设计决策/ 有同哈希正式归档。

## 待 Casey 决定（未动）

1. **models/ 里 v1、v3 四个文件（含 copy 共 773MB）**：v4 已定稿无需重训；v1/v3 是历史版本。copy 文件与主文件哈希不同（疑为 epoch1/epoch2 双存档）。→ 若确认不留，可删 773MB；若留，可移 `_legacy/models/`。
2. **`.git` 体积 462MB**：历史提交里有组件 PNG 与 zip 的快照。彻底瘦身需要重写历史（有风险）——建议不动，未来如果 repo 要推远端再处理。
3. **`如是-26张训练集-2026-08-21.zip`（26.6MB）**：v1 时期训练集 zip，若确认 v1 全线退役可删。
