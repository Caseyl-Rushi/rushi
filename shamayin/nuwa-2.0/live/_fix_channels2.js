const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// 1. 横幅式渲染块 → 占位（文字交给整体绘制）
const oldBanner = `          // 暗光文字：每行一条承诺（墙区 row 4-19 → 索引 0-15），发暗光不刺眼
          const contracts = (BR.getPlayerData && BR.getPlayerData().contracts) || [];
          const ci = cell.space.row - 4;
          const c = contracts[ci];
          // 暗字随缩放同步变化（sCELL 比例），固定像素会脱离格子大小
          const fsz = Math.max(6, sCELL * 0.13);
          if (c) {
            ctx.fillStyle = 'rgba(210,190,140,0.5)';
            ctx.font = fsz + 'px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(c.text.length > 8 ? c.text.substring(0, 8) + '…' : c.text, x, y + sCELL * 0.1);
          } else if (ci === 7 && !contracts.length) {
            ctx.fillStyle = 'rgba(180,160,120,0.25)';
            ctx.font = fsz + 'px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('——墙还空着——', x, y + sCELL * 0.1);
          }
          return;`;
const newBanner = `          // 暗光文字由整体绘制（drawContractMatrix：三通道信息流，见 render 末尾）
          return;`;
if (s.includes(oldBanner)) { s = s.replace(oldBanner, newBanner); console.log('✅ 横幅块替换'); } else { console.log('❌ 横幅块未找到'); process.exit(1); }

// 2. 通道状态 + 生成（替换现有 contractZones 段）
const oldZones = `  // 契约壁显示区：3 个固定区（3/5/7 格宽）·场景进入时随机生成·本场景内位置不切换
  // 模式：0 呼吸 / 1 掉落 / 2 浮现；颜色将来可由玩家选择（现预置三档暖色）
  let contractZones = null, contractEnter = 0;
  function ensureContractZones() {
    if (sceneMode !== 'balcony') { contractZones = null; return; }
    if (contractZones) return;
    contractEnter = Date.now();
    const widths = [3, 5, 7].sort(() => Math.random() - 0.5);
    const modes = [0, 1, 2].sort(() => Math.random() - 0.5);
    const colors = ['rgba(210,190,140,', 'rgba(225,205,160,', 'rgba(200,178,128,'];
    contractZones = [];
    for (let i = 0; i < 3; i++) {
      // 不贴边：起始列 1~（15-宽-1），起始行 5~14（墙面 4-19 行）
      const w = widths[i];
      const x = 1 + Math.random() * Math.max(1, 15 - w - 2);
      const y = 5 + Math.random() * 9;  // 5~14（不贴边）
      contractZones.push({ x, y, w, mode: modes[i], color: colors[i] });
    }
  }`;
const newZones = `  // 契约壁三通道信息流：3 条贯通通道（横/竖随机）·场景进入时生成·场景内固定不变
  // 每条通道：type 'h'(横贯左右) / 'v'(纵贯上下)，pos = 通道位置（0~1），speed 流动速度
  let contractZones = null, contractEnter = 0;
  function ensureContractZones() {
    if (sceneMode !== 'balcony') { contractZones = null; return; }
    if (contractZones) return;
    contractEnter = Date.now();
    const colors = ['rgba(210,190,140,', 'rgba(225,205,160,', 'rgba(200,178,128,'];
    contractZones = [];
    for (let i = 0; i < 3; i++) {
      contractZones.push({
        type: Math.random() < 0.5 ? 'h' : 'v',   // 横/竖随机
        pos: 0.12 + Math.random() * 0.76,         // 通道位置（不贴边：0.12~0.88）
        speed: 14 + Math.random() * 18,           // 流动速度（像素/秒，肉眼可读）
        color: colors[i],
        offset: Math.random() * 100               // 初始相位（不同步）
      });
    }
  }`;
if (s.includes(oldZones)) { s = s.replace(oldZones, newZones); console.log('✅ 通道状态替换'); } else { console.log('❌ 通道状态未找到'); process.exit(1); }

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('PART1 OK');
