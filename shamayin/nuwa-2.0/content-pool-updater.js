/**
 * content-pool-updater.js — 内容池定期更新系统（月度 + 双接口）
 * 
 * 更新周期：每月一次（30 天）
 * 内容池规模目标：
 *   - 名字池：150 姓 + 500 名（男 250 + 女 250）
 *   - 口头禅池：300 条起
 *   - 镜像标签池：按需追加
 *   - 职业模板池：按需追加
 *
 * 双接口设计：
 *   1. 系统自动更新（system_update）— 月度定时触发，替换低热度内容
 *   2. 管理员手动注入（admin_inject）— 随时，保持热点 / 注入真实世界内容
 */

const fs = require('fs');
const path = require('path');

// =========================================================================
// 一、内容池版本管理
// =========================================================================

class ContentPoolVersion {
  constructor(poolType, version) {
    this.poolType = poolType;
    this.version = version;
    this.updatedAt = Date.now();
    this.updateSource = null;    // 'system' | 'admin'
    this.adminAuthor = null;     // 管理员 ID
    this.changes = [];
  }
}

// =========================================================================
// 二、名字池 — 150 姓 + 500 名（男 250 / 女 250）
// =========================================================================

const POOL_TARGETS = {
  surnames: 150,
  maleNames: 250,
  femaleNames: 250,
  catchphrases: 300,
};

class NamePoolUpdater {
  constructor(surnames, maleNames, femaleNames) {
    this.surnames = [...surnames];
    this.maleNames = [...maleNames];
    this.femaleNames = [...femaleNames];
    this.usageCounts = {};          // { name: count }
    this._adminQueue = { male: [], female: [] }; // 手动注入队列
    this.version = 1;
    this.lastUpdateTime = Date.now();
  }

  /** 记录使用 */
  recordUsage(name) {
    this.usageCounts[name] = (this.usageCounts[name] || 0) + 1;
  }

  /** 获取最低频的 N 个名字 */
  getLeastUsed(pool, n) {
    return [...pool]
      .map(name => ({ name, count: this.usageCounts[name] || 0 }))
      .sort((a, b) => a.count - b.count)
      .slice(0, n)
      .map(x => x.name);
  }

  /** 检查是否达到目标规模 */
  checkTargets() {
    return {
      surnames: { current: this.surnames.length, target: POOL_TARGETS.surnames, ok: this.surnames.length >= POOL_TARGETS.surnames },
      maleNames: { current: this.maleNames.length, target: POOL_TARGETS.maleNames, ok: this.maleNames.length >= POOL_TARGETS.maleNames },
      femaleNames: { current: this.femaleNames.length, target: POOL_TARGETS.femaleNames, ok: this.femaleNames.length >= POOL_TARGETS.femaleNames },
    };
  }

  /**
   * 系统自动更新（月度触发）
   * 替换低频名字，保持池子新鲜
   */
  systemUpdate(newMaleNames = [], newFemaleNames = []) {
    const changes = [];
    const replaceRatio = 0.15; // 月更 15%

    // 男名
    if (newMaleNames.length > 0) {
      const replaceCount = Math.floor(this.maleNames.length * replaceRatio);
      const toReplace = this.getLeastUsed(this.maleNames, Math.min(replaceCount, newMaleNames.length));
      toReplace.forEach((name, i) => {
        const idx = this.maleNames.indexOf(name);
        if (idx >= 0 && i < newMaleNames.length) {
          const old = this.maleNames[idx];
          this.maleNames[idx] = newMaleNames[i];
          changes.push(`男名: ${old} → ${newMaleNames[i]}`);
        }
      });
    }

    // 女名
    if (newFemaleNames.length > 0) {
      const replaceCount = Math.floor(this.femaleNames.length * replaceRatio);
      const toReplace = this.getLeastUsed(this.femaleNames, Math.min(replaceCount, newFemaleNames.length));
      toReplace.forEach((name, i) => {
        const idx = this.femaleNames.indexOf(name);
        if (idx >= 0 && i < newFemaleNames.length) {
          const old = this.femaleNames[idx];
          this.femaleNames[idx] = newFemaleNames[i];
          changes.push(`女名: ${old} → ${newFemaleNames[i]}`);
        }
      });
    }

    this.version++;
    this.lastUpdateTime = Date.now();
    return { source: 'system', version: this.version, changes, poolSizes: this.checkTargets() };
  }

  /**
   * 管理员手动注入
   * 用于热点事件/真实世界人物名注入
   * @param {Array} entries [{ name, gender, reason }]
   */
  adminInject(entries, author = 'admin') {
    const changes = [];
    const MAX_POOL_SIZE = POOL_TARGETS.maleNames + 50; // 允许溢出 10%

    for (const entry of entries) {
      const targetPool = entry.gender === 'male' ? this.maleNames : this.femaleNames;
      const maxTarget = entry.gender === 'male' ? MAX_POOL_SIZE : MAX_POOL_SIZE;

      // 去重
      if (targetPool.includes(entry.name)) {
        // 同名已存在 → 提升使用记录（表示"热点"）
        this.usageCounts[entry.name] = (this.usageCounts[entry.name] || 0) + 100;
        changes.push(`${entry.gender === 'male' ? '男' : '女'}名: "${entry.name}" 已存在 → 热度提升`);
        continue;
      }

      // 满员 → 替换最低频
      if (targetPool.length >= maxTarget) {
        const toReplace = this.getLeastUsed(targetPool, 1)[0];
        const idx = targetPool.indexOf(toReplace);
        if (idx >= 0) {
          targetPool[idx] = entry.name;
          changes.push(`${entry.gender === 'male' ? '男' : '女'}名: ${toReplace} → ${entry.name} (${entry.reason || '手动注入'})`);
        }
      } else {
        targetPool.push(entry.name);
        changes.push(`${entry.gender === 'male' ? '男' : '女'}名: +"${entry.name}" (${entry.reason || '手动注入'})`);
      }
    }

    this.version++;
    return { source: 'admin', author, version: this.version, changes, poolSizes: this.checkTargets() };
  }

  export() {
    return {
      surnames: [...this.surnames],
      maleNames: [...this.maleNames],
      femaleNames: [...this.femaleNames],
      version: this.version,
      usageCounts: { ...this.usageCounts },
      targets: this.checkTargets(),
    };
  }
}

// =========================================================================
// 三、口头禅池 — 目标 300 条 + 双接口
// =========================================================================

class CatchphrasePoolUpdater {
  constructor(templates) {
    this.templates = JSON.parse(JSON.stringify(templates));
    this.usageStats = {};
    this.fatigueMap = {};
    this.version = 1;
    this.lastUpdateTime = Date.now();
  }

  /** 总条数 */
  totalCount() {
    return Object.values(this.templates).reduce((s, arr) => s + arr.length, 0);
  }

  /** 检查是否达到目标 */
  checkTarget() {
    return { current: this.totalCount(), target: POOL_TARGETS.catchphrases, ok: this.totalCount() >= POOL_TARGETS.catchphrases };
  }

  recordUsage(phrase) {
    if (!this.usageStats[phrase]) {
      this.usageStats[phrase] = { used: 0, playersTriggered: 0, positiveReactions: 0 };
    }
    this.usageStats[phrase].used++;
  }

  recordPlayerTrigger(phrase, positiveFeedback = false) {
    if (!this.usageStats[phrase]) {
      this.usageStats[phrase] = { used: 0, playersTriggered: 0, positiveReactions: 0 };
    }
    this.usageStats[phrase].playersTriggered++;
    if (positiveFeedback) this.usageStats[phrase].positiveReactions++;
  }

  /**
   * 系统自动更新（月度触发）
   * 追加新口头禅到各角色池，直到达到 300 条目标
   */
  systemUpdate(newPhrases = {}) {
    const changes = [];

    for (const [role, phrases] of Object.entries(newPhrases)) {
      if (!this.templates[role]) this.templates[role] = [];
      const before = this.templates[role].length;
      phrases.forEach(p => {
        if (!this.templates[role].includes(p)) {
          this.templates[role].push(p);
        }
      });
      if (this.templates[role].length > before) {
        changes.push(`${role}: ${before} → ${this.templates[role].length} 条 (+${this.templates[role].length - before})`);
      }
    }

    // 标记高疲劳口头禅
    const FATIGUE_THRESHOLD = 20;
    for (const [phrase, stats] of Object.entries(this.usageStats)) {
      if (stats.used > FATIGUE_THRESHOLD) {
        const triggerRate = stats.used > 0 ? stats.playersTriggered / stats.used : 0;
        this.fatigueMap[phrase] = triggerRate < 0.3 ? 'high' : 'medium';
      }
    }

    this.version++;
    this.lastUpdateTime = Date.now();
    return { source: 'system', version: this.version, changes, poolSize: this.checkTarget(), fatigueCount: Object.values(this.fatigueMap).filter(v => v === 'high').length };
  }

  /**
   * 管理员手动注入
   * 用于热点事件/真实世界语录注入
   */
  adminInject(injections, author = 'admin') {
    const changes = [];
    // injections: [{ role, phrase, reason }]
    for (const inj of injections) {
      if (!this.templates[inj.role]) this.templates[inj.role] = [];
      if (this.templates[inj.role].includes(inj.phrase)) {
        // 存在 → 提热度
        if (!this.usageStats[inj.phrase]) this.usageStats[inj.phrase] = { used: 0, playersTriggered: 0, positiveReactions: 0 };
        this.usageStats[inj.phrase].used += 50;
        changes.push(`${inj.role}: "${inj.phrase}" 已存在 → 热度提升`);
      } else {
        this.templates[inj.role].push(inj.phrase);
        changes.push(`${inj.role}: +"${inj.phrase}" (${inj.reason || '手动注入'})`);
      }
    }
    this.version++;
    return { source: 'admin', author, version: this.version, changes, poolSize: this.checkTarget() };
  }

  getFreshPhrases(role) {
    const phrases = this.templates[role] || [];
    return phrases.filter(p => this.fatigueMap[p] !== 'high');
  }

  export() {
    return { templates: this.templates, fatigueMap: { ...this.fatigueMap }, version: this.version, poolSize: this.checkTarget() };
  }
}

// =========================================================================
// 四、镜像标签池 — 双接口
// =========================================================================

class MirrorTagUpdater {
  constructor(mirrorTags) {
    this.tags = JSON.parse(JSON.stringify(mirrorTags));
    this.version = 1;
  }

  systemUpdate(category, newTags) {
    const changes = [];
    const existingNames = new Set(this.tags[category].map(t => t.tag));
    newTags.forEach(t => {
      if (!existingNames.has(t.tag)) {
        this.tags[category].push({ ...t, addedInVersion: this.version + 1, source: 'system' });
        changes.push(`${category}: +"${t.tag}"`);
      }
    });
    if (changes.length > 0) this.version++;
    return { source: 'system', changes, version: this.version };
  }

  /** 管理员手动注入标签 */
  adminInject(category, newTags, author = 'admin') {
    const changes = [];
    const existingNames = new Set(this.tags[category].map(t => t.tag));
    newTags.forEach(t => {
      if (!existingNames.has(t.tag)) {
        this.tags[category].push({ ...t, addedInVersion: this.version + 1, source: 'admin', author });
        changes.push(`${category}: +"${t.tag}" (${t.reason || '手动注入'})`);
      }
    });
    if (changes.length > 0) this.version++;
    return { source: 'admin', author, changes, version: this.version };
  }

  export() { return { tags: this.tags, version: this.version }; }
}

// =========================================================================
// 五、职业模板池 — 双接口
// =========================================================================

class OccupationPoolUpdater {
  constructor(templates) {
    this.templates = JSON.parse(JSON.stringify(templates));
    this.version = 1;
  }

  /** 管理员手动新增职业（保持热点） */
  adminInject(newOccupations, author = 'admin') {
    const changes = [];
    const existing = new Set(this.templates.map(t => t.occupation));
    newOccupations.forEach(occ => {
      if (!existing.has(occ.occupation)) {
        this.templates.push({ ...occ, source: 'admin', author });
        changes.push(`+${occ.occupation} (${occ.grid}) 权重${occ.weight}`);
      } else {
        // 存在 → 提权重
        const t = this.templates.find(t => t.occupation === occ.occupation);
        if (t) {
          const oldWeight = t.weight;
          t.weight = Math.min(t.weight + 1, 5);
          changes.push(`${occ.occupation}: 权重 ${oldWeight} → ${t.weight}`);
        }
      }
    });
    if (changes.length > 0) this.version++;
    return { source: 'admin', author, changes, version: this.version };
  }

  export() { return { templates: this.templates, version: this.version }; }
}

// =========================================================================
// 六、统一管理器（月度调度 + 双接口路由）
// =========================================================================

class ContentPoolManager {
  constructor(options = {}) {
    this.nameUpdater = options.nameUpdater || null;
    this.catchphraseUpdater = options.catchphraseUpdater || null;
    this.mirrorTagUpdater = options.mirrorTagUpdater || null;
    this.occupationUpdater = options.occupationUpdater || null;
    this.updateHistory = [];
    this.updateCycle = 'monthly';
    this.updateIntervalMs = 30 * 24 * 60 * 60 * 1000;
    this.lastSystemUpdate = null;
  }

  /** 检查是否到了月度更新时间 */
  isUpdateDue() {
    if (!this.lastSystemUpdate) return true;
    return Date.now() - this.lastSystemUpdate >= this.updateIntervalMs;
  }

  /**
   * 系统月度更新
   */
  systemUpdate(newContent = {}) {
    const report = {
      timestamp: Date.now(),
      type: 'system',
      monthLabel: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`,
      results: {},
    };

    if (this.nameUpdater && newContent.names) {
      report.results.names = this.nameUpdater.systemUpdate(
        newContent.names.male || [],
        newContent.names.female || []
      );
    }
    if (this.catchphraseUpdater && newContent.catchphrases) {
      report.results.catchphrases = this.catchphraseUpdater.systemUpdate(newContent.catchphrases);
    }
    if (this.mirrorTagUpdater && newContent.mirrorTags) {
      report.results.mirrorTags = {};
      for (const [cat, tags] of Object.entries(newContent.mirrorTags)) {
        report.results.mirrorTags[cat] = this.mirrorTagUpdater.systemUpdate(cat, tags);
      }
    }

    this.lastSystemUpdate = Date.now();
    this.updateHistory.push(report);
    return report;
  }

  /**
   * 管理员手动注入
   * @param {Object} injection { names?, catchphrases?, mirrorTags?, occupations?, author }
   */
  adminInject(injection) {
    const author = injection.author || 'admin';
    const report = {
      timestamp: Date.now(),
      type: 'admin',
      author,
      results: {},
    };

    if (this.nameUpdater && injection.names) {
      report.results.names = this.nameUpdater.adminInject(injection.names, author);
    }
    if (this.catchphraseUpdater && injection.catchphrases) {
      report.results.catchphrases = this.catchphraseUpdater.adminInject(injection.catchphrases, author);
    }
    if (this.mirrorTagUpdater && injection.mirrorTags) {
      report.results.mirrorTags = {};
      for (const [cat, tags] of Object.entries(injection.mirrorTags)) {
        report.results.mirrorTags[cat] = this.mirrorTagUpdater.adminInject(cat, tags, author);
      }
    }
    if (this.occupationUpdater && injection.occupations) {
      report.results.occupations = this.occupationUpdater.adminInject(injection.occupations, author);
    }

    this.updateHistory.push(report);
    return report;
  }

  /** 获取所有池子的当前规模 */
  getPoolSizes() {
    const sizes = {};
    if (this.nameUpdater) sizes.names = this.nameUpdater.checkTargets();
    if (this.catchphraseUpdater) sizes.catchphrases = this.catchphraseUpdater.checkTarget();
    if (this.mirrorTagUpdater) {
      sizes.mirrorTags = {};
      for (const [cat, tags] of Object.entries(this.mirrorTagUpdater.tags)) {
        sizes.mirrorTags[cat] = tags.length;
      }
    }
    if (this.occupationUpdater) sizes.occupations = this.occupationUpdater.templates.length;
    return sizes;
  }

  getHistory() { return [...this.updateHistory]; }
}

// =========================================================================
// 七、导出
// =========================================================================

module.exports = {
  POOL_TARGETS,
  ContentPoolVersion,
  NamePoolUpdater,
  CatchphrasePoolUpdater,
  MirrorTagUpdater,
  OccupationPoolUpdater,
  ContentPoolManager,
};
