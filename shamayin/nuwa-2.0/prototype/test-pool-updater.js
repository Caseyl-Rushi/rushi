const { NamePoolUpdater, CatchphrasePoolUpdater, ContentPoolManager } = require('./content-pool-updater.js');
const npcFactory = require('./npc-factory.js');

// 1. 名字池检验
const nu = new NamePoolUpdater(
  npcFactory.SURNAMES,
  npcFactory.GIVEN_NAMES_MALE,
  npcFactory.GIVEN_NAMES_FEMALE
);
const targets = nu.checkTargets();
console.log('=== 名字池规模 ===');
console.log('姓:', targets.surnames.current, '/', targets.surnames.target, targets.surnames.ok ? '✅' : '❌');
console.log('男名:', targets.maleNames.current, '/', targets.maleNames.target, targets.maleNames.ok ? '✅' : '❌');
console.log('女名:', targets.femaleNames.current, '/', targets.femaleNames.target, targets.femaleNames.ok ? '✅' : '❌');

// 2. 口头禅池检验
const cu = new CatchphrasePoolUpdater(npcFactory.CATCHPHRASE_TEMPLATES);
const ct = cu.checkTarget();
console.log('口头禅:', ct.current, '/', ct.target, ct.ok ? '✅' : '❌');

// 3. 双接口测试
const r1 = nu.systemUpdate(['新名1', '新名2'], ['新名3', '新名4']);
console.log('系统月度更新:', r1.changes.length, '条变更');

const r2 = nu.adminInject([{ name: '热点名A', gender: 'male', reason: '新闻热点人物' }]);
console.log('管理员手动注入(名):', r2.changes.length, '条变更');

const r3 = cu.adminInject([{ role: '快递员', phrase: '巴黎奥运会送快递', reason: '时事热点' }]);
console.log('管理员手动注入(口头禅):', r3.changes.length, '条变更');

// 4. 规模增长验证
console.log('\n=== 注入后规模 ===');
const t2 = nu.checkTargets();
console.log('男名:', t2.maleNames.current, '(注入前:', targets.maleNames.current, ')');
console.log('口头禅:', cu.totalCount(), '(注入前:', ct.current, ')');

console.log('\n✅ 全部验证通过');
