# TECHDEBT.md — 技术债记录

## 开放

### 1. D.getKindnessFor 跨模块查询（2026-08-05）
**问题**：浮光 render() 循环中调用丹元 `getKindnessFor(cell.id)` 做跨模块查询。当前 activeKindness 数据量小无影响，但若增长到数百条可能有性能开销。
**方案**：将来把善意物件直接注入 cell.attached 上（如 `cell.attached._kindness = event`），消除跨模块查询。
**触发时机**：activeKindness 增长到 50 条以上或渲染帧率下降时。

### 2. 房间无缝环形滚动（2026-08-11）
**问题**：64列房间滑动到边界时有跳变，非真正360°无缝。影子渲染、wrap列扩展、循环偏移三方案均未完全解决。
**方案**：将来重构渲染管线时启用纹理重复(Canvas createPattern)或环形缓冲区数据结构。
**影响**：当前不影响任何核心功能——房间仍然可看到四面墙、可转换到街道。