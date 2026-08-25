const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. 修复：删除女娲闭包内的错误调用 ──
step('删女娲错误调用',
  `        T.send({ type: 'response', from: '女娲', to: '丹元', channel: 'npc.dialogue', payload: { npc, quote, style }, replyTo: p.id });
      }
    });
    activateSeasonIssues();  // 拾光板：季初/首次运行激活当季议题
  }
  return { init };
})();`,
  `        T.send({ type: 'response', from: '女娲', to: '丹元', channel: 'npc.dialogue', payload: { npc, quote, style }, replyTo: p.id });
      }
    });
  }
  return { init };
})();`);

// ── 2. 修复：丹元 init 尾部正确调用（定义在丹元闭包内，直接可访问）──
step('丹元init调用',
  `        }
      }
    });
  }
  return { terrainFor, init`,
  `        }
      }
    });
    activateSeasonIssues();  // 拾光板：季初/首次运行激活当季议题（定义在本模块，闭包内可直接调用）
  }
  return { terrainFor, init`);

// ── 3. 优化：闭卷结算确定性种子（dr 替代超 32 位乘法）──
step('结算确定性',
  `        const v = BR.getVotes()[id];
        const result = v ? v.selected : (((it.closeAt * 0x45d9f3b) >>> 0) % 2 === 0 ? 'A' : 'B');`,
  `        const v = BR.getVotes()[id];
        // 世界模拟票：确定性（同一时刻同一议题，所有玩家看到同一结果）
        const result = v ? v.selected : (dr(it.id.length, Math.floor(it.closeAt / 96), 42) < 0.5 ? 'A' : 'B');`);

// ── 4. 优化：NPC 低声提醒确定性（dr 替代 Math.random）──
step('提醒确定性',
  `      if (BR.issueHinted(it.id)) continue;
      if (Math.random() > 0.3) continue;`,
  `      if (BR.issueHinted(it.id)) continue;
      // 确定性概率（同一游戏天同一议题，世界对所有人一致，不偏心）
      if (dr(Math.floor(now / 96), it.id.length, 77) >= 0.3) continue;`);

for (const st of steps) {
  if (s.includes(st.oldText)) {
    s = s.replace(st.oldText, st.newText);
    done.push('✅ ' + st.name);
  } else {
    console.log('❌ FAIL: ' + st.name);
    const idx = s.indexOf(st.oldText.substring(0, 60));
    console.log('   prefix at:', idx);
    process.exit(1);
  }
}
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
done.forEach(d => console.log(d));
console.log('FIX OK (' + done.length + ')');
