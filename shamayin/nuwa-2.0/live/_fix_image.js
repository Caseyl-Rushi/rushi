// 预留接口：信物 image 字段（将来放大查看）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// 1. placeRelic 的信物对象加 image 字段
step('placeRelic.image',
  `      lastViewer: null, viewedAt: null
    };
    // 若放置的是持有的信物（安置）：从持有列表销账，失信时钟解除`,
  `      lastViewer: null, viewedAt: null,
      image: null  // 预留：物品贴图（将来「查看」可放大显示，image 非空时启用放大视图）
    };
    // 若放置的是持有的信物（安置）：从持有列表销账，失信时钟解除`);

// 2. seedRelics 的种子信物加 image 字段
step('seedRelics.image',
  `            season: CL.now().season, heatAtPlace: 60,
            lastViewer: null, viewedAt: null`,
  `            season: CL.now().season, heatAtPlace: 60,
            lastViewer: null, viewedAt: null, image: null  // 预留：种子信物贴图`);

for (const st of steps) {
  if (s.includes(st.oldText)) {
    s = s.replace(st.oldText, st.newText);
    done.push('✅ ' + st.name);
  } else {
    console.log('❌ FAIL: ' + st.name);
    process.exit(1);
  }
}
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
done.forEach(d => console.log(d));
console.log('IMAGE RESERVE OK (' + done.length + ')');
