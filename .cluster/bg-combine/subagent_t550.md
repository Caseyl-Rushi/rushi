# NVIDIA T550 本地跑 AI 图像模型可行性核验

> 核验时间：2026-08-21 | 核验人：显存门槛核验员（subagent）
> 结论先行：**T550（4GB GDDR6 / 1024 CUDA / 无 Tensor Core）可勉强做 SD1.5 的 LoRA 训练与低分辨率推理（极慢），SDXL/FLUX 本地基本不可行；在线训练/生成平台是现实替代路径。**

---

## 一、T550 规格（已核实，多来源一致）

| 项目 | 数值 | 来源 |
|---|---|---|
| 架构 | Turing，核心代号 **TU117**（与 GTX 1650 / MX550 同源） | TechPowerUp、nanoreview |
| CUDA 核心 | **1024**（64 TMU / 32 ROP） | TechPowerUp |
| 显存 | **4 GB GDDR6，64-bit 位宽，带宽 ~112 GB/s** | TechPowerUp、notebookcheck、160.com |
| 频率 | Base 1065 MHz / Boost ~1665 MHz | TechPowerUp、notebookcheck |
| FP32 算力 | **~3.4 TFLOPS**（TechPowerUp 口径 3.410） | TechPowerUp |
| FP16 算力 | notebookcheck 标 7.2 TFLOPS FP16，**与 TechPowerUp 等其他来源矛盾（TU117 无独立 FP16 单元/Tensor Core，通常 FP16≈FP32 速率），存疑，见"不确定项"** | notebookcheck |
| Tensor Core | 无（Turing 消费级 TU117 不带 Tensor Core） | 推论（未查到 T550 官方单独标注） |
| 形态 | **仅笔记本（Mobile）**，无独立显示输出（经 Optimus 走核显），TDP 约 23W | notebookcheck、hashspace（TDP 23W） |
| 定位 | 移动工作站入门级（戴尔 Precision 3470 等机型搭载） | 51CTO |

来源：
- https://www.techpowerup.com/gpu-specs/t550-mobile.c3918
- https://www.notebookcheck-cn.com/NVIDIA-T550-Laptop-GPU.677368.0.html
- https://nanoreview.net/en/gpu/nvidia-t550-mobile
- https://www.160.com/gpu/t550-mobile
- https://www.hashspace.cn/gpu-t550-laptop-gpu.html
- https://server.51cto.com/article/721516.html（Precision 3470：T550，显存4GB，GDDR6）

---

## 二、LoRA 训练显存门槛

### SD1.5 LoRA 训练
- **最低口径（官方，kohya 本人）**：kohya-ss/sd-scripts issue #63 中 Kohya 明确回复："LoRA training might be work with **6GB** VRAM without full_fp16 option. LoRA training would be possible even on **4 GB**（配合 full_fp16 / 低分辨率 / lowram 等）"。→ **4GB 是"理论上可训练"的下限，6GB 是无 full_fp16 的宽松下限。**
  - https://github.com/kohya-ss/sd-scripts/issues/63
- **社区/教程常用口径**：多数中文教程建议 **显存 ≥6GB（推荐 8GB+）**，例如吐司（tusiart）教程："你需要一个 6GB 以上显存的 NVIDIA 显卡，如果没有，可以尝试云端炼丹"；秋叶系教程："显存≥6GB，推荐 8GB 以上"。
  - https://www.tusiart.com/articles
  - https://www.cnblogs.com/yfceshi/p/19026640
- **降显存技巧（来源一致）**：AdamW8bit 省 25–30% 显存（kohya_ss 官方 wiki 确认"AdamW8bit uses less VRAM"）；梯度检查点（gradient checkpointing）可降 30–50% 显存（Puget Systems 实测）；xformers 省注意力显存。
  - https://github.com/bmaltais/kohya_ss/wiki/LoRA-training-parameters
  - https://www.pugetsystems.com/labs/articles/stable-diffusion-lora-training-consumer-gpu-analysis
  - https://www.qwe.edu.pl/tutorial/stable-diffusion-lora-training-beginners-guide

### SDXL LoRA 训练
- **8GB 是硬下限（需特殊优化）**：kohya_ss 社区讨论（#2594）——8GB 卡（RTX 4060 Ti）能否训 SDXL LoRA，结论是可行但必须开 fused backward pass 等优化；sanj.dev 教程："SDXL requires fused backward pass for 8–12GB GPUs. Without it, 24GB is needed"。
- **12–16GB 为"能正常用"区间**：SynpixCloud（2026-02）"8GB — Not viable for SDXL training；12GB — Works for LoRA at 768px；16GB — Comfortable"；另一篇同站文章："LoRA training requires 12–16GB VRAM depending on resolution"。
- **24GB 为"舒适/官方推荐"**：stablediffusionxl.com "24GB 可舒适完成 LoRA 训练，1.5 小时内"；知乎（kohya 全流程教程）"调优后可在 16GB 显存下完成训练"；EasyPhoto 官方 wiki 训练需 20–24G。
- 来源：
  - https://github.com/bmaltais/kohya_ss/discussions/2594
  - https://sanj.dev/post/lora-training-2025-ultimate-guide
  - https://www.synpixcloud.com/blog/sdxl-vram-requirements-guide
  - https://www.synpixcloud.com/de/blog/sdxl-fine-tuning-vram-guide
  - https://stablediffusionxl.com/sdxl-system-requirements
  - https://zhuanlan.zhihu.com/p/639030372
  - https://github.com/aigc-apps/sd-webui-EasyPhoto/wiki/SDXL

### FLUX LoRA 训练
- kohya 更新公告（2024-11，HuggingFace 帖子）声称：得益于 block swap 优化，"**as low as 4GB GPUs can train FLUX LoRA** with decent quality"，24GB 以下速度大幅提升。但这是单一来源的厂商侧公告，未见独立评测佐证；SimpleTuner 官方文档则强调 FLUX 训练"量化启动就需要约 50GB 系统内存"，门槛极高。
- 来源：
  - https://huggingface.co/posts/MonsterMMORPG/982072243005650
  - https://github.com/bghira/SimpleTuner/blob/main/documentation/quickstart/FLUX.md

---

## 三、文生图推理显存门槛

| 模型 | 最低显存（社区共识口径） | 备注/来源 |
|---|---|---|
| SD1.5 推理 | **4GB**（webUI 最低要求；512×512 小图） | 飞书文档、CSDN（"SD1.5 衍生模型 4GB 以上"）、aipixelguide（"4/6GB 显卡先用 SD1.5"） |
| SD1.5 + Forge | **2GB**（Forge 官方宣传） | uisdc 教程 |
| SDXL 推理 | **8GB**（webUI 最低；768×768、batch 1 基线）；流畅 12GB+ | 飞书文档、SynpixCloud（"基础生成最低 8GB，舒适 12GB"）、aipixelguide |
| SDXL + Forge | **4GB**（可跑但慢） | uisdc、Clore.ai 文档（"Forge 可在仅 4GB 显存上运行 SDXL（速度较慢）"） |
| FLUX.1 dev 推理 | FP16 **≥12GB**（有说 24GB 全质量）；FP8 ~12GB；NF4/GGUF 可压到 6–8GB | jarvislabs（"FLUX Dev needs 12GB minimum at FP16…NF4 可在 8GB 上运行"）、localaimaster（12B 参数：FP16 ~24GB / FP8 ~12GB / GGUF 6–8GB）、Clore.ai（"FLUX 实用最低 12GB，完整质量 24GB"） |

- 显存优化手段实测：--medvram 下 FP8 相对 FP16 权重可省 ~800MB（SD1.x）/ ~2.5GB（SDXL）（知乎 TensorRT/优化方案汇总）。
- 来源：
  - https://docs.feishu.cn/v/wiki/MsxqwRSfuiHqFFke15bchOgPnye/a7
  - https://bbs.csdn.net/weixin_28224217/article/details/100254306
  - https://aipixelguide.com/guides/sd15-vs-sdxl
  - https://www.synpixcloud.com/zh/blog/sdxl-vram-requirements-guide
  - https://www.uisdc.com/sd-webui-forge
  - https://docs.clore.ai/guides/guides_v2-zh/tu-xiang-sheng-cheng/sd-webui-forge
  - https://jarvislabs.ai/ai-faqs/best-gpu-for-flux
  - https://localaimaster.com/blog/flux-vram-requirements-by-gpu
  - https://zhuanlan.zhihu.com/p/611173551

---

## 四、4GB 显存实际能做什么（针对 T550）

1. **SD1.5 小图推理：可行，慢。** 4GB 是 SD1.5 webUI 的最低门槛（需 --medvram/--lowvram 或直接上 Forge/ComfyUI）；WayToAGI 口径："4GB 勉强可跑动 SD，出图时间较长；6GB 时 20–50 秒/张"。T550 算力仅 ~3.4 TFLOPS（≈GTX 1650 级别），512×512 出图预计分钟级。4GB 以下强行部署显存溢出几乎必然（什么值得买）。
   - https://www.waytoagi.com/question/51982
   - https://post.smzdm.com/p/a5rvrxmx
   - https://zhuanlan.zhihu.com/p/2053788828905763748（ComfyUI + GGUF 量化 4GB 也能跑，速度偏慢）
2. **SD1.5 LoRA 训练：勉强可行，代价大。** 官方（kohya 本人）确认 4GB 可训（需 full_fp16 + 低分辨率 512×512 + 小 batch + 8bit AdamW + 梯度检查点 + xformers，并用 --lowram 卸载到内存）；但社区教程普遍要求 6GB+，4GB 下训练速度极慢（T550 无 Tensor Core、FP16 无 2:1 加速），一张 LoRA 预计数小时到十几个小时量级。**结论：技术上"能训"，实用上"不建议"。**
3. **SDXL / FLUX：本地不可行。** SDXL 训练需 8GB（优化后）起步、推理 8GB；FLUX 推理至少 12GB（FP16）/6–8GB（量化），训练 4GB 仅见单一厂商公告。T550 全部够不着。
4. **量化 LLM 推理：可跑 3B–4B 级别。** 通用口径：Q4 量化 ≈ 0.5GB/B 参数（7B Q4 ≈ 3.5GB+ 权重，加上 KV 缓存超出 4GB，需部分 CPU offload 或短上下文；4bit 3–4B 模型（Qwen2.5-3B、Llama3.2-3B、Phi-3-mini 等）权重约 2GB，可全显存流畅跑）。8bit 7B ≈ 7GB、FP16 7B ≈ 14GB，均不可行。
   - https://techdiylife.github.io/blog/topic.html?category2=t08&blogid=0058（4bit 7B 显存 3.5G+；8bit 7B 7G+；FP16 7B 14G+）
   - https://wuduoyi.com/llm-finetune/deploy.html（7B：FP16 14GB / INT8 7GB）
   - https://www.cnblogs.com/alex-oos/p/18695704（1.5B–14B 优先 4bit QLoRA）
   - https://zhuanlan.zhihu.com/p/2013763881164616379（0.8B Q4 <1GB，CPU 都能跑）

---

## 五、替代路径（本地训练不可行时成立）

1. **LiblibAI（哩布哩布）在线训练：成立。** 官网明示："免费体验在线训练 AI 绘画模型，checkpoint、LoRA 快速训练，无需部署、对电脑配置没有要求，直接体验 4090 的训练速度"；支持 SD1.5/SDXL/FLUX 系 LoRA。教程确认需领取免费会员才可在线训练，国内可直连。
   - https://www.liblib.art/pretrain
   - https://m.zcool.com.cn/article/ZMTYwNjk3Ng==.html
   - https://www.bilibili.com/video/BV1hC4y157uq（零基础 LoRA 炼丹保姆级教程）
2. **LiblibAI 在线生图（WebUI/ComfyUI）：成立。** 免本地显卡，直接网页跑 SD1.5/SDXL/FLUX 推理。
   - https://www.liblib.art/
3. **阿里云 PAI ArtLab Kohya / EAS 一键部署：成立（付费云）**，支持 Kohya_ss 训练 LoRA 并挂载到 SD 服务。
   - https://help.aliyun.com/zh/pai/lora-training-in-pai-artlab
   - https://help.aliyun.com/zh/pai/use-cases/deploy-a-kohya-sd-model-service-and-train-a-lora-model
4. **按小时租云 GPU（AutoDL 等）跑 kohya_ss：成立**，社区常用（有现成 kohya_ss 镜像，SD1.5/SDXL LoRA 与 Dreambooth）。
   - https://www.codewithgpu.com/i/t4wefan/kohya_ss/kohya-ss-SDXL
5. 吐司（tusiart）官方亦明确建议：无 6GB 显存 → 云端炼丹。
   - https://www.tusiart.com/articles

---

## 六、不确定项（未查到 / 口径冲突）

1. **FP16 算力口径冲突**：notebookcheck 标 T550 "7.2 TFLOPS FP16"，与 TechPowerUp（仅标 FP32 3.410）及其他 TU117 资料（GTX 1650 系 FP16≈FP32 速率、无 2:1 加速）矛盾。**未查到** NVIDIA 官方 T550 规格页，以"FP16 无独立加速单元、与 FP32 同速率"为大概率，但标注存疑。
2. **4GB 训练 SD1.5 LoRA 的实际速度/体验**：仅有 kohya 本人"4GB 可能可训"的官方口径和"6GB+"的社区建议，**未查到** T550/GTX 1650 4GB 实机训练 SD1.5 LoRA 的完整时长实测报告。
3. **FLUX LoRA 在 4GB 上训练**：仅 HuggingFace 帖子单一来源（kohya block swap 公告），**未查到**独立复现评测；且 T550 算力远低于公告测试卡，实际可行性存疑。
4. **SDXL 训练最低显存各来源口径不一**（8GB 优化极限 / 12–16GB 推荐 / 24GB 舒适），取决于分辨率、network dim、是否 fused backward pass，**未查到**权威统一标准。
5. **T550 实际 TDP/频率**随机型（23–35W 区间）浮动，实际算力可能低于标称 Boost 值；具体机型实际出图速度**未查到** T550 专项数据（仅能按 GTX 1650 同级推算）。
6. **LiblibAI 免费额度/次数限制细节**（免费会员可训几次、时长限制）**未查到**官方明确额度页。
