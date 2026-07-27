/**
 * array-engine.js — 阵元核心引擎
 * 
 * 实现：
 *   1. 一个大网格 + 局部无限细分（嵌套 children）
 *   2. 路径寻址 "12:2/3:5/1:2"
 *   3. 惰性加载（滑到哪、创建到哪）
 *   4. 视口裁剪（只渲染可见阵元）
 *   5. 休眠/唤醒（视野外阵元降低活跃度）
 * 
 * 设计原则：
 *   阵元引擎不画任何东西。只管理数据。
 *   渲染层通过 getVisibleCells(viewport) 查询当前该显示哪些阵元。
 *   女娲/五行等模块通过 getCell(path) 读写阵元内容。
 */

// ═══════════════════════════════════════
// 一、阵元数据结构
// ═══════════════════════════════════════

/**
 * 创建一个阵元
 * 
 * @param {string} path - 路径地址，如 "12:2" 或 "12:2/3:5"
 * @param {object} options - 初始属性
 * @returns {object} 阵元对象
 */
function createArrayElement(path, options = {}) {
  const element = {
    // —— 身份 ——
    path: path,                          // 全局唯一路径 "12:2" 或 "12:2/3:5/1:2"
    depth: (path.match(/\//g) || []).length, // 细分深度: 0=顶层, 1=子格, 2=孙格
    
    // —— 内容 ——
    type: options.type || '空地',        // 空地/建筑/公园/道路/设施/水/木/火/土/金...
    label: options.label || '',          // 人话描述
    
    // —— 嵌套 ——
    parent: options.parent || null,      // 父阵元路径（null = 顶层）
    children: null,                      // 子阵元数组（未细分时 = null, 不占内存）
    childCount: options.childCount || 0,  // 细分粒度: 0=未细分, 4=4×4, 10=10×10
    
    // —— 内容引用 ——
    npc: options.npc || null,            // NPC ID（女娲系统）
    item: options.item || null,          // 物品 ID（阳台）
    wuxing: options.wuxing || null,      // 五行指标（星球）
    
    // —— 状态 ——
    active: false,                       // 是否在活跃状态（视野内 = true）
    awake: false,                        // 是否已唤醒（已分配内存，已加载子内容）
    lastSeen: 0,                         // 最后一次被渲染的时间戳
    updatedAt: Date.now(),               // 最后更新时间
  };
  
  return element;
}

// ═══════════════════════════════════════
// 二、阵元世界（管理器）
// ═══════════════════════════════════════

class ArrayWorld {
  constructor(config = {}) {
    // 顶层网格尺寸
    this.cols = config.cols || 300;
    this.rows = config.rows || 9;
    this.cellSize = config.cellSize || 22; // 基础像素尺寸
    
    // 顶层网格 — 惰性创建
    this._topGrid = new Array(this.cols);
    for (let c = 0; c < this.cols; c++) {
      this._topGrid[c] = new Array(this.rows);
    }
    
    // 已创建的阵元哈希索引（路径 → 阵元）
    // 这是快速查找的核心——不用递归遍历嵌套
    this._index = new Map();
    
    // 区域定义（不同尺度在顶层网格上的位置）
    // 例: { street: { colStart: 0, colEnd: 299, rowStart: 0, rowEnd: 8 } }
    this._regions = {};
    
    // 活跃阵元集合（当前视野内）
    this._activeElements = new Set();
    
    // 统计
    this.stats = {
      created: 0,        // 已创建总数
      active: 0,          // 当前活跃数
      expanded: 0,        // 已展开子格数
      maxDepth: 0,        // 最大嵌套深度
    };
  }
  
  // ── 坐标工具 ──
  
  /** 将 col,row 转成路径字符串 */
  posToPath(col, row) {
    return `${col}:${row}`;
  }
  
  /** 将路径字符串解析为分段 */
  parsePath(path) {
    return path.split('/').map(seg => {
      const [c, r] = seg.split(':').map(Number);
      return { col: c, row: r };
    });
  }
  
  // ── 阵元创建 / 获取 ──
  
  /**
   * 获取一个阵元。如果不存在，惰性创建。
   * 
   * @param {string} path - 阵元路径
   * @returns {object} 阵元
   */
  getElement(path) {
    // 先查哈希索引（O(1)）
    let element = this._index.get(path);
    if (element) return element;
    
    // 不存在 → 惰性创建
    element = this._createElement(path);
    return element;
  }
  
  /** 内部：惰性创建一个阵元 */
  _createElement(path) {
    const segments = this.parsePath(path);
    
    if (segments.length === 1) {
      // 顶层阵元
      const { col, row } = segments[0];
      if (col < 0 || col >= this.cols || row < 0 || row >= this.rows) {
        return null; // 越界
      }
      
      // 检查顶层网格是否已有（可能之前被访问过但未完整初始化）
      const existing = this._topGrid[col][row];
      if (existing) {
        this._index.set(path, existing);
        return existing;
      }
      
      // 创建新的顶层阵元
      const element = createArrayElement(path, {
        type: this._inferType(col, row),
      });
      this._topGrid[col][row] = element;
      this._index.set(path, element);
      this.stats.created++;
      return element;
    } else {
      // 嵌套子格 — 先确保父格存在
      const parentPath = segments.slice(0, -1).map(s => `${s.col}:${s.row}`).join('/');
      let parent = this.getElement(parentPath);
      
      if (!parent) return null;
      
      // 如果父格还没展开子格，先展开
      if (!parent.children) {
        this._expandChildren(parent);
      }
      
      const lastSeg = segments[segments.length - 1];
      // 查找子格
      const child = parent.children.find(c => {
        const cs = this.parsePath(c.path);
        const ls = cs[cs.length - 1];
        return ls.col === lastSeg.col && ls.row === lastSeg.row;
      });
      
      if (child) {
        this._index.set(path, child);
        return child;
      }
      
      // 子格不存在（越界）
      return null;
    }
  }
  
  /**
   * 展开一个阵元的子格
   * 
   * @param {object} parent - 父阵元
   * @param {number} subdivisions - 细分粒度（默认 10×10）
   */
  _expandChildren(parent, subdivisions = 10) {
    if (parent.children) return; // 已展开
    
    const children = [];
    const parentSeg = this.parsePath(parent.path)[this.parsePath(parent.path).length - 1];
    const parentPathPrefix = parent.path;
    
    for (let c = 0; c < subdivisions; c++) {
      for (let r = 0; r < subdivisions; r++) {
        const childPath = `${parentPathPrefix}/${c}:${r}`;
        const child = createArrayElement(childPath, {
          parent: parent.path,
        });
        
        // 子格继承父格的部分属性
        if (parent.npc) child.npc = parent.npc;
        child.type = this._inferChildType(parent, c, r, subdivisions);
        
        children.push(child);
        this._index.set(childPath, child);
        this.stats.created++;
      }
    }
    
    parent.children = children;
    parent.childCount = subdivisions;
    this.stats.expanded++;
    
    if (parent.depth + 1 > this.stats.maxDepth) {
      this.stats.maxDepth = parent.depth + 1;
    }
  }
  
  /** 推断顶层阵元类型（根据位置和区域），后续可接入女娲数据 */
  _inferType(col, row) {
    // 简单规则：中间行 = 道路
    const middleRow = Math.floor(this.rows / 2);
    if (row === middleRow) return '道路';
    return '空地';
  }
  
  /** 推断子格类型（根据父格类型和子位置） */
  _inferChildType(parent, subCol, subRow, subdivisions) {
    if (parent.type === '建筑') {
      // 建筑内部：边缘=墙, 中间=房间
      if (subCol === 0 || subCol === subdivisions - 1 || 
          subRow === 0 || subRow === subdivisions - 1) {
        return '墙';
      }
      return '房间';
    }
    return '空地';
  }
  
  // ── 视口查询（渲染引擎的核心接口） ──
  
  /**
   * 获取当前视口内可见的所有阵元
   * 
   * @param {object} viewport - { x, y, width, height, zoom }
   * @returns {Array} 可见阵元列表
   */
  getVisibleElements(viewport) {
    const results = [];
    const now = Date.now();
    const newActive = new Set();
    
    // 计算顶层网格的可视范围
    const px = this.cellSize * (viewport.zoom || 1);
    const startCol = Math.max(0, Math.floor(viewport.x / px) - 1);
    const endCol = Math.min(this.cols - 1, Math.ceil((viewport.x + viewport.width / (viewport.zoom || 1)) / px) + 1);
    const startRow = Math.max(0, Math.floor(viewport.y / px) - 1);
    const endRow = Math.min(this.rows - 1, Math.ceil((viewport.y + viewport.height / (viewport.zoom || 1)) / px) + 1);
    
    for (let c = startCol; c <= endCol; c++) {
      for (let r = startRow; r <= endRow; r++) {
        const path = this.posToPath(c, r);
        const element = this.getElement(path);
        if (!element) continue;
        
        // 唤醒
        element.active = true;
        element.lastSeen = now;
        if (!element.awake) {
          this._wakeUp(element);
        }
        
        newActive.add(path);
        results.push(element);
        
        // 如果阵元有子格且缩放足够大，也返回子格
        if (element.children && viewport.zoom > 2.0) {
          for (const child of element.children) {
            child.active = true;
            child.lastSeen = now;
            if (!child.awake) this._wakeUp(child);
            results.push(child);
          }
        }
      }
    }
    
    // 休眠离开视野的阵元
    for (const oldPath of this._activeElements) {
      if (!newActive.has(oldPath)) {
        this._sleep(oldPath);
      }
    }
    
    this._activeElements = newActive;
    this.stats.active = this._activeElements.size;
    
    return results;
  }
  
  /** 唤醒一个阵元 */
  _wakeUp(element) {
    element.awake = true;
    // 未来：从磁盘/缓存恢复完整状态、重新启动 NPC 调度等
  }
  
  /** 休眠一个阵元 */
  _sleep(path) {
    const element = this._index.get(path);
    if (!element) return;
    
    element.active = false;
    element.awake = false;
    element.children = null; // 释放子格内存（子格本身仍在 _index 中，但引用断开）
    
    // 未来：序列化到缓存
  }
  
  // ── 区域管理 ──
  
  /**
   * 注册一个区域
   * 
   * @param {string} name - 区域名 "street"/"balcony"/"planet"
   * @param {object} bounds - { colStart, colEnd, rowStart, rowEnd }
   */
  registerRegion(name, bounds) {
    this._regions[name] = bounds;
  }
  
  /** 获取某个区域的边界 */
  getRegion(name) {
    return this._regions[name] || null;
  }
  
  // ── 统计 ──
  
  getStats() {
    return {
      ...this.stats,
      indexed: this._index.size,
      regions: Object.keys(this._regions).length,
      gridSize: `${this.cols}×${this.rows}`,
    };
  }
}

module.exports = {
  createArrayElement,
  ArrayWorld,
};
