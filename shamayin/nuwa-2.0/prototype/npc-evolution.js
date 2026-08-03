/**
 * npc-evolution.js — NPC 演化引擎 + 记忆衰减 + 质量护栏（女娲 2.0 P4+P5 合并）
 * 
 * P4: 记忆网络 + 演化引擎
 *   - 赛季更替时处理 NPC 的去留、变异、新生
 *   - 记忆衰减：短期→长期浓缩、过期清理
 *   - 关系演化：关系随时间加固或淡化
 *
 * P5: 质量护栏 + 无人值守运行
 *   - 风格校验：确保演化不崩塌如是的世界观
 *   - 运行监控：异常检测 + 健康报告
 *   - 赛季报告自动生成
 */

// =========================================================================
// 一、记忆网络（P4）
// =========================================================================

/**
 * 记忆衰减系统
 * - 短期记忆（≤7 天）：保留完整细节
 * - 衰减期（7-30 天）：逐渐模糊，浓缩为摘要
 * - 长期记忆（>30 天）：仅保留重要事件（importance ≥ 0.5）
 */
class MemoryDecay {
  static SHORT_TERM_MS = 7 * 24 * 60 * 60 * 1000;    // 7 天
  static DECAY_PERIOD_MS = 30 * 24 * 60 * 60 * 1000;  // 30 天

  /**
   * 对一条记忆进行衰减评估
   * @returns {{ keep: boolean, condensed: string|null, decayLevel: number }}
   */
  static evaluate(memory, now = Date.now()) {
    const age = now - memory.timestamp;
    const level = this.getDecayLevel(age);
    
    // 重要性越高的记忆衰减越慢
    const effectiveLevel = Math.max(0, level - memory.importance * 0.3);
    
    if (effectiveLevel < 0.2) {
      return { keep: true, condensed: null, decayLevel: effectiveLevel };
    }
    
    if (effectiveLevel < 0.6) {
      // 中等衰减 → 浓缩为摘要
      return {
        keep: true,
        condensed: `（${this._timeAgo(age)}前）${memory.summary.slice(0, 30)}`,
        decayLevel: effectiveLevel,
      };
    }
    
    // 高衰减 + 低重要性 → 丢弃
    if (memory.importance < 0.5) {
      return { keep: false, condensed: null, decayLevel: effectiveLevel };
    }
    
    // 高衰减 + 高重要性 → 保留但浓缩
    return {
      keep: true,
      condensed: `（很久以前）${memory.summary.slice(0, 20)}...`,
      decayLevel: effectiveLevel,
    };
  }

  static getDecayLevel(ageMs) {
    if (ageMs < this.SHORT_TERM_MS) return 0;
    if (ageMs > this.DECAY_PERIOD_MS) return 1.0;
    return (ageMs - this.SHORT_TERM_MS) / (this.DECAY_PERIOD_MS - this.SHORT_TERM_MS);
  }

  static _timeAgo(ms) {
    const days = Math.floor(ms / (24 * 60 * 60 * 1000));
    if (days === 0) return '今天';
    if (days === 1) return '昨天';
    if (days < 7) return `${days}天`;
    if (days < 30) return `${Math.floor(days / 7)}周`;
    return `${Math.floor(days / 30)}月`;
  }

  /**
   * 批量衰减一个 NPC 的所有记忆
   */
  static prune(npc, now = Date.now()) {
    const pruned = [];
    const condensed = [];
    
    for (const mem of (npc.memories || [])) {
      const result = this.evaluate(mem, now);
      if (result.keep) {
        if (result.condensed) {
          mem.summary = result.condensed;
        }
        pruned.push(mem);
      } else {
        condensed.push(mem.summary);
      }
    }
    
    npc.memories = pruned;
    return { kept: pruned.length, removed: condensed.length };
  }
}

// =========================================================================
// 二、关系演化（P4）
// =========================================================================

/**
 * 关系随时间和事件自然演化
 * - 频繁互动的熟人 → 关系加固
 * - 长时间不互动 → 关系淡化（但保留残值）
 * - 重要事件 → 关系突变
 */
class RelationshipEvolution {
  /**
   * 对所有关系执行定期衰减
   */
  static decayAll(npc, now = Date.now()) {
    const STALE_THRESHOLD = 30 * 24 * 60 * 60 * 1000; // 30 天不互动
    
    for (const rel of npc.relationships) {
      if (!rel.history || rel.history.length === 0) continue;
      
      const lastInteraction = rel.history[rel.history.length - 1];
      const lastTime = typeof lastInteraction === 'object' ? lastInteraction.time || 0 : 0;
      const daysSince = (now - lastTime) / (24 * 60 * 60 * 1000);
      
      if (daysSince > 30) {
        // 超过 30 天不互动，关系淡化
        const decayAmount = Math.min(0.3, (daysSince - 30) * 0.01);
        
        // 高重要性关系淡化更慢
        const importance = rel.type === 'family' ? 0.1 : (rel.type === 'friend' ? 0.2 : 0.3);
        
        if (rel.affinity > 0) {
          rel.affinity = Math.max(0.1, rel.affinity - decayAmount * importance);
        } else {
          rel.affinity = Math.min(-0.1, rel.affinity + decayAmount * importance);
        }
      }
    }
  }

  /**
   * 两个 NPC 互动后更新关系
   */
  static interact(npcA, npcB, eventType, intensity = 0.5) {
    // 找到或创建双向关系
    let relAToB = npcA.relationships.find(r => r.targetId === npcB.id);
    let relBToA = npcB.relationships.find(r => r.targetId === npcA.id);
    
    if (!relAToB) {
      relAToB = { targetId: npcB.id, type: 'acquaintance', affinity: 0, history: [] };
      npcA.relationships.push(relAToB);
    }
    if (!relBToA) {
      relBToA = { targetId: npcA.id, type: 'acquaintance', affinity: 0, history: [] };
      npcB.relationships.push(relBToA);
    }
    
    // 互动效果
    const affinityDelta = intensity * (Math.random() * 0.2 + 0.05); // +0.05~0.25
    relAToB.affinity = Math.max(-1, Math.min(1, relAToB.affinity + affinityDelta));
    relBToA.affinity = Math.max(-1, Math.min(1, relBToA.affinity + affinityDelta * 0.8));
    
    // 多次正面互动 → 升级关系类型
    if (relAToB.affinity > 0.6 && relAToB.type === 'acquaintance') {
      relAToB.type = 'friend';
      relBToA.type = 'friend';
    }
    
    // 记录互动历史
    const record = { time: Date.now(), event: eventType };
    relAToB.history.push(record);
    relBToA.history.push(record);
    
    // 只保留最近 20 条
    if (relAToB.history.length > 20) relAToB.history.shift();
    if (relBToA.history.length > 20) relBToA.history.shift();
    
    return { aToB: relAToB.affinity, bToA: relBToA.affinity };
  }
}

// =========================================================================
// 三、演化引擎（P4）
// =========================================================================

/**
 * 赛季更替时自动处理 NPC 去留/变异/新生
 */
class EvolutionEngine {
  constructor(wuxingEngine) {
    this.wuxing = wuxingEngine;
    this.seasonCount = 1;
    this.evolutionLog = [];
  }

  /**
   * 执行赛季演化
   * @param {Array<NPCSoul>} allNPCs 当前所有 NPC
   * @param {Function} createNPC 工厂函数
   * @returns 演化结果
   */
  executeSeasonalEvolution(allNPCs, createNPC) {
    const result = {
      season: this.seasonCount,
      timestamp: Date.now(),
      departed: [],
      mutated: [],
      newborn: [],
      totals: { before: allNPCs.length },
    };

    const ctx = null; // 未来从五行引擎获取上下文
    const retentionRate = 0.85; // 基础留存率 85%
    
    // 1. 决定去留
    const survivors = [];
    for (const npc of allNPCs) {
      const survive = Math.random() < retentionRate;
      if (survive) {
        survivors.push(npc);
      } else {
        result.departed.push({
          id: npc.id,
          name: npc.name,
          role: npc.socialRole,
          reason: this._departureReason(npc),
        });
      }
    }

    // 2. 变异（存活 NPC 的微调）
    for (const npc of survivors) {
      if (Math.random() < 0.15) { // 15% 概率变异
        const mutation = this._mutate(npc);
        result.mutated.push({
          id: npc.id,
          name: npc.name,
          mutation,
        });
      }
    }

    // 3. 记忆衰减
    for (const npc of survivors) {
      MemoryDecay.prune(npc);
      RelationshipEvolution.decayAll(npc);
    }

    // 4. 新生（补充离去 NPC）
    const needNew = result.departed.length;
    for (let i = 0; i < needNew; i++) {
      const grid = ['第一格·广场', '第二格·生活街', '第三格·边缘'][Math.floor(Math.random() * 3)];
      const npc = createNPC({ grid, gender: 'random', existingNpcs: survivors });
      result.newborn.push({
        id: npc.id,
        name: npc.name,
        role: npc.socialRole,
        grid: npc.spatial.homeGrid,
      });
      survivors.push(npc);
    }

    result.totals.after = survivors.length;
    result.totals.retentionRate = (result.totals.before - result.departed.length) / result.totals.before * 100;

    this.seasonCount++;
    this.evolutionLog.push(result);
    return { result, survivors };
  }

  /** 为离去的 NPC 生成一句诗意的告别原因 */
  _departureReason(npc) {
    const reasons = [
      '搬去了另一个街区。新地方有更好的阳光。',
      '年纪大了，不再适合这条街的节奏。',
      '找到了新的方向。告别是安静的。',
      '离开了。没有说什么，也不需要说什么。',
      '跟着孩子去了别的城市。偶尔还会提起这条街。',
      '关掉了经营多年的店。最后一天，一个人坐了很久。',
    ];
    return reasons[Math.floor(Math.random() * reasons.length)];
  }

  /** NPC 变异 */
  _mutate(npc) {
    const p = npc.personality;
    const mutations = [];
    
    // 性格微调（±0.05）
    const dims = ['openness', 'conscientiousness', 'extraversion', 'agreeableness', 'neuroticism'];
    const dim = dims[Math.floor(Math.random() * dims.length)];
    const delta = (Math.random() - 0.5) * 0.1;
    p[dim] = Math.max(0.05, Math.min(0.95, p[dim] + delta));
    mutations.push(`${dim}: ${delta > 0 ? '+' : ''}${delta.toFixed(2)}`);

    // 年龄增长
    npc.age++;
    mutations.push(`年龄: ${npc.age - 1} → ${npc.age}`);

    // 10% 概率获得新口头禅
    if (Math.random() < 0.1 && npc.speech) {
      const newPhrases = ['人总会变的', '这一季不太一样', '以前不这么想'];
      npc.speech.catchphrase = newPhrases[Math.floor(Math.random() * newPhrases.length)];
      mutations.push(`口头禅: → "${npc.speech.catchphrase}"`);
    }

    npc.generation++;
    return mutations.join(', ');
  }
}

// =========================================================================
// 四、质量护栏 + 风格校验（P5）
// =========================================================================

/**
 * 质量护栏：确保演化不崩塌如是的世界观
 */
class QualityGuard {
  constructor() {
    this.alerts = [];
    this.auditLog = [];
  }

  /**
   * 在 NPC 被写入世界前，运行风格校验
   */
  audit(npc) {
    const issues = [];
    
    // 1. 口头禅不能太空
    if (!npc.speech || !npc.speech.catchphrase || npc.speech.catchphrase.length < 2) {
      issues.push({ severity: 'warn', detail: '口头禅为空或过短' });
    }
    
    // 2. 性格不能全是极端值
    const p = npc.personality;
    const extremeCount = [p.openness, p.conscientiousness, p.extraversion, p.agreeableness, p.neuroticism]
      .filter(v => v < 0.1 || v > 0.9).length;
    if (extremeCount >= 3) {
      issues.push({ severity: 'error', detail: `性格过度极端 (${extremeCount}/5 个维度在边界)` });
    }
    
    // 3. 年龄合理性
    if (npc.age < 18 || npc.age > 90) {
      issues.push({ severity: 'error', detail: `年龄异常: ${npc.age}` });
    }
    
    // 4. 镜像标签覆盖推崇品质
    const mirrorTags = npc._mirrorTags || [];
    if (mirrorTags.length < 2) {
      issues.push({ severity: 'warn', detail: '镜像标签不足 2 个' });
    }
    
    const record = {
      npcId: npc.id,
      npcName: npc.name,
      timestamp: Date.now(),
      issues,
      passed: issues.filter(i => i.severity === 'error').length === 0,
    };
    this.auditLog.push(record);
    
    if (issues.length > 0) {
      this.alerts.push(record);
    }
    
    return record;
  }

  /**
   * 运行全局健康检查
   */
  healthCheck(allNPCs) {
    const report = {
      total: allNPCs.length,
      gridDistribution: {},
      avgAge: 0,
      avgPersonality: { o: 0, c: 0, e: 0, a: 0, n: 0 },
      occupationDiversity: {},
      warnings: [],
    };

    for (const npc of allNPCs) {
      // 格位分布
      const grid = npc.spatial.homeGrid;
      report.gridDistribution[grid] = (report.gridDistribution[grid] || 0) + 1;
      
      // 年龄
      report.avgAge += npc.age;
      
      // 性格
      report.avgPersonality.o += npc.personality.openness;
      report.avgPersonality.c += npc.personality.conscientiousness;
      report.avgPersonality.e += npc.personality.extraversion;
      report.avgPersonality.a += npc.personality.agreeableness;
      report.avgPersonality.n += npc.personality.neuroticism;
      
      // 职业多样性
      report.occupationDiversity[npc.occupation] = (report.occupationDiversity[npc.occupation] || 0) + 1;
    }

    const n = allNPCs.length || 1;
    report.avgAge /= n;
    for (const key of ['o', 'c', 'e', 'a', 'n']) {
      report.avgPersonality[key] /= n;
    }
    report.avgPersonality = {
      openness: report.avgPersonality.o,
      conscientiousness: report.avgPersonality.c,
      extraversion: report.avgPersonality.e,
      agreeableness: report.avgPersonality.a,
      neuroticism: report.avgPersonality.n,
    };

    // 警告检查
    if (n < 10) report.warnings.push('NPC 总数过少 (< 10)');
    for (const [grid, count] of Object.entries(report.gridDistribution)) {
      if (count < 2) report.warnings.push(`${grid} NPC 过少 (${count})`);
    }
    const maxOcc = Math.max(...Object.values(report.occupationDiversity));
    const totalOcc = Object.values(report.occupationDiversity).length;
    if (maxOcc / n > 0.3) report.warnings.push(`职业集中度过高 (最多${maxOcc}/${n})`);
    if (totalOcc < 5) report.warnings.push(`职业多样性不足 (${totalOcc} 种)`);

    return report;
  }

  /**
   * 生成赛季总结报告
   */
  seasonReport(allNPCs, evolutionResult, wuxingSummary) {
    const health = this.healthCheck(allNPCs);
    
    const report = [
      '═══════════════════════════════════════',
      `  赛季 #${evolutionResult.season} 总结报告`,
      '═══════════════════════════════════════',
      '',
      `【人口】`,
      `  赛季前: ${evolutionResult.totals.before} 人`,
      `  赛季后: ${evolutionResult.totals.after} 人`,
      `  留存率: ${evolutionResult.totals.retentionRate.toFixed(1)}%`,
      `  离去: ${evolutionResult.departed.length} 人 (${evolutionResult.departed.map(d => d.name).join('、') || '无'})`,
      `  新生: ${evolutionResult.newborn.length} 人 (${evolutionResult.newborn.map(d => d.name).join('、') || '无'})`,
      `  变异: ${evolutionResult.mutated.length} 人`,
      '',
      `【NPC 健康】`,
      `  平均年龄: ${health.avgAge.toFixed(1)} 岁`,
      `  性格均值: O${health.avgPersonality.openness.toFixed(2)} C${health.avgPersonality.conscientiousness.toFixed(2)} E${health.avgPersonality.extraversion.toFixed(2)} A${health.avgPersonality.agreeableness.toFixed(2)} N${health.avgPersonality.neuroticism.toFixed(2)}`,
      `  职业种类: ${Object.keys(health.occupationDiversity).length} 种`,
    ];
    
    if (health.warnings.length > 0) {
      report.push('', '【⚠️ 警告】');
      health.warnings.forEach(w => report.push(`  - ${w}`));
    }
    
    if (wuxingSummary) {
      report.push('', '【五行状态】');
      report.push(wuxingSummary);
    }
    
    report.push('', '═══════════════════════════════════════');
    
    return report.join('\n');
  }
}

// =========================================================================
// 五、导出
// =========================================================================

module.exports = {
  MemoryDecay,
  RelationshipEvolution,
  EvolutionEngine,
  QualityGuard,
};
