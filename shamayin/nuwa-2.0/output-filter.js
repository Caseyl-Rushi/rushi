/**
 * output-filter.js — NPC 输出后质量过滤器 + 拒绝重做循环
 * 
 * 在 NPC 完整生成后，运行一系列整体质量检查：
 *   1. 标签冗余检测（多个标签表达同一含义）
 *   2. 标签-品质覆盖率（推崇品质是否被镜像标签覆盖）
 *   3. 口头禅-性格一致性（OOC 检测）
 *   4. 职业去重（同批次中同一职业是否过度集中）
 *
 * 未通过 → 打回工厂重新生成（最多尝试 N 次）
 * 全部通过 → 放行
 */

const {
  TRAITS_POSITIVE,
  TRAITS_NEUTRAL,
  TRAITS_EXCLUDED,
} = require('./humanity-spectrum.js');

// =========================================================================
// 一、标签冗余检测
// =========================================================================

/**
 * 标签冗余组：语义上高度重叠的标签对
 * 如果同时出现，视为冗余——NPC 被过度描述同一个特质
 */
const REDUNDANT_TAG_PAIRS = [
  ['安静的', '沉默的'],
  ['温暖的', '温柔的'],
  ['话少的', '沉默的'],
  ['慢热的', '话少的'],
  ['爱操心的', '多愁善感的'],
  ['一根筋的', '倔强的'],
  ['怕麻烦的', '爱发呆的'],
];

/**
 * 检查标签列表是否有冗余
 * @returns {{ pass: boolean, duplicates: string[] }}
 */
function checkTagRedundancy(mirrorTags) {
  const tagNames = mirrorTags.map(t => t.tag);
  const duplicates = [];

  for (const [a, b] of REDUNDANT_TAG_PAIRS) {
    if (tagNames.includes(a) && tagNames.includes(b)) {
      duplicates.push(`"${a}" + "${b}" 语义重叠`);
    }
  }

  return {
    pass: duplicates.length === 0,
    duplicates,
  };
}

// =========================================================================
// 二、标签-品质覆盖率
// =========================================================================

/**
 * 推崇品质关键词 → 镜像标签名 的映射
 * 确保 NPC 的镜像标签至少覆盖一部分推崇品质
 */
const POSITIVE_TRAIT_TAG_MAP = {
  kindness: ['温暖的', '温柔的', '可靠的'],
  clarity: ['清醒的'],
  resilience: ['坚韧的', '扛着', '燃烧着的'],
  humor: ['有趣的'],
  quietStrength: ['沉默的', '安静的', '角落里的', '一个人的'],
  nonjudgmental: ['豁达的'],
  curiosity: ['天真的', '在找'],
  contentment: ['放下了', '冷却中的'],
};

/**
 * 检查镜像标签是否至少覆盖 2 个推崇品质
 * @returns {{ pass: boolean, covered: string[], missing: string[] }}
 */
function checkTraitCoverage(mirrorTags) {
  const tagNames = mirrorTags.map(t => t.tag);
  const covered = [];
  const missing = [];

  for (const [traitKey, mappedTags] of Object.entries(POSITIVE_TRAIT_TAG_MAP)) {
    if (mappedTags.some(mt => tagNames.includes(mt))) {
      covered.push(traitKey);
    } else {
      missing.push(traitKey);
    }
  }

  return {
    pass: covered.length >= 2,
    covered,
    missing,
  };
}

// =========================================================================
// 三、口头禅-性格 OOC 检测
// =========================================================================

/**
 * 职业-性格-口头禅的冲突规则
 * 
 * 规则格式：{ occupation, personalityCheck, catchphrasePattern, reason }
 *   personalityCheck: (p) => boolean  返回 true 表示触发 OOC
 *   catchphrasePattern: 正则或字符串匹配
 */
const OOC_RULES = [
  {
    occupation: '医生',
    personalityCheck: (p) => p.neuroticism > 0.7,
    catchphrasePattern: /能跑|能修|坏了/,
    reason: '高神经质医生不太可能用"能修/能跑"这类淡定口头禅',
  },
  {
    occupation: '教练',
    personalityCheck: (p) => p.extraversion < 0.3,
    catchphrasePattern: /加油|冲|你可以/,
    reason: '极度内向的教练不太可能用激励型口头禅',
  },
  {
    occupation: '教师',
    personalityCheck: (p) => p.agreeableness < 0.25,
    catchphrasePattern: /孩子们|耐心|慢慢来/,
    reason: '低宜女性的教师不太可能用温暖型口头禅',
  },
];

/**
 * 检查 NPC 的口头禅是否与性格存在 OOC 冲突
 */
function checkCatchphraseOOC(npc) {
  const p = npc.personality;
  const catchphrase = npc.speech.catchphrase;
  const issues = [];

  for (const rule of OOC_RULES) {
    if (npc.occupation === rule.occupation && rule.personalityCheck(p)) {
      if (rule.catchphrasePattern.test(catchphrase)) {
        issues.push(rule.reason);
      }
    }
  }

  return {
    pass: issues.length === 0,
    issues,
  };
}

// =========================================================================
// 四、职业去重
// =========================================================================

/**
 * 同批次中同一职业的 NPC 不应超过阈值
 * @param {Array} npcBatch 当前批次
 * @param {number} maxSame 同一职业最大允许数量
 */
function checkOccupationDiversity(npcBatch, maxSame = 2) {
  const counts = {};
  npcBatch.forEach(n => {
    counts[n.occupation] = (counts[n.occupation] || 0) + 1;
  });

  const overThreshold = Object.entries(counts)
    .filter(([_, count]) => count > maxSame)
    .map(([occ, count]) => `${occ}(${count}个)`);

  return {
    pass: overThreshold.length === 0,
    overThreshold,
  };
}

// =========================================================================
// 五、整体质量评分
// =========================================================================

/**
 * 计算 NPC 的整体质量评分 [0, 100]
 * 用于多轮重做时选出最佳样本
 */
function scoreNPC(npc) {
  let score = 50; // 基线
  const p = npc.personality;

  // 性格不要太极端的——加分
  const extremes = [p.openness, p.conscientiousness, p.extraversion, p.agreeableness, p.neuroticism]
    .filter(v => v < 0.15 || v > 0.85);
  score -= extremes.length * 5;

  // 有 3+ 标签——加分
  if (npc._mirrorTags && npc._mirrorTags.length >= 4) score += 10;
  else if (npc._mirrorTags && npc._mirrorTags.length >= 3) score += 5;

  // 口头禅有特色（长度 > 5）——加分
  if (npc.speech.catchphrase.length > 5) score += 5;

  // 有关系——加分
  if (npc.relationships.length > 0) score += 5;

  // 标签有覆盖推崇品质——加分
  if (npc._mirrorTags) {
    const tagNames = npc._mirrorTags.map(t => t.tag);
    const coverage = Object.entries(POSITIVE_TRAIT_TAG_MAP)
      .filter(([_, tags]) => tags.some(t => tagNames.includes(t)));
    score += Math.min(coverage.length * 5, 20);
  }

  return Math.max(0, Math.min(100, score));
}

// =========================================================================
// 六、完整过滤管道
// =========================================================================

/**
 * 对一个 NPC 运行所有质量检查
 * @returns {{ pass: boolean, checks: Object, score: number }}
 */
function auditNPC(npc) {
  const checks = {
    redundancy: checkTagRedundancy(npc._mirrorTags || []),
    coverage: checkTraitCoverage(npc._mirrorTags || []),
    ooc: checkCatchphraseOOC(npc),
  };

  const pass = checks.redundancy.pass && checks.coverage.pass && checks.ooc.pass;
  const score = scoreNPC(npc);

  return { pass, checks, score };
}

/**
 * 带重做循环的 NPC 生成
 * 
 * @param {Function} factoryFn 工厂函数（createNPC）
 * @param {Object} factoryOptions 工厂参数
 * @param {number} maxRetries 最大重试次数
 * @returns {{ npc: NPCSoul, score: number, attempt: number }}
 */
function createWithAudit(factoryFn, factoryOptions = {}, maxRetries = 5) {
  let bestNPC = null;
  let bestScore = -1;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const npc = factoryFn(factoryOptions);
    const audit = auditNPC(npc);

    if (audit.score > bestScore) {
      bestScore = audit.score;
      bestNPC = npc;
    }

    if (audit.pass) {
      return { npc, score: audit.score, attempt };
    }
  }

  // 所有尝试都未完全通过，返回得分最高的
  return { npc: bestNPC, score: bestScore, attempt: maxRetries, fallback: true };
}

/**
 * 对一批 NPC 运行职业去重检查
 */
function auditBatch(npcBatch) {
  return {
    occupationDiversity: checkOccupationDiversity(npcBatch),
  };
}

// =========================================================================
// 七、导出
// =========================================================================

module.exports = {
  REDUNDANT_TAG_PAIRS,
  POSITIVE_TRAIT_TAG_MAP,
  OOC_RULES,
  checkTagRedundancy,
  checkTraitCoverage,
  checkCatchphraseOOC,
  checkOccupationDiversity,
  scoreNPC,
  auditNPC,
  createWithAudit,
  auditBatch,
};
