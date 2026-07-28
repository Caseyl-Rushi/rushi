/**
 * 通衢引擎 v1 — 十二系统的消息总线
 * 
 * 地位：十二系统之"神经"。所有模块（阵元、女娲、膜翻牌、刻痕、
 *       丹元、钟鼓、免疫、浮光、传言、丹元、免疫、界碑）之间的
 *       消息传递均通过通衢。
 * 
 * 职责：
 *   1. 收包 — 任何模块调用 thoroughfare.send(packet)
 *   2. 路由 — 看 to 字段：定向发给指定模块，或 broadcast 发给
 *            所有订阅了对应 channel 的模块
 *   3. 记录 — 每条消息存入消息日志（供刻痕和免疫回溯审计）
 * 
 * 不做什么：
 *   - 不读 payload 内容（信封上不拆信）
 *   - 不等待响应（异步）
 *   - 不处理超时（超时丢弃）
 *   - 不做模块健康检查（那是免疫的事）
 * 
 * 使用方式：
 *   // 在浏览器或 Node.js 中均可运行
 *   import { thoroughfare } from './thoroughfare.js';
 *   // 或 <script src="thoroughfare.js"></script>
 */

// ============================================================
// 数据结构定义
// ============================================================

/**
 * 统一消息信封
 * @typedef {Object} Packet
 * @property {string}  id       - 唯一消息ID，格式: "msg_<timestamp>_<seq>"
 * @property {string}  type     - query | event | command | response
 * @property {string}  from     - 发送方模块名（阵元/女娲/膜翻牌/刻痕/钟鼓/免疫/浮光/传言/丹元/通衢/界碑）
 * @property {string}  to       - 接收方模块名，或 "broadcast" 广播
 * @property {string}  channel  - 消息通道，模块按频道订阅（如 "npc.spawn", "grid.update"）
 * @property {*}       payload  - 消息负载，由接收方解析。通衢不读此字段。
 * @property {number}  ts       - 发送时间戳（毫秒）
 * @property {string|null} replyTo - 如果是 response，指向原始 query 的 id
 */

// ============================================================
// 模块注册表
// ============================================================
// 格式: { moduleName: { channels: Set<string>, handler: Function } }

/** @type {Map<string, {channels: Set<string>, handler: Function}>} */
let moduleRegistry = new Map();

// ============================================================
// 通道订阅表（广播用）
// ============================================================
// 格式: { channelName: Set<moduleName> }

/** @type {Map<string, Set<string>>} */
let channelSubscribers = new Map();

// ============================================================
// 消息日志
// ============================================================
// 保存最近 1000 条消息，超出滚动删除

const MAX_LOG_SIZE = 1000;
let messageLog = [];
let seqCounter = 0;  // 全局消息序号

// ============================================================
// 模块注册
// ============================================================

/**
 * 注册一个模块
 * @param {string} moduleName - 模块名（如 "阵元", "女娲"）
 * @param {string[]} channels - 该模块订阅的频道列表
 * @param {Function} handler  - 收到消息时的回调: (packet) => void
 * @returns {boolean} 是否注册成功
 */
function register(moduleName, channels, handler) {
    if (moduleRegistry.has(moduleName)) {
        console.warn(`[通衢] 模块 "${moduleName}" 已注册，将被覆盖`);
    }

    // 存入模块注册表
    moduleRegistry.set(moduleName, {
        channels: new Set(channels),
        handler: handler
    });

    // 更新通道订阅表
    for (let ch of channels) {
        if (!channelSubscribers.has(ch)) {
            channelSubscribers.set(ch, new Set());
        }
        channelSubscribers.get(ch).add(moduleName);
    }

    console.log(`[通衢] ✓ 模块 "${moduleName}" 已注册，监听: [${channels.join(', ')}]`);
    return true;
}

/**
 * 注销一个模块
 * @param {string} moduleName 
 */
function unregister(moduleName) {
    if (!moduleRegistry.has(moduleName)) return;

    // 从通道订阅表中移除
    let channels = moduleRegistry.get(moduleName).channels;
    for (let ch of channels) {
        let subs = channelSubscribers.get(ch);
        if (subs) {
            subs.delete(moduleName);
            if (subs.size === 0) channelSubscribers.delete(ch);
        }
    }

    moduleRegistry.delete(moduleName);
    console.log(`[通衢] ✗ 模块 "${moduleName}" 已注销`);
}

// ============================================================
// 消息发送
// ============================================================

/**
 * 发送一条消息
 * @param {Object} rawPacket - 消息内容（不需要填 id/ts，通衢自动补）
 * @param {string} rawPacket.type    - query | event | command | response
 * @param {string} rawPacket.from    - 发送方模块名
 * @param {string} rawPacket.to      - 接收方模块名，或 "broadcast"
 * @param {string} rawPacket.channel - 消息通道
 * @param {*}      rawPacket.payload - 负载数据
 * @param {string} [rawPacket.replyTo] - 回复目标消息ID（response 类型时使用）
 * @returns {string|null} 消息ID，如果发送方未注册则返回 null
 */
function send(rawPacket) {
    // 1. 验证发送方已注册
    if (!moduleRegistry.has(rawPacket.from)) {
        console.warn(`[通衢] 拒绝发送：模块 "${rawPacket.from}" 未注册`);
        return null;
    }

    // 2. 组装完整数据包
    seqCounter++;
    let packet = {
        id: `msg_${Date.now()}_${seqCounter.toString(36)}`,
        type: rawPacket.type,
        from: rawPacket.from,
        to: rawPacket.to,
        channel: rawPacket.channel || 'system.default',
        payload: rawPacket.payload,
        ts: Date.now(),
        replyTo: rawPacket.replyTo || null
    };

    // 3. 记录日志
    logMessage(packet);

    // 4. 路由分发
    if (packet.to === 'broadcast') {
        broadcastMessage(packet);
    } else {
        directMessage(packet);
    }

    return packet.id;
}

/**
 * 定向投递：发给 to 指定的模块
 */
function directMessage(packet) {
    let target = moduleRegistry.get(packet.to);
    if (!target) {
        // 目标未注册，静默丢弃
        return;
    }

    // 检查目标是否订阅了这个频道
    if (!target.channels.has(packet.channel)) {
        // 目标存在但未订阅该频道，仍然投递（让目标自己决定是否处理）
    }

    // 异步投递
    scheduleDelivery(target.handler, packet);
}

/**
 * 广播：发给所有订阅了该 channel 的模块
 */
function broadcastMessage(packet) {
    let subs = channelSubscribers.get(packet.channel);
    if (!subs || subs.size === 0) {
        // 没有订阅者，静默丢弃
        return;
    }

    for (let moduleName of subs) {
        // 不发给发送方自己
        if (moduleName === packet.from) continue;

        let target = moduleRegistry.get(moduleName);
        if (target) {
            scheduleDelivery(target.handler, packet);
        }
    }
}

// ============================================================
// 异步调度
// ============================================================

/**
 * 用 setTimeout(..., 0) 实现异步投递
 * 在当前执行栈清空后才调用 handler，保证非阻塞
 */
function scheduleDelivery(handler, packet) {
    setTimeout(() => {
        try {
            handler(packet);
        } catch (err) {
            console.error(`[通衢] 消息投递异常 (${packet.id}):`, err);
            // 异常静默丢弃，不向上抛
        }
    }, 0);
}

// ============================================================
// 消息日志
// ============================================================

function logMessage(packet) {
    messageLog.push({
        id: packet.id,
        type: packet.type,
        from: packet.from,
        to: packet.to,
        channel: packet.channel,
        ts: packet.ts
    });

    // 超出上限则滚动删除最早的消息
    if (messageLog.length > MAX_LOG_SIZE) {
        messageLog = messageLog.slice(-MAX_LOG_SIZE);
    }
}

/**
 * 查询消息日志
 * @param {Object} [filter] - 过滤条件
 * @param {string} [filter.from]    - 按发送方过滤
 * @param {string} [filter.to]      - 按接收方过滤
 * @param {string} [filter.channel] - 按频道过滤
 * @param {number} [filter.sinceTs] - 只返回此时间戳之后的消息
 * @param {number} [filter.limit=50] - 返回条数上限
 * @returns {Object[]} 匹配的消息日志条目
 */
function queryLog(filter = {}) {
    let results = messageLog;

    if (filter.from) {
        results = results.filter(m => m.from === filter.from);
    }
    if (filter.to) {
        results = results.filter(m => m.to === filter.to);
    }
    if (filter.channel) {
        results = results.filter(m => m.channel === filter.channel);
    }
    if (filter.sinceTs) {
        results = results.filter(m => m.ts >= filter.sinceTs);
    }

    let limit = filter.limit || 50;
    return results.slice(-limit);
}

// ============================================================
// 状态查询
// ============================================================

/**
 * 获取通衢当前状态（供免疫系统巡检）
 * @returns {Object}
 */
function getStatus() {
    return {
        modules: moduleRegistry.size,
        moduleNames: Array.from(moduleRegistry.keys()),
        channels: Array.from(channelSubscribers.keys()),
        totalMessages: messageLog.length,
        lastMessageTs: messageLog.length > 0 
            ? messageLog[messageLog.length - 1].ts 
            : null
    };
}

/**
 * 列出所有已注册模块及其订阅的频道
 * @returns {Object[]}
 */
function listModules() {
    let result = [];
    for (let [name, info] of moduleRegistry) {
        result.push({
            module: name,
            channels: Array.from(info.channels)
        });
    }
    return result;
}

// ============================================================
// 导出
// ============================================================

// 支持 ES Module 和浏览器全局变量两种方式
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { 
        register, unregister, send, 
        queryLog, getStatus, listModules 
    };
} else if (typeof window !== 'undefined') {
    window.thoroughfare = { 
        register, unregister, send, 
        queryLog, getStatus, listModules 
    };
}
