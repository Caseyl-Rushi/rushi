/**
 * humanity-spectrum.js — 人性光谱系统（女娲 2.0 品质引擎）
 * 
 * 核心理念（Casey 提出）：
 *   "五百罗汉"——如是的 NPC 是人格的镜像。玩家在街上走，
 *   不是因为 NPC 功能强，而是因为某个 NPC 让他看见了自己。
 *   
 *   "人性光谱"——不是回避人性的多样性，但如是有自己推崇的东西：
 *   善意、清醒、坚韧、幽默、沉默的力量、不随意评判他人。
 *   剔除的：恶意、攻击、冷嘲热讽、虚伪、操控。
 *   保留的：困惑、迷茫、疲惫、偶尔的冷漠——这是人性的真实面。
 *
 * 本文件定义三个层次的品质控制：
 *   1. 推崇品质（TRAITS_POSITIVE）    — 生成时加权
 *   2. 中性品质（TRAITS_NEUTRAL）     — 允许但不加权
 *   3. 剔除品质（TRAITS_EXCLUDED）    — 禁止生成
 *
 * 以及"镜像标签"系统——每个 NPC 可以被玩家"认出"的人格印记。
 */

// =========================================================================
// 一、推崇品质（生成时加权，高出现概率）
// =========================================================================

const TRAITS_POSITIVE = {
  
  // —— 善意 ——
  kindness: {
    label: '善意',
    weight: 3,
    description: '对他人有基本的善意，不是表演，是习惯',
    speechHints: ['需要帮忙吗', '拿些包子吃吧', '没事，慢慢来'],
    visibility: 0.7,  // 外在可见度
  },
  
  // —— 清醒 ——
  clarity: {
    label: '清醒',
    weight: 2.5,
    description: '看得清，不盲从。知道自己要什么，不要什么',
    speechHints: ['想那么多干啥', '标签看久了，都忘了心里那把尺子', '宁可直中取，不要曲中求'],
    visibility: 0.6,
  },
  
  // —— 坚韧 ——
  resilience: {
    label: '坚韧',
    weight: 2.5,
    description: '能扛。不是不痛，是痛了还在走',
    speechHints: ['跌倒了爬起来', '车是咱们的腿，得好好养', '生活可不是一帆风顺'],
    visibility: 0.5,
  },
  
  // —— 幽默 ——
  humor: {
    label: '幽默',
    weight: 2,
    description: '能笑。不是嘲笑，是看开了之后的那种笑',
    speechHints: ['这个bug有点意思', '装修装修，装完再修', '呵~'],
    visibility: 0.8,
  },
  
  // —— 沉默的力量 ——
  quietStrength: {
    label: '沉默的力量',
    weight: 2,
    description: '不说话，但站在那里就很重。安静不是空，是满',
    speechHints: ['（不说话——只是转过来看你一眼）', '（低头继续干活）'],
    visibility: 0.3,  // 内在品质，不易察觉
  },
  
  // —— 不评判 ——
  nonjudgmental: {
    label: '不评判',
    weight: 2,
    description: '不急于给人贴标签。看见，但不评价',
    speechHints: ['每个人都有自己的路', '你说的，我想想', '不一定——你再想想'],
    visibility: 0.5,
  },

  // —— 好奇 ——
  curiosity: {
    label: '好奇',
    weight: 1.5,
    description: '对世界保持问号。老了但没老成',
    speechHints: ['这玩意儿怎么弄的', '这些东西可都是好东西啊', '最近有什么新鲜事'],
    visibility: 0.7,
  },

  // —— 知足 ——
  contentment: {
    label: '知足',
    weight: 1.5,
    description: '够了就好。不是躺平，是心里有数',
    speechHints: ['我很知足', '吃饱就好', '过得去'],
    visibility: 0.6,
  },
};

// =========================================================================
// 二、中性品质（允许，不加权。人性的真实面）
// =========================================================================

const TRAITS_NEUTRAL = {
  
  confusion: {
    label: '困惑',
    description: '有想不明白的事。眼神里带着问号',
    speechHints: ['这个……你试试……', '我也不知道该怎么办', '有时候，我也不知道自己在干什么'],
  },

  weariness: {
    label: '疲惫',
    description: '累了。不是懒，是真的累了',
    speechHints: ['我还得睡一会儿', '又加班', '什么时候是个头呢'],
  },

  loneliness: {
    label: '孤独',
    description: '身边有人，心里没人',
    speechHints: ['找个人说话太难了', '找能听懂你说话的，难上加难', '一个人也行'],
  },

  worry: {
    label: '担忧',
    description: '为明天发愁。不是悲观，是认真',
    speechHints: ['现在的孩子吃不到好东西了', '雨越来越少了', '这条路不知道能走多久'],
  },

  stubbornness: {
    label: '固执',
    description: '认死理。不是坏，是不转弯',
    speechHints: ['我用了几十年了，没坏过', '别的我不管，这个不能改', '我就是这么过来的'],
  },

  nostalgia: {
    label: '念旧',
    description: '回头看。不是不想往前走，是后面的东西太沉',
    speechHints: ['以前在厂里的时候……', '那些年啊', '现在的东西，不经用'],
  },

  occasionalColdness: {
    label: '偶尔的冷漠',
    description: '今天不想说话。不是讨厌你，是今天就想一个人',
    speechHints: ['今天没空聊天', '（头也不抬）', '嗯'],
  },

  selfDoubt: {
    label: '自我怀疑',
    description: '怀疑自己。不是软弱，是对自己诚实',
    speechHints: ['我这样做，对吗', '有时候觉得，自己什么都不会', '我真的适合干这个吗'],
  },
};

// =========================================================================
// 三、剔除品质（禁止生成，违反如是的容器性）
// =========================================================================

const TRAITS_EXCLUDED = [
  {
    label: '恶意',
    description: '主动伤害他人。不是善恶有报的概念——是如是根本不装这类灵魂',
    why: '恶意的存在会破坏容器的安全性。其他容器（社会、法律）处理恶意——如是只处理"愿意变好的人"。',
  },
  {
    label: '攻击性',
    description: '用言语或行为主动挑衅、贬低、伤害他人',
    why: '警觉可以、边界感可以。主动攻击不行。',
  },
  {
    label: '冷嘲热讽',
    description: '以贬低他人为乐。阴阳怪气',
    why: '幽默可以——"装修装修，装完再修"是幽默。嘲笑不可以。',
  },
  {
    label: '虚伪',
    description: '表里不一，假装善意以获取利益',
    why: 'NPC 的善意必须是真实的。玩家可以在现实生活中遇到够多的虚伪了。',
  },
  {
    label: '操控',
    description: '用情感或信息操控他人',
    why: '如是是一个可以放下警觉的地方。操控破坏这个前提。',
  },
];

// =========================================================================
// 四、五百罗汉 · 镜像标签系统
// =========================================================================

/**
 * 每个 NPC 被赋予 2-4 个"镜像标签"
 * 这些标签决定玩家能不能"认出"这个 NPC
 * 
 * 标签分为三类：
 *   - 状态标签：描述 NPC 的当前人生状态（对应中性品质）
 *   - 底色标签：描述 NPC 的核心品质（对应推崇品质）
 *   - 切面标签：NPC 的性格棱角（对应性格维度）
 */
const MIRROR_TAGS = {
  
  // === 状态标签（人生阶段/处境） ===
  state: [
    { tag: '开始新的', desc: '人生刚翻了一页', weight: 2 },
    { tag: '在路上', desc: '还没到，但也不急着到', weight: 3 },
    { tag: '扛着', desc: '身上有东西，但没放下', weight: 2 },
    { tag: '放下了', desc: '以前很重要的东西，现在不重要了', weight: 2 },
    { tag: '在找', desc: '不知道自己想找什么，但还在找', weight: 3 },
    { tag: '等着', desc: '等一个人，等一件事，等天亮', weight: 2 },
    { tag: '刚醒', desc: '之前昏昏沉沉的，现在醒了', weight: 1 },
    { tag: '角落里的', desc: '不在聚光灯下，在自己的一角', weight: 3 },
    { tag: '燃烧着的', desc: '心里有团火，还没烧完', weight: 2 },
    { tag: '冷却中的', desc: '火快灭了，但余温还在', weight: 1 },
    { tag: '一个人的', desc: '自己走。不是孤独，是自己选的', weight: 2 },
    { tag: '抱着东西的', desc: '心里揣着什么东西，不让人看', weight: 2 },
  ],

  // === 底色标签（核心品质） ===
  essence: [
    { tag: '可靠的', desc: '他说的话能信', weight: 3 },
    { tag: '温暖的', desc: '靠近就会觉得暖和', weight: 3 },
    { tag: '有趣的', desc: '和他说话不无聊', weight: 2 },
    { tag: '安静的', desc: '不说话也自在', weight: 3 },
    { tag: '坚韧的', desc: '摔倒了会爬起来', weight: 2 },
    { tag: '清醒的', desc: '知道自己在干什么', weight: 2 },
    { tag: '温柔的', desc: '不是软，是懂得照顾', weight: 3 },
    { tag: '天真的', desc: '老了还是孩子气', weight: 1 },
    { tag: '豁达的', desc: '看得开', weight: 2 },
    { tag: '沉默的', desc: '不说话但有分量', weight: 2 },
  ],

  // === 切面标签（性格棱角，可能是"缺点"但真实） ===
  facet: [
    { tag: '太认真的', desc: '什么事都当真', weight: 2 },
    { tag: '心软的', desc: '容易被人打动', weight: 3 },
    { tag: '倔强的', desc: '认准了就不转弯', weight: 2 },
    { tag: '话少的', desc: '能用一个字不用两个字', weight: 3 },
    { tag: '多愁善感的', desc: '看个夕阳都会站好久', weight: 2 },
    { tag: '一根筋的', desc: '脑子里只有一根线', weight: 2 },
    { tag: '慢热的', desc: '开始冷，热了就不冷', weight: 3 },
    { tag: '爱操心的', desc: '别人的事比自己还上心', weight: 2 },
    { tag: '爱发呆的', desc: '常常不知道在想什么', weight: 2 },
    { tag: '怕麻烦的', desc: '能简单绝不复杂', weight: 2 },
  ],
};

// =========================================================================
// 五、标签-性格兼容规则
// =========================================================================

/**
 * 每个标签在不同性格维度上的兼容性约束
 * 
 * 格式：{ dim: { min, max, strict } }
 *   strict=true  → 硬性不允许，过滤时直接排除
 *   strict=false → 软约束，加权倾向但不排除
 */
const TAG_COMPATIBILITY = {
  // === 底色标签 ===
  '温暖的':   { agreeableness: { min: 0.45, strict: true } },
  '温柔的':   { agreeableness: { min: 0.45, strict: false } },
  '可靠的':   { conscientiousness: { min: 0.5, strict: true }, agreeableness: { min: 0.3, strict: false } },
  '有趣的':   { openness: { min: 0.4, strict: false }, extraversion: { min: 0.3, strict: false } },
  '安静的':   { extraversion: { max: 0.55, strict: true } },
  '坚韧的':   { neuroticism: { max: 0.7, strict: false } },
  '清醒的':   { openness: { min: 0.25, strict: false } },
  '沉默的':   { extraversion: { max: 0.45, strict: true } },
  '豁达的':   { neuroticism: { max: 0.6, strict: false }, openness: { min: 0.35, strict: false } },
  '天真的':   { openness: { min: 0.4, strict: false }, conscientiousness: { max: 0.7, strict: false } },

  // === 切面标签 ===
  '话少的':   { extraversion: { max: 0.45, strict: true } },
  '慢热的':   { extraversion: { max: 0.65, strict: false } },
  '怕麻烦的': { conscientiousness: { max: 0.7, strict: false } },
  '心软的':   { agreeableness: { min: 0.4, strict: false } },
  '多愁善感的': { neuroticism: { min: 0.4, strict: false } },
  '爱操心的': { neuroticism: { min: 0.45, strict: true } },
  '一根筋的': { openness: { max: 0.6, strict: false } },
  '爱发呆的': { conscientiousness: { max: 0.7, strict: false }, openness: { min: 0.3, strict: false } },
  '倔强的':   { agreeableness: { max: 0.65, strict: false } },
  '太认真的': { neuroticism: { min: 0.3, strict: false }, conscientiousness: { min: 0.35, strict: false } },
};

/**
 * 检查一个标签是否与给定的性格参数兼容
 * @returns {{ compatible: boolean, reason: string }}
 */
function isTagCompatible(tagName, personality) {
  const rules = TAG_COMPATIBILITY[tagName];
  if (!rules) return { compatible: true, reason: '无约束规则' };

  const dimMap = { openness: 'o', conscientiousness: 'c', extraversion: 'e', agreeableness: 'a', neuroticism: 'n' };

  for (const [dim, rule] of Object.entries(rules)) {
    const value = personality[dimMap[dim]];
    if (value === undefined) continue;

    if (rule.min !== undefined && value < rule.min) {
      return {
        compatible: !rule.strict,
        reason: `"${tagName}"要求${dim}≥${rule.min}，实际${value.toFixed(2)}`,
      };
    }
    if (rule.max !== undefined && value > rule.max) {
      return {
        compatible: !rule.strict,
        reason: `"${tagName}"要求${dim}≤${rule.max}，实际${value.toFixed(2)}`,
      };
    }
  }

  return { compatible: true, reason: '' };
}

// =========================================================================
// 六、镜像标签分配算法（重构版）
// =========================================================================

/**
 * 根据性格参数对标签池进行加权筛选
 * 
 * @param {Personality} personality
 * @param {Array} pool 标签池
 * @returns {Object} 被选中的标签
 */
function weightedPickWithPersonality(personality, pool) {
  const p = personality;
  
  // 计算每个标签的适配权重
  const scored = pool.map(item => {
    let score = item.weight || 2;

    // 性格驱动的加权调整
    switch (item.tag) {
      // === 底色标签权重调整 ===
      case '温暖的':   score += p.agreeableness * 3; break;
      case '温柔的':   score += p.agreeableness * 2.5; break;
      case '可靠的':   score += p.conscientiousness * 2 + p.agreeableness * 1.5; break;
      case '有趣的':   score += p.openness * 2 + p.extraversion * 1.5; break;
      case '安静的':   score += (1 - p.extraversion) * 3; break;
      case '坚韧的':   score += p.conscientiousness * 1.5 + (1 - p.neuroticism) * 1.5; break;
      case '清醒的':   score += p.openness * 2 + (1 - p.agreeableness) * 1; break;
      case '沉默的':   score += (1 - p.extraversion) * 3.5; break;
      case '豁达的':   score += (1 - p.neuroticism) * 2.5 + p.openness * 1.5; break;
      case '天真的':   score += p.openness * 2.5 + (1 - p.conscientiousness) * 1.5; break;

      // === 切面标签权重调整 ===
      case '话少的':     score += (1 - p.extraversion) * 3; break;
      case '慢热的':     score += (1 - p.extraversion) * 2; break;
      case '怕麻烦的':   score += (1 - p.conscientiousness) * 2; break;
      case '心软的':     score += p.agreeableness * 3; break;
      case '多愁善感的': score += p.neuroticism * 3; break;
      case '爱操心的':   score += p.neuroticism * 2.5; break;
      case '一根筋的':   score += (1 - p.openness) * 2; break;
      case '爱发呆的':   score += (1 - p.conscientiousness) * 1.5 + p.openness * 1; break;
      case '倔强的':     score += (1 - p.agreeableness) * 2; break;
      case '太认真的':   score += p.conscientiousness * 2 + p.neuroticism * 1; break;
      
      // === 状态标签权重调整 ===
      case '开始新的':    score += p.openness * 2; break;
      case '燃烧着的':    score += p.extraversion * 2 + (1 - p.neuroticism) * 1; break;
      case '冷却中的':    score += p.neuroticism * 1; break;
      case '一个人的':    score += (1 - p.extraversion) * 2; break;
      case '角落里的':    score += (1 - p.extraversion) * 2; break;
      case '抱着东西的':  score += p.neuroticism * 1.5; break;
      case '放下了':      score += (1 - p.neuroticism) * 2; break;
    }

    return { item, score: Math.max(1, score) };
  });

  // 按加权分数随机抽取
  const totalScore = scored.reduce((s, x) => s + x.score, 0);
  let r = Math.random() * totalScore;
  for (const { item, score } of scored) {
    r -= score;
    if (r <= 0) return item;
  }
  return scored[scored.length - 1].item;
}

/**
 * 过滤标签：移除不兼容的标签，从池中重新选取兼容的
 * 
 * @param {Array} assignedTags 已分配的标签列表
 * @param {Personality} personality
 * @param {Array} pool 用于替换的标签池
 * @param {string} category 标签类别
 * @returns {Array} 过滤后的标签列表
 */
function filterAndRefill(assignedTags, personality, pool, category) {
  const result = [];
  const usedTags = new Set();

  for (const tag of assignedTags) {
    if (tag.category !== category) {
      result.push(tag);
      usedTags.add(tag.tag);
      continue;
    }

    const { compatible } = isTagCompatible(tag.tag, personality);
    if (compatible) {
      result.push(tag);
      usedTags.add(tag.tag);
    } else {
      // 标签不兼容 → 从剩余池中重新加权选取，最多尝试 5 次确保兼容
      let replacement = null;
      let attempts = 0;
      let remaining = pool.filter(t => !usedTags.has(t.tag));
      
      while (attempts < 5 && remaining.length > 0) {
        const candidate = weightedPickWithPersonality(personality, remaining);
        const check = isTagCompatible(candidate.tag, personality);
        if (check.compatible) {
          replacement = candidate;
          break;
        }
        // 不兼容，从剩余池移除继续尝试
        remaining = remaining.filter(t => t.tag !== candidate.tag);
        attempts++;
      }

      if (replacement) {
        result.push({ category, tag: replacement.tag, desc: replacement.desc });
        usedTags.add(replacement.tag);
      } else {
        // 实在找不到兼容的替换，保留原标签
        result.push(tag);
      }
    }
  }

  return result;
}

/**
 * 根据 NPC 的性格参数和身份，分配 2-4 个镜像标签（重构版）
 * 
 * 流程：
 *   1. 加权抽取三组标签（状态/底色/切面）
 *   2. 硬过滤不兼容的标签
 *   3. 从不兼容标签的剩余池中重新加权选取替换
 * 
 * @param {Personality} personality 大五人格
 * @param {Object} occupationTemplate 职业模板
 * @returns {Array<{category, tag, desc}>}
 */
function assignMirrorTags(personality, occupationTemplate) {
  const p = personality;
  let tags = [];

  // 1. 状态标签（1个）—— 加权抽取
  const statePool = [...MIRROR_TAGS.state];
  const stateTag = weightedPickWithPersonality(p, statePool);
  if (stateTag) tags.push({ category: 'state', tag: stateTag.tag, desc: stateTag.desc });

  // 2. 底色标签（1-2个）—— 加权抽取 + 去重
  const essencePool = [...MIRROR_TAGS.essence];
  const usedEssenceTags = new Set();
  
  const essence1 = weightedPickWithPersonality(p, essencePool);
  tags.push({ category: 'essence', tag: essence1.tag, desc: essence1.desc });
  usedEssenceTags.add(essence1.tag);

  // 50% 概率给第二底色标签
  if (Math.random() < 0.5) {
    const remaining = essencePool.filter(t => !usedEssenceTags.has(t.tag));
    if (remaining.length > 0) {
      const essence2 = weightedPickWithPersonality(p, remaining);
      tags.push({ category: 'essence', tag: essence2.tag, desc: essence2.desc });
    }
  }

  // 3. 切面标签（1个）—— 加权抽取
  const facetPool = [...MIRROR_TAGS.facet];
  const facetTag = weightedPickWithPersonality(p, facetPool);
  tags.push({ category: 'facet', tag: facetTag.tag, desc: facetTag.desc });

  // === 过滤阶段：硬性不兼容的标签 → 重新选取 ===
  tags = filterAndRefill(tags, p, essencePool, 'essence');
  tags = filterAndRefill(tags, p, facetPool, 'facet');

  return tags;
}

// =========================================================================
// 六、口头禅品质校验
// =========================================================================

/**
 * 校验一句口头禅是否通过了人性光谱检查
 * 返回 { pass: boolean, reason: string }
 */
const EXCLUDED_PATTERNS = [
  /活该/,
  /去死/,
  /[咒骂脏]/,
  /傻/,
  /蠢/,
  /废物/,
  /恶心/,
  /看不起/,
  /你配吗/,
  /滚蛋/,
  /活腻/,
  /要你管/,
];

function validateCatchphrase(text) {
  for (const pattern of EXCLUDED_PATTERNS) {
    if (pattern.test(text)) {
      return { pass: false, reason: `口头禅包含剔除内容: "${text}"` };
    }
  }
  return { pass: true };
}

// =========================================================================
// 七、性格合理性校验
// =========================================================================

/**
 * 检查性格参数是否在合理范围
 * 避免极端值（如 0.00 或 1.00）带来的 NPC 失真
 * 
 * @param {Personality} p
 * @returns {{ pass: boolean, warnings: string[] }}
 */
function validatePersonality(p) {
  const warnings = [];
  const MIN = 0.05;
  const MAX = 0.95;

  if (p.openness < MIN) warnings.push(`开放性过低 (${p.openness.toFixed(2)})，建议 clamp 到 ${MIN}`);
  if (p.conscientiousness < MIN) warnings.push(`尽责性过低 (${p.conscientiousness.toFixed(2)})，建议 clamp 到 ${MIN}`);
  if (p.extraversion < MIN) warnings.push(`外向性过低 (${p.extraversion.toFixed(2)})，建议 clamp 到 ${MIN}`);
  if (p.agreeableness < MIN) warnings.push(`宜人性过低 (${p.agreeableness.toFixed(2)})，建议 clamp 到 ${MIN}`);
  if (p.neuroticism < MIN) warnings.push(`神经质过低 (${p.neuroticism.toFixed(2)})，建议 clamp 到 ${MIN}`);
  
  if (p.openness > MAX) warnings.push(`开放性过高 (${p.openness.toFixed(2)})`);
  if (p.conscientiousness > MAX) warnings.push(`尽责性过高 (${p.conscientiousness.toFixed(2)})`);
  if (p.extraversion > MAX) warnings.push(`外向性过高 (${p.extraversion.toFixed(2)})`);
  if (p.agreeableness > MAX) warnings.push(`宜人性过高 (${p.agreeableness.toFixed(2)})`);
  if (p.neuroticism > MAX) warnings.push(`神经质过高 (${p.neuroticism.toFixed(2)})`);

  return {
    pass: warnings.length === 0,
    warnings,
  };
}

/**
 * 将性格参数钳制到合理范围 [0.05, 0.95]
 */
function clampPersonality(personality) {
  const clamp = (v) => Math.max(0.05, Math.min(0.95, v));
  personality.openness = clamp(personality.openness);
  personality.conscientiousness = clamp(personality.conscientiousness);
  personality.extraversion = clamp(personality.extraversion);
  personality.agreeableness = clamp(personality.agreeableness);
  personality.neuroticism = clamp(personality.neuroticism);
}

// =========================================================================
// 八、导出
// =========================================================================

module.exports = {
  TRAITS_POSITIVE,
  TRAITS_NEUTRAL,
  TRAITS_EXCLUDED,
  MIRROR_TAGS,
  TAG_COMPATIBILITY,
  assignMirrorTags,
  isTagCompatible,
  filterAndRefill,
  validateCatchphrase,
  validatePersonality,
  clampPersonality,
  EXCLUDED_PATTERNS,
};
