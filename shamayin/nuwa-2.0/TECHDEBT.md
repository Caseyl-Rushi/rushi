
## 2026-10-27 外审⑦: env 契约收敛(lampClock 依赖注入化)
- 现状: 灯语墙风化用 lampClock(performance.now 节流 1s)——依赖「两次 draw <1s」隐含假设; 测试多轮/延时 draw 可能翻红。
- 方向: 宿主 env 统一注入时钟(env.t=相位 / env.wallClock=风化), 面内不自取 Date.now/performance.now; TENV 补 wallClock 即确定性。
- 时机: faces-rack / faces-lane 稳定后, 一轮「env 契约收敛」一起做(六面统一改)。