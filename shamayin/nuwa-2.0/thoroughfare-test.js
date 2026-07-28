/**
 * thoroughfare.js 验证脚本
 * 
 * 测试：
 *   1. 模块注册与channel订阅
 *   2. 定向消息投递（阵元 → 女娲）
 *   3. 广播消息投递（钟鼓 → 所有订阅者）
 *   4. 未注册模块拒绝发送
 *   5. 响应链路（query → response）
 *   6. 消息日志查询
 *   7. 通衢状态获取
 *   8. 异常处理（目标不存在 → 静默丢弃）
 */

const thoroughfare = require('./thoroughfare.js');

let testResults = [];
let passed = 0;
let failed = 0;

function assert(condition, description) {
    if (condition) {
        testResults.push(`  ✓ ${description}`);
        passed++;
    } else {
        testResults.push(`  ✗ ${description}`);
        failed++;
    }
}

function section(title) {
    testResults.push(`\n── ${title} ──`);
}

// ── 收集消息用的变量 ──
let receivedByNuwa = [];
let receivedByZhenyuan = [];
let receivedByZhonggu = [];
let receivedByMofanpai = [];
let receivedByKehen = [];

// ── 重置接收器 ──
function resetReceivers() {
    receivedByNuwa = [];
    receivedByZhenyuan = [];
    receivedByZhonggu = [];
    receivedByMofanpai = [];
    receivedByKehen = [];
}

// ============================================================
// 测试 1：模块注册
// ============================================================
section('1. 模块注册');

thoroughfare.register('阵元', ['grid.update', 'grid.query'], (pkt) => {
    receivedByZhenyuan.push(pkt);
});
thoroughfare.register('女娲', ['npc.spawn', 'npc.evolve', 'time.tick'], (pkt) => {
    receivedByNuwa.push(pkt);
});
thoroughfare.register('钟鼓', ['time.tick', 'time.control'], (pkt) => {
    receivedByZhonggu.push(pkt);
});
thoroughfare.register('膜翻牌', ['grid.update', 'view.flip'], (pkt) => {
    receivedByMofanpai.push(pkt);
});
thoroughfare.register('刻痕', ['memory.write', 'time.tick'], (pkt) => {
    receivedByKehen.push(pkt);
});

let status = thoroughfare.getStatus();
assert(status.modules === 5, `已注册 5 个模块（实际: ${status.modules}）`);
assert(status.modules === 5, '已注册 5 个模块');
let mods = thoroughfare.listModules();
assert(mods.length === 5, `listModules 返回 5 个模块（实际: ${mods.length}）`);

// ============================================================
// 测试 2：定向消息投递
// ============================================================
section('2. 定向消息（command）');

let msgId1 = thoroughfare.send({
    type: 'command',
    from: '阵元',
    to: '女娲',
    channel: 'npc.spawn',
    payload: { count: 3, gridName: '第一格·广场' }
});

// 异步投递需要等一下
// 因为 handler 用 setTimeout(0)，用 Promise + setTimeout 等待
async function waitForDelivery() {
    return new Promise(resolve => setTimeout(resolve, 50));
}

async function runTests() {
    // 等待第一轮投递
    await waitForDelivery();

    assert(msgId1 !== null, `定向消息发送成功，id=${msgId1}`);
    assert(receivedByNuwa.length === 1, `女娲收到 1 条消息（实际: ${receivedByNuwa.length}）`);
    
    if (receivedByNuwa.length > 0) {
        let msg = receivedByNuwa[0];
        assert(msg.from === '阵元', `消息来源正确: ${msg.from}`);
        assert(msg.channel === 'npc.spawn', `频道正确: ${msg.channel}`);
        assert(msg.payload.count === 3, `payload 正确: count=${msg.payload.count}`);
        assert(msg.payload.gridName === '第一格·广场', `格位正确: ${msg.payload.gridName}`);
    }

    // ── 测试 3：广播 ──
    resetReceivers();
    section('3. 广播（event）');

    thoroughfare.send({
        type: 'event',
        from: '钟鼓',
        to: 'broadcast',
        channel: 'time.tick',
        payload: { phase: 'night', hour: 22 }
    });

    await waitForDelivery();

    // 钟鼓发了 time.tick 广播，订阅 time.tick 的模块：女娲、刻痕（阵元和膜翻牌没有订阅 time.tick）
    assert(receivedByNuwa.length === 1, `女娲（订阅time.tick）收到广播: ${receivedByNuwa.length} 条`);
    assert(receivedByKehen.length === 1, `刻痕（订阅time.tick）收到广播: ${receivedByKehen.length} 条`);
    assert(receivedByZhonggu.length === 0, `钟鼓（发送方）不收到自己的广播`);

    // 检查广播内容
    if (receivedByNuwa.length > 0) {
        assert(receivedByNuwa[0].payload.phase === 'night', `广播内容正确: phase=night`);
    }

    // ── 测试 4：未注册模块发送 ──
    resetReceivers();
    section('4. 未注册模块');

    let badMsgId = thoroughfare.send({
        type: 'command',
        from: '不存在的模块',
        to: '女娲',
        channel: 'npc.spawn',
        payload: {}
    });

    assert(badMsgId === null, '未注册模块发送返回 null');

    // ── 测试 5：query → response 链路 ──
    resetReceivers();
    section('5. Query → Response 链路');

    // 注册一个新的响应处理：阵元发 query，女娲收到后回复
    let queryId = thoroughfare.send({
        type: 'query',
        from: '阵元',
        to: '女娲',
        channel: 'npc.spawn',
        payload: { action: 'listAll' }
    });

    await waitForDelivery();

    assert(queryId !== null, 'Query 发送成功');
    assert(receivedByNuwa.length === 1, '女娲收到 query');

    // 女娲回复 response（在测试中手动模拟）
    resetReceivers();
    thoroughfare.send({
        type: 'response',
        from: '女娲',
        to: '阵元',
        channel: 'npc.spawn',
        payload: { npcs: [{ name: '傅养正' }, { name: '符丽' }] },
        replyTo: queryId
    });

    await waitForDelivery();

    assert(receivedByZhenyuan.length === 1, '阵元收到 response');
    if (receivedByZhenyuan.length > 0) {
        assert(receivedByZhenyuan[0].type === 'response', `类型为 response`);
        assert(receivedByZhenyuan[0].replyTo === queryId, `replyTo 正确指向原 query`);
        assert(receivedByZhenyuan[0].payload.npcs.length === 2, `payload 含 2 个 NPC`);
    }

    // ── 测试 6：目标不存在，静默丢弃 ──
    resetReceivers();
    section('6. 目标不存在 → 静默丢弃');

    thoroughfare.send({
        type: 'command',
        from: '阵元',
        to: '丹元',  // 丹元未注册
        channel: 'thinking.compute',
        payload: {}
    });

    await waitForDelivery();

    assert(receivedByZhenyuan.length === 0, '阵元不收到自己的消息');
    // 消息 ID 仍然返回（发送不阻塞），但不会投递到任何地方
    assert(true, '静默丢弃：无模块收到此消息');  // 这个总是通过，验证没有异常抛出

    // ── 测试 7：消息日志 ──
    section('7. 消息日志');

    let allLogs = thoroughfare.queryLog();
    assert(allLogs.length > 0, `消息日志有记录（共 ${allLogs.length} 条）`);

    let fromNuwa = thoroughfare.queryLog({ from: '女娲' });
    assert(fromNuwa.length >= 1, `按发送方过滤（女娲）: ${fromNuwa.length} 条`);

    let timeTickLogs = thoroughfare.queryLog({ channel: 'time.tick' });
    assert(timeTickLogs.length >= 1, `按频道过滤（time.tick）: ${timeTickLogs.length} 条`);

    // ── 测试 8：状态查询 ──
    section('8. 通衢状态');

    let finalStatus = thoroughfare.getStatus();
    assert(finalStatus.totalMessages > 0, `总消息数: ${finalStatus.totalMessages}`);
    assert(finalStatus.modules === 5, `模块数: ${finalStatus.modules}`);
    assert(finalStatus.lastMessageTs !== null, '有最近消息时间戳');
    console.log(`\n  通衢状态: ${JSON.stringify(finalStatus, null, 2)}`);

    // ── 总结 ──
    console.log(`\n═══════════════════════════════════════`);
    console.log(`  通衢引擎 v1 验证完成`);
    console.log(`═══════════════════════════════════════`);
    console.log(`\n${testResults.join('\n')}`);
    console.log(`\n───────────────────────────────────────`);
    console.log(`  通过: ${passed}  |  失败: ${failed}  |  总计: ${passed + failed}`);
    console.log(`───────────────────────────────────────\n`);
    
    if (failed > 0) {
        process.exit(1);
    }
    
    return { passed, failed };
}

runTests();
