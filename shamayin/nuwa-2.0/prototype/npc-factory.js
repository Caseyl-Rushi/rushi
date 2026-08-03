/**
 * npc-factory.js — NPC 工厂（女娲 2.0 创生系统）
 * 
 * 功能：从模板池中组合生成全新的 NPC。
 * 不是随机拼凑——每个 NPC 出厂时拥有完整的：
 *   社会身份 + 性格 + 说话风格 + 日程 + 空间归属
 *
 * 生成流程：
 *   1. 接收生成参数（目标格位、五行上下文、已有 NPC 列表）
 *   2. 从职业模板库中按权重抽取身份
 *   3. 结合格位气质调整性格参数分布
 *   4. 抽样生成性格 → 推断说话风格 → 选取/生成口头禅
 *   5. 按职业约束生成日程表
 *   6. 在已有 NPC 池中随机建立初始关系
 *   7. 组装完整 NPCSoul 并输出
 */

const {
  Personality,
  SpeechStyle,
  TimeSlot,
  Schedule,
  SpatialInfo,
  Relationship,
  MemoryItem,
  NPCState,
  Appearance,
  NPCSoul,
} = require('./npc-gene-model.js');

const {
  assignMirrorTags,
  validateCatchphrase,
  validatePersonality,
  clampPersonality,
} = require('./humanity-spectrum.js');

// =========================================================================
// 一、职业模板库
// =========================================================================

// 每个职业模板包含：职业名、社会角色标签、权重（生成概率）、适配格位
const OCCUPATION_TEMPLATES = [
  // === 第一格 · 广场（社交型） ===
  { occupation: '麻将馆老板', role: '退休工人', weight: 2, grid: '第一格·广场' },
  { occupation: '青训教练', role: '足球教练', weight: 2, grid: '第一格·广场' },
  { occupation: '快递员', role: '快递员', weight: 3, grid: '第一格·广场' },
  { occupation: '记者', role: '记者·流动', weight: 1, grid: '第一格·广场' },
  { occupation: '退休老人', role: '退休', weight: 2, grid: '第一格·广场' },
  { occupation: '街头艺人', role: '艺人', weight: 1, grid: '第一格·广场' },
  { occupation: '环卫工人', role: '环卫', weight: 2, grid: '第一格·广场' },
  { occupation: '卖花姑娘', role: '花贩', weight: 1, grid: '第一格·广场' },

  // === 第二格 · 生活街（生活服务型） ===
  { occupation: '面包店老板', role: '店主', weight: 3, grid: '第二格·生活街' },
  { occupation: '茶馆老板', role: '茶馆主人', weight: 2, grid: '第二格·生活街' },
  { occupation: '杂货店老板', role: '小老板', weight: 2, grid: '第二格·生活街' },
  { occupation: '裁缝', role: '裁缝', weight: 2, grid: '第二格·生活街' },
  { occupation: '手机店老板', role: '店主', weight: 2, grid: '第二格·生活街' },
  { occupation: '鲜食店主', role: '店主', weight: 2, grid: '第二格·生活街' },
  { occupation: '理发师', role: '理发师', weight: 2, grid: '第二格·生活街' },
  { occupation: '修鞋匠', role: '匠人', weight: 1, grid: '第二格·生活街' },
  { occupation: '中医', role: '医生', weight: 1, grid: '第二格·生活街' },
  { occupation: '书店老板', role: '店主', weight: 2, grid: '第二格·生活街' },

  // === 第三格 · 边缘（专业服务型） ===
  { occupation: '牙医', role: '医生', weight: 2, grid: '第三格·边缘' },
  { occupation: '老师', role: '教师', weight: 2, grid: '第三格·边缘' },
  { occupation: '程序员', role: '工程师', weight: 2, grid: '第三格·边缘' },
  { occupation: '修理工', role: '维修师傅', weight: 2, grid: '第三格·边缘' },
  { occupation: '装修工', role: '装修师傅', weight: 2, grid: '第三格·边缘' },
  { occupation: '汽车修理工', role: '汽修师傅', weight: 2, grid: '第三格·边缘' },
  { occupation: '武术教练', role: '教练', weight: 1, grid: '第三格·边缘' },
  { occupation: '图书管理员', role: '管理员', weight: 2, grid: '第三格·边缘' },
  { occupation: '护士', role: '医护', weight: 2, grid: '第三格·边缘' },
  { occupation: '会计', role: '会计', weight: 1, grid: '第三格·边缘' },
];

// =========================================================================
// 二、名字库（大幅扩容）
// =========================================================================

// 姓：150 个常见中文姓氏（✅ 已达目标）
const SURNAMES = [
  '王', '李', '张', '刘', '陈', '杨', '赵', '黄', '周', '吴',
  '徐', '孙', '马', '朱', '胡', '郭', '林', '何', '高', '梁',
  '郑', '罗', '宋', '谢', '唐', '韩', '曹', '许', '邓', '冯',
  '彭', '曾', '肖', '田', '董', '潘', '袁', '蔡', '蒋', '余',
  '于', '杜', '叶', '程', '苏', '魏', '吕', '丁', '任', '沈',
  '姚', '卢', '姜', '崔', '钟', '谭', '陆', '汪', '范', '金',
  '石', '廖', '贾', '夏', '韦', '傅', '方', '白', '邹', '孟',
  '熊', '秦', '邱', '江', '尹', '薛', '闫', '段', '雷', '侯',
  '龙', '史', '陶', '贺', '顾', '万', '覃', '武', '钱', '戴',
  '严', '莫', '孔', '向', '常', '温', '康', '毛', '樊', '郝',
  '邵', '龚', '赖', '洪', '付', '简', '游', '阮', '蓝', '齐',
  '汤', '乔', '易', '柳', '包', '尤', '倪', '童', '项', '盛',
  '卫', '苗', '殷', '黎', '鲁', '岳', '焦', '关', '柴', '冉',
  '纪', '欧', '凌', '葛', '裴', '路', '毕', '成', '谷', '辛',
  '管', '祝', '左', '房', '祁', '符', '梅', '戚', '滕', '卜',
];

// 男名：250 个
const GIVEN_NAMES_MALE = [
  // === 常用名（80 个） ===
  '建国', '伟', '志强', '明', '磊', '刚', '勇', '强', '军', '杰',
  '涛', '彬', '超', '飞', '阳', '鹏', '林', '龙', '亮', '辉',
  '文博', '浩然', '子轩', '宇轩', '俊杰', '思远', '逸飞', '云飞',
  '良', '安', '君', '平', '诚', '信', '健', '恒', '维', '晨',
  '海', '波', '峰', '松', '新', '华', '忠', '义', '仁', '德',
  '志', '宏', '毅', '达', '通', '顺', '祥', '瑞', '福', '康',
  '利', '胜', '凯', '成', '章', '斌', '浩', '睿', '博', '哲',
  '坤', '宁', '清', '源', '泉', '舟', '山', '水', '云', '雨',
  // === 雅名（60 个） ===
  '书成', '承志', '思齐', '行健', '立德', '修远', '知非', '抱朴',
  '清风', '明月', '望舟', '渡水', '行一', '守拙', '知白', '怀谷',
  '长庚', '致远', '景行', '秉文', '钟书', '望山', '听泉', '观海',
  '守常', '处厚', '居正', '养和', '允中', '执中', '慎独', '知远',
  '问水', '寻隐', '枕风', '揽月', '倚松', '听雨', '踏雪', '煮石',
  '怀瑾', '握瑜', '含章', '守真', '归真', '复命', '返朴', '见素',
  '藏书', '临池', '洗砚', '磨墨', '执笔', '展卷', '读画', '吟风',
  '牧云', '耕烟', '钓雪', '采菊',
  // === 扩展名（110 个） ===
  '天佑', '子安', '子明', '子渊', '子谦', '子敬', '子路', '子期',
  '伯安', '伯温', '伯约', '仲达', '仲谋', '叔同', '季通', '季明',
  '元吉', '元亨', '元贞', '元和', '元德', '元礼', '元亮', '元凯',
  '少游', '少陵', '少伯', '少卿', '太初', '太白', '太冲', '太岳',
  '正则', '正平', '正德', '正心',
  '守一', '守中', '守常', '守静', '守真', '守拙', '守善', '守道',
  '明道', '明德', '明远', '明堂', '明诚', '明义',
  '知行', '知言', '知命', '知止', '知足', '知微', '知彰', '知柔',
  '怀德', '怀仁', '怀义', '怀信', '怀忠', '怀孝', '怀真',
  '道生', '道安', '道明', '道玄', '道冲',
  '善行', '善信', '善能', '善继', '善述',
  '学古', '学谦', '学礼', '学诗',
  '敬德', '敬斋', '敬轩', '敬亭',
  '乐天', '乐山', '乐水', '乐道', '乐群',
  '养心', '养志', '养德', '养正',
  '弘毅', '弘道', '弘文', '弘仁',
  '从周', '从道', '从善', '从谦', '从一',
  '仰止', '行止', '知止', '观止', '叹止',
  '宗元', '宗道', '宗白', '宗周',
  '乐之', '好之', '安之', '适之', '由之',
  '克己', '复礼', '归仁', '求仁', '得仁',
  '养吾', '存吾', '忘吾', '无吾',
];

// 女名：250 个
const GIVEN_NAMES_FEMALE = [
  // === 常用名（80 个） ===
  '芳', '秀英', '丽', '敏', '静', '娟', '艳', '玲', '霞', '丽华',
  '萍', '燕', '红', '雪', '梅', '琳', '云', '雯', '慧', '宁',
  '琴', '兰', '凤', '珍', '春', '桂', '英', '菊', '颖', '月',
  '玉', '蓉', '萍', '碧', '翠', '丹', '秀', '荷', '莲', '香',
  '娥', '珠', '美', '芝', '丽', '凤', '洁', '婉', '冰', '瑶',
  '佳', '慧', '怡', '欣', '悦', '晴', '蕾', '曼', '琪', '璐',
  '婷', '霓', '嫦', '妙', '姣', '娴', '婵', '娇', '妩', '姿',
  '瑛', '瑶', '瑜', '瑾', '璇', '瑗', '珊', '瑚', '琅', '琳',
  // === 雅名（60 个） ===
  '知秋', '望舒', '怀瑾', '如初', '听雨', '念安', '携月', '倚晴',
  '守柔', '处静', '知白', '涵真', '见素', '抱一', '饮冰', '归真',
  '行歌', '渡风', '逢春', '遇安', '书白', '映寒', '照影', '衔泥',
  '听蝉', '逢暖', '待月', '拾光', '枕风', '煮雪', '问水', '寻隐',
  '采薇', '涉江', '渡水', '踏月', '拂云', '扫花', '汲泉', '采菱',
  '织素', '理弦', '调琴', '染墨', '裁云', '剪水', '绣花', '描金',
  '含英', '咀华', '佩兰', '纫蕙', '采芹', '撷芳', '搴杜', '折梅',
  '惜春', '留云', '驻景', '系日',
  // === 扩展名（110 个） ===
  '若华', '若英', '若兰', '若蕙', '若薇', '若梅', '若竹', '若菊',
  '如雪', '如烟', '如云', '如月', '如霞', '如虹', '如风', '如水',
  '素心', '素怀', '素问', '素琴', '素月', '素雪',
  '清音', '清扬', '清馨', '清婉', '清韵', '清凉',
  '静好', '静姝', '静娴', '静婉', '静容', '静言',
  '婉如', '婉清', '婉容', '婉娜',
  '念慈', '念恩', '念真', '念安',
  '梦蝶', '梦华', '梦恬', '梦觉', '梦回',
  '晓寒', '晓霜', '晓露', '晓星', '晓月',
  '晚晴', '晚翠', '晚香', '晚照', '晚虹',
  '初晴', '初雪', '初月', '初蕊',
  '碧落', '碧云', '碧梧', '碧草',
  '嫣然', '幽然', '陶然', '怡然', '欣然', '悠然',
  '慧心', '慧眼', '慧质', '慧根',
  '妙音', '妙真', '妙思', '妙华',
  '灵犀', '灵秀', '灵均', '灵玉',
  '秋水', '秋月', '秋声', '秋韵',
  '安歌', '安雅', '安素', '安然',
  '采采', '夭夭', '离离', '猗猗', '楚楚',
  '忘忧', '忘言', '忘机', '忘归',
  '无邪', '无尘', '无瑕', '无垢',
  '夏木', '夏凉', '夏雨',
  '冬阳', '冬温',
  '阿弥', '南无',
  '绿窗', '红笺', '墨痕', '香冷',
];

// =========================================================================
// 三、口头禅模板库（大幅扩容 — 五百罗汉镜像）
// =========================================================================

// 按社会角色分类的口头禅模板
// 每条口头禅都是"说给空气听的"——不是说给玩家听的。不励志、不煽情
const CATCHPHRASE_TEMPLATES = {
  '退休': ['想那么多干啥，该干啥干啥','人啊，活着就好','以前的事，都过去了','老了，但还没废','慢慢来，来得及','吃饱就好，其他都是假的','我这一辈子，起起落落，最后也就这样了','年轻人，别急，路还长','人老了，最大的本事就是不添乱','现在的日子比以前好多了，知足','你看那边那棵树，跟我年纪差不多大','有时候坐在这一下午，也没人说话，也挺好'],
  '店主': ['欢迎，随便看看','今天生意还行','过日子嘛，就这样','东西不多，但都是好的','来了啊','不买也没关系，坐坐','今天刚到的，还热着呢','这条街越来越安静了，不过也好','客人不多的时候，我就看看窗外','你喜欢什么尽管说，我给你找','老顾客都有故事，新顾客还在找故事'],
  '教师': ['学问是学不完的','孩子们需要被看见','教书容易，育人难','慢慢来，总会开窍的','再想想，仔细想想','不是答案重要，是追问的过程重要','最好的学生不是最聪明的，是最想知道为什么的','一个孩子不说话了，你要等','分数不能代表一切，但我知道说了也没用','我教了三十年书，越教越不敢教了'],
  '医生': ['身体是自己的','小病别拖','好好吃饭，好好睡觉','有时候，能睡好觉就是幸福','别太拼了','我看过的病人里，痛苦的不一定是病最重的','药能治好的病其实不多，大多数靠自愈','病人需要的往往不是药，是一句安心的话','最好的医生是你自己的身体','有些痛说不出来，也不是身体的痛','我见过最勇敢的人是一个五岁的孩子','急诊室的故事你不想听，但每个都必须听','白大褂一穿就是三十年——不是职业，是习惯'],
  '工程师': ['这个bug有点意思','能跑就行','重写不如重构','代码是写给人看的','再试一次','改好了，但我也不知道怎么改好的','这个需求，技术上可以，逻辑上不行','一个好的系统应该是沉默的——不出声就是最好的状态','别动不动就重写，你一周后回来看，会后悔的','我的代码里藏着很多秘密——不是bug，是设计'],
  '教练': ['坚持一下，就一下','身体不会骗你','跌倒了爬起来','呼吸，注意呼吸','你可以的','不是要赢，是要比自己昨天好一点','孩子们踢球的时候，眼睛里只有球——那是最好看的东西','体能可以练，心态要养','跑步的时候人是最诚实的'],
  '匠人': ['坏了？能修','现在的年轻人啊，东西坏了就扔','手艺是传下来的','急什么，急不来','一针一线','这东西不复杂，但是耐看','我修东西修了四十年，没有一件是一样的','好的手艺不需要吆喝，东西自己会说话','削、磨、敲、钉——每一步都不能省'],
  '快递员': ['马上到','路都是跑出来的','风雨无阻','谁的东西到了','走啦','这条街我闭着眼睛都能走','天天跑这条线，哪家的狗凶我都记得','最开心的是看到人收件时笑一下','有时候箱子很沉，但沉的不是箱子','雪山再高，我每天爬一点'],
  '退休工人': ['闲不住啊','以前在厂里的时候……','干活是福','吃饱就好','日子过得去','以前我们那批人，都是干出来的','现在不用上班了，但生物钟还在，六点就醒','麻将打多了也没意思，还是想动动手','厂子关了，人也散了，就剩这把老骨头'],
  '茶馆主人': ['茶要慢慢喝','水开了','今天新到的茶叶，你闻闻','坐下喝一杯吧','不急，茶还没泡开','好的茶叶会说话，泡进去你就知道了','来喝茶的人，不是为了解渴——是为了坐一坐','有时候一杯茶从热喝到凉，相当于过了一天'],
  '退休老人': ['想那么多干啥，该干啥干啥','人啊，活着就好','以前的事，都过去了','老了，但还没废','慢慢来，来得及','我这一辈子，起起落落，最后也就这样了','你看那边那棵树，跟我年纪差不多大','有时候坐在这一下午，也没人说话，也挺好'],
  '艺人': ['好听吗？我也觉得好听','音乐这东西，不在乎好，在乎对不对得上耳朵','没人听的时候我就给自己拉','街头唱歌的好处是——喜欢的人站住，不喜欢的走了','琴弦断了可以换，人散了就找不回来了','每个路人都有故事，我愿意当背景音乐','有时候拉完一首曲子，没人鼓掌，只有风吹了一下琴弦'],
  '花贩': ['今天的花，刚从城外运来','这朵比较配你——不是客气','花不会说话，但你知道它在说什么','卖花的秘诀是——别急着卖，先让对方看见花','有些花一辈子只开一次，等了，就错过了','买束花给自己吧，不需要理由'],
  '环卫': ['干净跟不干净的差别，就是有人的那个早晨','四点半扫这条街，街上没有一个人，我觉得挺好','垃圾不会骗人，人丢的东西，都看得见','夏天的马路是烫的，但扫完了特别亮','有时候扫到一朵花，犹豫要不要扫走'],
  '小老板': ['早上进货，晚上算账，中间是生活','杂货铺里什么都有，但最缺的是安静','这条街上来来去去的人，有一半我不认识','开皮卡送货，窗子摇下来，风灌进来，那时候最舒服','进货的时候挑东西，进货回来挑日子'],
  '裁缝': ['坏了？能补','一针一线','好的料子你摸着就知道，不用看牌子','量体裁衣四个字，量的是人，裁的是命','每一件衣服都有自己的经纬线——断了，要重新走','有时候一块布在我手上，我舍不得剪'],
  '理发师': ['剪短点？多短算短','一个人的头发会讲故事——焦虑的人发质干，开心的人有光泽','在这把椅子上坐过的头，可以绕这条街三圈','头发这东西，剪了又长，长了又剪——跟烦恼一样'],
  '修鞋匠': ['能修','鞋子是一个人走路的样子——你的鞋子会告诉我你是什么人','现在穿皮鞋的人少了，大家都穿运动鞋，走得更快','一双鞋修三次算是老朋友了'],
  '中医': ['望闻问切，先望，再问','身体的问题，根在心里的不少','熬夜是最贵的习惯','汤药苦，但苦完了身体会告诉你它不是毒药','中医讲究一个和字——不是没有病，是身体和病和平相处'],
  '书店老板': ['这本能翻，不用买','书放在这里，等人来找它','现在的书太多，但值得一辈子看的就那么几本','翻开一本旧书，闻到霉味——那就是时间','来书屋的人，有些不是来看书的，是来找安静的'],
  '图书管理员': ['美的东西都应当长远存在','每天关灯前，我会走一圈，看看有没有人忘了还书','图书馆最动听的声音是翻页','有些书一年也没人借，但摆在那，就有人知道它在'],
  '会计': ['账不平，对不上——不是钱的错','有的人算钱，有的人算日子','每个月做报表的时候，就会想：这个月时间又去哪了'],
  '维修师傅': ['打开看看，不开怎么知道','修不好不收钱——但大部分能修好','东西坏了不可怕，可怕的是不在乎它坏了','有时候不是零件坏了，是连接的线松了'],
  '装修师傅': ['装修装修，装完再修','一把刷子，粉刷美好','墙上的每一道漆下面，都有上一层的痕迹','别人只看到最后的样子，不知道每一遍刮腻子的手都有茧','房子装完人就走了，但我每次经过都会停下来看看'],
  '汽修师傅': ['车是咱们的腿，得好好养','发动机一响，就知道它今天心情好不好','有时候车不是坏了，是累了','修车如修人——表面好没用，里面好了才是好'],
  '医护': ['病房里的人笑一下，比什么药都管用','值夜班的时候，走廊很长，但习惯就好','见过太多，所以更想珍惜每一个还能自己走路的病人','有时候无力感不是治不好病，是帮不了人'],
  '记者': ['为了心中的光，也为了可爱的你','你可以激动，但我必须冷静','好的新闻不是告诉你怎么想，是让你想','有时候采访结束了，对方才开始说话','一个故事从采访到发表，中间要深呼吸很多次','下雨天出去采访——那天的画面我到现在还记得'],
  '退休': ['想那么多干啥，该干啥干啥','人啊，活着就好','以前的事，都过去了','老了，但还没废','慢慢来，来得及','吃饱就好，其他都是假的','我这一辈子，起起落落，最后也就这样了','年轻人，别急，路还长','人老了，最大的本事就是不添乱','现在的日子比以前好多了，知足','你看那边那棵树，跟我年纪差不多大','有时候坐在这一下午，也没人说话，也挺好','能自己上厕所就是福气','每天准时醒来，比什么都重要','年轻时候觉得老了就完了——其实老了才刚开始'],
  '店主': ['欢迎，随便看看','今天生意还行','过日子嘛，就这样','东西不多，但都是好的','来了啊','不买也没关系，坐坐','今天刚到的，还热着呢','这条街越来越安静了，不过也好','客人不多的时候，我就看看窗外','你喜欢什么尽管说，我给你找','老顾客都有故事，新顾客还在找故事','开店二十年，门板上的刮痕比任何账本都真实','收钱的瞬间看到客人笑了——这才是利润'],
  '教师': ['学问是学不完的','孩子们需要被看见','教书容易，育人难','慢慢来，总会开窍的','再想想，仔细想想','不是答案重要，是追问的过程重要','最好的学生不是最聪明的，是最想知道为什么的','一个孩子不说话了，你要等','分数不能代表一切，但我知道说了也没用','我教了三十年书，越教越不敢教了','粉笔灰吃了二十多年——不苦，就是白的','有的孩子毕业好几年回来找我，说还记得我说过的一句话——我已经忘了'],
  '匠人': ['坏了？能修','现在的年轻人啊，东西坏了就扔','手艺是传下来的','急什么，急不来','一针一线','这东西不复杂，但是耐看','我修东西修了四十年，没有一件是一样的','好的手艺不需要吆喝，东西自己会说话','削、磨、敲、钉——每一步都不能省','慢工出细活——现在的世界太吵了，需要一些安静的手','最好的徒弟从来不是手最巧的——是最有耐心的'],
  '快递员': ['马上到','路都是跑出来的','风雨无阻','谁的东西到了','走啦','这条街我闭着眼睛都能走','天天跑这条线，哪家的狗凶我都记得','最开心的是看到人收件时笑一下','有时候箱子很沉，但沉的不是箱子','雪山再高，我每天爬一点','今天送了三趟同一栋楼，第三趟的时候电梯坏了——爬了','快递员的脚底板是铁打的——不是比喻'],
  '茶馆主人': ['茶要慢慢喝','水开了','今天新到的茶叶，你闻闻','坐下喝一杯吧','不急，茶还没泡开','好的茶叶会说话，泡进去你就知道了','来喝茶的人，不是为了解渴——是为了坐一坐','有时候一杯茶从热喝到凉，相当于过了一天','有些人不爱喝茶，但他喜欢茶馆的气味——那就够了','茶馆的钟走得比别人的慢——不是坏了，是故意的'],
  '环卫': ['干净跟不干净的差别，就是有人的那个早晨','四点半扫这条街，街上没有一个人，我觉得挺好','垃圾不会骗人，人丢的东西，都看得见','夏天的马路是烫的，但扫完了特别亮','有时候扫到一朵花，犹豫要不要扫走','落叶不都是垃圾——秋天的落叶我会多留一会儿','这条街上我最认识的，是地上的裂缝'],
  '医护': ['病房里的人笑一下，比什么药都管用','值夜班的时候，走廊很长，但习惯就好','见过太多，所以更想珍惜每一个还能自己走路的病人','有时候无力感不是治不好病，是帮不了人','换药的时候病人说谢谢，我说不用谢——但心里是甜的','凌晨三点查房，灯光很暗，呼吸声反而很响'],
  '管理员': ['美的东西都应当长远存在','东西放回去，下次才不会找不到','秩序不是管出来的，是养出来的','钥匙只有一把，丢了就麻烦了','有时候锁着的房间比开着的更值得尊重','秩序不是管出来的，是养出来的','钥匙只有一把，丢了就麻烦了'],
  // === 以下为月度更新扩展（2026-08 批次） ===
  '面包店老板': ['酵母是有生命的——你摸它就知道了','今天多烤了两炉，明天也许下雨，也许不下','甜跟咸不是对立的，是互补的','面粉不一样，同一天的天气烤出来的也不一样'],
  '麻将馆老板': ['麻将桌上，人的本性藏不住，也没必要藏','摸到一手烂牌，打掉就是了','十三幺不是什么人都配得上的','打了四十年麻将，输赢早就不是最重要的了'],
  '足球教练': ['孩子们追球的时候不累——累的是追不上球的时候','十一人的战术体系，最重要的不是技术，是彼此信任','下雨天我让他们在泥里踢——足球本来就是野生的'],
  '街头艺人': ['我拉的曲子没有人听过，但有人停了下来——够了','街头是最好的舞台，观众是流动的，留下的才是真的','琴坏了可以修，嗓子哑了可以等，但没有一个人听的话，我不拉'],
  '卖花姑娘': ['每一朵花来到这个世界的理由都是一样的——被看见','有人买花送人，有人买花自己看——后者的眼神更认真','有些花你买不回家——不是价格问题，是你觉得它应该继续开在那里'],
  '杂货店老板': ['货架最底层的罐头没有人动过——但我知道它在那里，它也安心','下雨天生意不好，但我不讨厌下雨','有时候一整天就来了一个人，他说了很多话——营业额还是很好'],
  '手机维修': ['修手机的人都有一个信念：数据比机器值钱','有人来修手机的时候，手机里存着三年前的短信——那种手机我免费修','螺丝刀在手，天下我有'],
  '鲜食店主': ['上午备的货下午卖掉一半——剩下的自己吃或者送给街坊','不看到新鲜食材，我不会开门','切肉的刀要快才不伤肉——人也一样'],
  '鞋匠': ['鞋底的磨损会告诉你一个人的走路习惯——左撇子右撇子偏哪边','一双鞋三年修了五次——不是鞋不好，是主人不愿扔','好的鞋匠从来不急着交货'],
  '修车工': ['车是有脾气的——你对它好它就对你好','周末车主最着急的时候修不完——但周一他们就忘了','我修的不是车，是人生活的一部分'],
  '武馆教练': ['练武不练功，到老一场空','站桩站到腿抖——那时候最安静','功夫不是打赢别人，是让自己不怕'],
  '钓鱼大爷': ['鱼不上钩的时候最好——什么都不用想,什么都不用做','这条河里什么鱼都有，但最会躲的是最大的那条','钓鱼不是为了吃——是为了坐在这里的理由'],
  '邮差': ['信越来越少了，但我还是每天来——万一呢','一封信从这头到那头，要走很远的路','送信三十年，记得的不是地址，是等人的眼神'],
  '菜贩': ['菜好不好，看根——看叶子的都是不懂的','三毛一斤不卖——不是涨价，是想听到你说：值','太阳下山前卖完最好——卖不完就自己吃'],
  '琴行老板': ['每把琴都在等一个人——不是等最好的,是等对的','试琴的时候不要说话，琴会告诉你它喜不喜欢你','这架的琴弦比去年松了一些——不是天气，是时'],
  '退休教师': ['给学生打了一百分，自己后来的人生也没得满分','讲台比家还熟悉——现在坐在下面，反而踏实了','有时候碰到以前的学生，他们假装不认识我——其实我也假装不认识他'],
  '面馆老板': ['面条拉得越细，越要让它在汤里多待一会儿','客人说我面好吃，我说是汤好——其实是水好','下午人少的时候，我给煮面锅换一锅清水——面需要干净'],
  '电工': ['停电的时候人们才想起我——没有关系，我习惯黑暗','好的线路应该是人们看不见的——对吧','接错一根线，整层楼都在喊——但我得冷静'],
  '送水工': ['一桶水四十斤，今天送三十桶——下午肩膀在说话','有的人家里从来不换饮水机——桶口都起毛了','爬到七楼的时候我在想：下一桶'],
  '园丁': ['剪掉一朵花才是最难的——不是舍不得，是觉得它还可以多开一天','公园里的草需要人来踩——没人踩的草是死的','春雨比什么都好用——但人不等，他们等不了春天'],
  '保安': ['半夜巡岗的时候只有路灯是醒的——路灯也是同事','这个小区住了多少人我不全认识——但每一张脸我都见过','来吃饭的外卖小哥有时候会多给我一盒——我说不用，他们还是给'],
  '司机': ['开了四十年公交，这条线路和我的手掌一样熟','有人赶车跑得飞快，有人永远不急——两拨人同坐一班车','车开到终点，人都下完了——车厢安静的样子，和早上刚好相反'],
  '邮差': ['最远的一封信走了三个月——地址是错的，但收件人的名字没错','现在是短信时代，但有些话不能短信说','下雨天送信，信纸没湿，自己湿了——但信要干'],
  '纺织女工': ['线断了就接上——没什么是一针缝不好的','以前在纺织厂，一千台车同时响——你可以在里面睡觉','棉花摘下来的时候干干净净——其他的都是人弄脏的'],
  '陶艺家': ['陶土转圈的时候闭上眼睛，比睁着眼更知道它在变什么','烧坏了不知道多少只——但每一只都是必要的','好的陶器不看釉色——看底，底太平才算稳'],
  '木匠': ['好木材会呼吸——你靠近的时候它知道','我做的家具至少要能传三代——不是假设，是责任','每一件家具我都留了一个小缺口——不是失误，是记住它们在谁手里'],
  '流浪汉': ['我不是没有家——我的家在行走','桥下的风比楼里凉快——住不惯高级的地方','有时候有人给我一块面包，我就记得一整天'],
  '收废品者': ['别人不要的东西是我一天的生活','纸箱里的秘密只有我知道——不是故意看的，是它摊开了','废铁的价钱有升有降——生活也是'],
  '磨刀匠': ['刀钝了就磨——人钝了也能磨','一把好刀听声音就知道——不是越响越好，是越轻越好','磨刀的手茧比谁都厚——但我不觉得疼'],
  '油漆工': ['墙上的颜色干了会比湿的深——人也是','一面墙刷三遍——第一遍给灰尘，第二遍给自己，第三遍给看它的人','脚手架上的风景，只有站在上面的人才懂'],
  '传菜员': ['厨房到餐桌三十步，每天走三千次——但我没仔细数过','有的菜上桌了没人动——厨房师傅的手在发抖','端菜的托盘很烫——习惯了'],
  '守墓人': ['这里的住户从来不挑剔——但每年清明和冬至会有人来','这一片只有我一个人走路——但我觉得身边很满','墓碑上的字会慢慢模糊——先从笔画多的地方开始'],
  '养蜂人': ['蜜蜂比你想象得勤劳——它们不会停止','一整季的蜂蜜有一半归蜜蜂——另一半归我们','被蛰不是最疼的——最疼的是蜂巢被毁了'],
  '驻唱': ['酒吧灯光很暗——暗到我只能看清第一排的人','有人专程来听我唱歌——我唱的时候在看他','麦克风很旧了但这把声音它用了五年没坏过'],
  '摊位婆婆': ['煮玉米的炉子烧了二十年——比我的灶还快','人来了买一根，不买也会停下来——那几秒是好的','冬天的热水比夏天的冰水好卖——人心都是冷的']
};

// =========================================================================
// 四、格位气质（影响性格参数分布）
// =========================================================================

/**
 * 每个街道格有不同"气质"——影响新生 NPC 的性格倾向
 * 广场偏社交（高外向性），边缘偏安静（低外向性），生活街居中
 */
const GRID_PERSONALITY_BIAS = {
  '第一格·广场': {
    extraversion: { mean: 0.65, std: 0.15 },     // 广场上的人偏外向
    openness: { mean: 0.5, std: 0.2 },
    agreeableness: { mean: 0.55, std: 0.15 },
  },
  '第二格·生活街': {
    extraversion: { mean: 0.5, std: 0.2 },        // 生活街的人居中
    openness: { mean: 0.5, std: 0.2 },
    agreeableness: { mean: 0.6, std: 0.15 },       // 生活街偏友善
  },
  '第三格·边缘': {
    extraversion: { mean: 0.35, std: 0.15 },       // 边缘的人偏安静
    openness: { mean: 0.45, std: 0.2 },
    conscientiousness: { mean: 0.6, std: 0.15 },   // 专业服务人员偏尽责
  },
};

// =========================================================================
// 五、通用日程模板（按职业生成日循环）
// =========================================================================

/**
 * 根据职业生成默认日循环
 * 返回 TimeSlot 数组
 */
function generateDailySchedule(occupation, grid) {
  const slots = [];

  // 所有人共享的基础时段
  slots.push(new TimeSlot(23, 6, '睡眠', '家'));      // 睡眠 23:00-06:00

  switch (occupation) {
    // === 店主类（开店/关店） ===
    case '面包店老板':
      slots.push(new TimeSlot(6, 7, '揉面', '面包店'));
      slots.push(new TimeSlot(7, 8, '烤面包', '面包店'));
      slots.push(new TimeSlot(8, 12, '开门营业', '面包店'));
      slots.push(new TimeSlot(12, 13, '午休', '面包店'));
      slots.push(new TimeSlot(13, 17, '下午营业', '面包店'));
      slots.push(new TimeSlot(17, 18, '打扫卫生', '面包店'));
      slots.push(new TimeSlot(18, 20, '闲暇', '广场'));
      slots.push(new TimeSlot(20, 22, '看电视/休息', '家'));
      break;

    case '茶馆老板':
      slots.push(new TimeSlot(8, 10, '准备茶叶/烧水', '茶馆'));
      slots.push(new TimeSlot(10, 16, '开门待客', '茶馆'));
      slots.push(new TimeSlot(16, 17, '打扫', '茶馆'));
      slots.push(new TimeSlot(17, 20, '散步', '广场'));
      slots.push(new TimeSlot(20, 22, '看书', '家'));
      break;

    case '杂货店老板':
      slots.push(new TimeSlot(7, 9, '进货/整理货架', '杂货店'));
      slots.push(new TimeSlot(9, 18, '营业', '杂货店'));
      slots.push(new TimeSlot(18, 20, '理货/算账', '杂货店'));
      slots.push(new TimeSlot(20, 22, '陪家人', '家'));
      break;

    case '裁缝':
    case '修鞋匠':
      slots.push(new TimeSlot(8, 12, '接活/手工', '店铺'));
      slots.push(new TimeSlot(12, 14, '午休', '店铺'));
      slots.push(new TimeSlot(14, 18, '接活/手工', '店铺'));
      slots.push(new TimeSlot(18, 20, '散步', '生活街'));
      slots.push(new TimeSlot(20, 22, '缝补自己的东西', '家'));
      break;

    case '手机店老板':
    case '鲜食店主':
    case '理发师':
    case '书店老板':
      slots.push(new TimeSlot(8, 9, '开店准备', '店铺'));
      slots.push(new TimeSlot(9, 12, '营业', '店铺'));
      slots.push(new TimeSlot(12, 13, '午饭', '店铺'));
      slots.push(new TimeSlot(13, 19, '营业', '店铺'));
      slots.push(new TimeSlot(19, 20, '打烊', '店铺'));
      slots.push(new TimeSlot(20, 22, '自由时间', '家'));
      break;

    // === 公共服务类 ===
    case '牙医':
    case '护士':
      slots.push(new TimeSlot(7, 8, '通勤', '街道'));
      slots.push(new TimeSlot(8, 12, '门诊', '医院'));
      slots.push(new TimeSlot(12, 13, '午饭', '医院'));
      slots.push(new TimeSlot(13, 17, '门诊', '医院'));
      slots.push(new TimeSlot(17, 18, '通勤', '街道'));
      slots.push(new TimeSlot(18, 21, '休息', '家'));
      break;

    case '老师':
      slots.push(new TimeSlot(7, 8, '通勤', '街道'));
      slots.push(new TimeSlot(8, 12, '上课', '学校'));
      slots.push(new TimeSlot(12, 13, '午饭', '学校'));
      slots.push(new TimeSlot(13, 17, '备课/上课', '学校'));
      slots.push(new TimeSlot(17, 18, '通勤', '街道'));
      slots.push(new TimeSlot(18, 20, '批作业', '家'));
      slots.push(new TimeSlot(20, 22, '备课', '家'));
      break;

    // === 技术/维修类 ===
    case '程序员':
      slots.push(new TimeSlot(8, 10, '通勤/晨会', '公司'));
      slots.push(new TimeSlot(10, 12, '敲代码', '公司'));
      slots.push(new TimeSlot(12, 13, '午饭', '公司'));
      slots.push(new TimeSlot(13, 18, '敲代码/修bug', '公司'));
      slots.push(new TimeSlot(18, 19, '加班（经常）', '公司'));
      slots.push(new TimeSlot(19, 20, '通勤', '街道'));
      slots.push(new TimeSlot(20, 23, '看技术博客', '家'));
      break;

    case '修理工':
    case '汽车修理工':
      slots.push(new TimeSlot(7, 8, '开门', '修理铺'));
      slots.push(new TimeSlot(8, 12, '修东西', '修理铺'));
      slots.push(new TimeSlot(12, 13, '午饭', '修理铺'));
      slots.push(new TimeSlot(13, 18, '修东西', '修理铺'));
      slots.push(new TimeSlot(18, 19, '打烊', '修理铺'));
      slots.push(new TimeSlot(19, 22, '休息/看电视', '家'));
      break;

    case '装修工':
      slots.push(new TimeSlot(7, 8, '去工地', '街道'));
      slots.push(new TimeSlot(8, 12, '干活', '工地'));
      slots.push(new TimeSlot(12, 13, '盒饭', '工地'));
      slots.push(new TimeSlot(13, 18, '干活', '工地'));
      slots.push(new TimeSlot(18, 20, '回家', '家'));
      slots.push(new TimeSlot(20, 22, '陪家人', '家'));
      break;

    // === 户外/特殊类 ===
    case '青训教练':
    case '武术教练':
      slots.push(new TimeSlot(6, 7, '晨练', '公园'));
      slots.push(new TimeSlot(9, 12, '训练', '训练场'));
      slots.push(new TimeSlot(12, 14, '午休', '家'));
      slots.push(new TimeSlot(14, 18, '训练', '训练场'));
      slots.push(new TimeSlot(18, 20, '散步', '广场'));
      break;

    case '快递员':
      slots.push(new TimeSlot(7, 8, '装货', '快递站'));
      slots.push(new TimeSlot(8, 12, '送快递', '各格流动'));
      slots.push(new TimeSlot(12, 13, '路边吃饭', '随便'));
      slots.push(new TimeSlot(13, 18, '送快递', '各格流动'));
      slots.push(new TimeSlot(18, 19, '回站卸货', '快递站'));
      slots.push(new TimeSlot(19, 22, '休息', '家'));
      break;

    case '记者':
      slots.push(new TimeSlot(8, 10, '采风', '任意格'));
      slots.push(new TimeSlot(10, 12, '写稿', '编辑部'));
      slots.push(new TimeSlot(12, 13, '午饭', '生活街'));
      slots.push(new TimeSlot(13, 17, '采访', '任意格'));
      slots.push(new TimeSlot(17, 19, '散步', '广场'));
      slots.push(new TimeSlot(19, 22, '整理素材', '家'));
      break;

    case '环卫工人':
      slots.push(new TimeSlot(5, 8, '打扫街道', '各格'));
      slots.push(new TimeSlot(8, 9, '早饭', '路边'));
      slots.push(new TimeSlot(9, 12, '打扫', '各格'));
      slots.push(new TimeSlot(12, 13, '午饭', '家'));
      slots.push(new TimeSlot(13, 16, '打扫', '各格'));
      slots.push(new TimeSlot(16, 20, '休息', '家'));
      break;

    // === 退休/长期类 ===
    case '退休老人':
    case '麻将馆老板':
      slots.push(new TimeSlot(7, 8, '晨练', '公园'));
      slots.push(new TimeSlot(9, 11, '买菜/遛弯', '生活街'));
      slots.push(new TimeSlot(11, 12, '做午饭', '家'));
      slots.push(new TimeSlot(12, 13, '午饭', '家'));
      slots.push(new TimeSlot(13, 15, '午睡', '家'));
      slots.push(new TimeSlot(15, 18, '打麻将/喝茶', '麻将馆'));
      slots.push(new TimeSlot(18, 19, '晚饭', '家'));
      slots.push(new TimeSlot(19, 21, '看电视', '家'));
      break;

    case '图书管理员':
      slots.push(new TimeSlot(9, 12, '整理书架', '图书馆'));
      slots.push(new TimeSlot(12, 13, '午饭', '生活街'));
      slots.push(new TimeSlot(13, 18, '值班', '图书馆'));
      slots.push(new TimeSlot(18, 19, '关灯', '图书馆'));
      slots.push(new TimeSlot(19, 20, '遛狗', '公园'));
      slots.push(new TimeSlot(20, 22, '看书', '家'));
      break;

    // === 摊位/临时类 ===
    case '街头艺人':
    case '卖花姑娘':
      slots.push(new TimeSlot(9, 10, '准备', '广场'));
      slots.push(new TimeSlot(10, 17, '出摊', '广场'));
      slots.push(new TimeSlot(17, 19, '收摊', '广场'));
      slots.push(new TimeSlot(19, 22, '休息', '家'));
      break;

    // === 中医 ===
    case '中医':
      slots.push(new TimeSlot(8, 9, '煎药/准备', '诊所'));
      slots.push(new TimeSlot(9, 12, '问诊', '诊所'));
      slots.push(new TimeSlot(12, 14, '午休', '诊所'));
      slots.push(new TimeSlot(14, 17, '问诊', '诊所'));
      slots.push(new TimeSlot(17, 19, '散步/采药', '公园'));
      slots.push(new TimeSlot(19, 22, '看书/研究', '家'));
      break;

    // === 会计 ===
    case '会计':
      slots.push(new TimeSlot(8, 9, '通勤', '街道'));
      slots.push(new TimeSlot(9, 12, '算账', '事务所'));
      slots.push(new TimeSlot(12, 13, '午饭', '生活街'));
      slots.push(new TimeSlot(13, 17, '算账', '事务所'));
      slots.push(new TimeSlot(17, 18, '通勤', '街道'));
      slots.push(new TimeSlot(18, 20, '整理', '家'));
      break;

    default:
      // 默认通用日程
      slots.push(new TimeSlot(7, 9, '准备工作', '店铺'));
      slots.push(new TimeSlot(9, 12, '工作', '店铺'));
      slots.push(new TimeSlot(12, 13, '午饭', '店铺'));
      slots.push(new TimeSlot(13, 18, '工作', '店铺'));
      slots.push(new TimeSlot(18, 20, '闲暇', '广场'));
      slots.push(new TimeSlot(20, 22, '休息', '家'));
  }

  return slots;
}

// =========================================================================
// 六、工厂核心函数
// =========================================================================

// 内部计数器，用于生成唯一 ID
let npcCounter = 0;

/**
 * 从数组中随机选取一个元素
 */
function randomPick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * 正态分布抽样（Box-Muller 变换）
 * @param {number} mean 均值
 * @param {number} std 标准差
 * @returns {number} 符合正态分布的随机数，钳制在 [0, 1]
 */
function normalSample(mean, std) {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  return Math.max(0, Math.min(1, mean + z * std));
}

/**
 * 按权重随机抽取
 * @param {Array} items 数组，每个元素必须有 weight 属性
 * @returns {Object} 被抽中的元素
 */
function weightedPick(items) {
  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
  let r = Math.random() * totalWeight;
  for (const item of items) {
    r -= item.weight;
    if (r <= 0) return item;
  }
  return items[items.length - 1]; // 兜底
}

/**
 * 生成随机姓名
 */
function generateName(gender) {
  // gender: 'male' | 'female' | 'random'
  if (!gender || gender === 'random') {
    gender = Math.random() < 0.5 ? 'male' : 'female';
  }
  const surname = randomPick(SURNAMES);
  const givenPool = gender === 'male' ? GIVEN_NAMES_MALE : GIVEN_NAMES_FEMALE;
  const given = randomPick(givenPool);
  return { name: surname + given, gender };
}

// 名人黑名单 — 禁止生成的完整姓名（不区分姓和名单独禁用）
const CELEBRITY_BLACKLIST = [
  // 企业家
  '马云', '马化腾', '李彦宏', '刘强东', '雷军', '周鸿祎', '丁磊', '张一鸣', '王兴',
  '董明珠', '任正非', '曹德旺', '许家印', '王健林', '张近东', '郭台铭', '李书福',
  '俞敏洪', '张朝阳', '段永平', '陈天桥',
  // 明星艺人
  '成龙', '周星驰', '刘德华', '周杰伦', '张学友', '王菲', '赵本山', '陈奕迅',
  '姚明', '刘翔', '李连杰', '甄子丹', '范冰冰', '黄渤', '吴京', '沈腾',
  // 政要
  '习近平', '李克强', '胡锦涛', '温家宝', '江泽民', '邓小平',
  // 科技人物
  '马斯克', '贝索斯', '盖茨', '扎克伯格', '乔布斯',
];

/** 检查生成的姓名是否在黑名单中，如果在则重新生成 */
function checkCelebrityName(nameData, maxRetries = 5) {
  for (let i = 0; i < maxRetries; i++) {
    if (!CELEBRITY_BLACKLIST.includes(nameData.name)) return nameData;
    // 命中黑名单 → 重新生成
    nameData = generateName(nameData.gender);
  }
  // 兜底：返回最后一次生成的名字（最多重试5次）
  return nameData;
}

/**
 * 生成性格参数
 * @param {string} grid 所属格位，用于调整性格倾向
 * @returns {Personality}
 */
function generatePersonality(grid) {
  const bias = GRID_PERSONALITY_BIAS[grid] || {};
  
  // 如果格位有预设倾向，使用正态抽样；否则使用均匀随机
  const extraversion = bias.extraversion
    ? normalSample(bias.extraversion.mean, bias.extraversion.std)
    : Math.random();
  const openness = bias.openness
    ? normalSample(bias.openness.mean, bias.openness.std)
    : Math.random();
  const conscientiousness = bias.conscientiousness
    ? normalSample(bias.conscientiousness.mean, bias.conscientiousness.std)
    : Math.random();
  const agreeableness = bias.agreeableness
    ? normalSample(bias.agreeableness.mean, bias.agreeableness.std)
    : Math.random();
  const neuroticism = Math.random() * 0.7 + 0.15; // 大多数人在 0.15-0.85 之间

  return new Personality(openness, conscientiousness, extraversion, agreeableness, neuroticism);
}

/**
 * 选择口头禅
 * 优先从职业匹配的口头禅模板中抽取，没有则生成通用口头禅
 */
function generateCatchphrase(occupationTemplate, personality) {
  const role = occupationTemplate.role;
  const templates = CATCHPHRASE_TEMPLATES[role];
  
  if (templates && templates.length > 0) {
    return randomPick(templates);
  }

  // 兜底：根据性格生成通用口头禅
  const fallbacks = [
    '日子嘛，就这样',
    '挺好的',
    '还行吧',
    '习惯了',
    '慢慢来',
  ];
  return randomPick(fallbacks);
}

/**
 * 生成说话风格
 */
function generateSpeechStyle(personality, catchphrase) {
  const tone = personality.inferSpeechStyle();
  const pace = personality.extraversion > 0.6 ? '快' : (personality.extraversion < 0.4 ? '慢' : '中');

  // 根据职业和性格推断对话偏好主题
  const themes = ['生活日常'];
  if (personality.openness > 0.6) themes.push('人生感悟');
  if (personality.agreeableness > 0.6) themes.push('他人');
  if (personality.neuroticism > 0.5) themes.push('担忧');
  if (personality.conscientiousness > 0.6) themes.push('工作');

  return new SpeechStyle(tone, pace, themes, catchphrase);
}

/**
 * 在已有 NPC 池中随机建立初始关系
 * 新 NPC 与池中 1-3 个已有 NPC 建立 acquaintance 关系
 */
function generateInitialRelationships(newNpcId, existingNpcs) {
  if (!existingNpcs || existingNpcs.length === 0) return [];
  
  const count = Math.min(existingNpcs.length, 1 + Math.floor(Math.random() * 3));
  const shuffled = [...existingNpcs].sort(() => Math.random() - 0.5);
  const targets = shuffled.slice(0, count);

  return targets.map(target => {
    const affinity = Math.random() * 0.6 + 0.2; // 初始好感度偏正面 [0.2, 0.8]
    return new Relationship(target.id, 'acquaintance', affinity);
  });
}

/**
 * 生成合适的位置描述（根据格位和职业）
 */
function generateLocation(grid, occupation) {
  const locationMap = {
    '广场': ['公园石桌边', '广场第三棵树下', '喷泉旁', '花坛边上'],
    '生活街': ['自己店里', '街边', '路口拐角'],
    '边缘': ['诊所里', '学校门口', '修理铺前', '图书馆门口'],
  };

  // 从格位名称中提取关键词来匹配位置池
  let locationKey = '生活街';
  if (grid.includes('广场')) locationKey = '广场';
  else if (grid.includes('边缘')) locationKey = '边缘';

  const pool = locationMap[locationKey] || locationMap['生活街'];
  return randomPick(pool);
}

/**
 * 主入口：生成一个全新的 NPC
 *
 * @param {Object} options 生成选项
 * @param {string} options.grid 目标格位：'第一格·广场' | '第二格·生活街' | '第三格·边缘'
 * @param {string} options.gender 性别：'male' | 'female' | 'random'
 * @param {Array<NPCSoul>} options.existingNpcs 已有 NPC 列表（用于关系网和去重）
 * @param {Object} options.wuxing 五行当前状态（预留接口）
 * @returns {NPCSoul} 生成的 NPC
 */
function createNPC(options = {}) {
  const { grid = '第二格·生活街', gender = 'random', existingNpcs = [], wuxing = null } = options;

  npcCounter++;
  const id = `npc_${Date.now()}_${npcCounter}`;

  // 1. 按权重抽取职业模板（限定在该格位可用模板内）
  const gridTemplates = OCCUPATION_TEMPLATES.filter(t => t.grid === grid);
  const picked = weightedPick(gridTemplates);

  // 2. 取名（含名人黑名单检查）
  const rawName = generateName(gender);
  const { name, gender: resolvedGender } = checkCelebrityName(rawName);

  // 3. 年龄（25-70，按职业调整）
  let age;
  if (['退休', '退休老人', '退休工人'].includes(picked.role)) {
    age = 55 + Math.floor(Math.random() * 25);  // 55-80
  } else {
    age = 25 + Math.floor(Math.random() * 35);  // 25-60
  }

  // 4. 生成性格
  const personality = generatePersonality(grid);
  // 4b. 性格钳制（避免极端值 0.00/1.00）
  clampPersonality(personality);
  // 4c. 品质校验
  const pv = validatePersonality(personality);
  if (!pv.pass) {
    // 校验不通过不应发生（clamp 已处理），但记录预警
    console.warn(`⚠️ 性格校验预警 (${name}): ${pv.warnings.join('; ')}`);
  }

  // 5. 生成说话风格
  const catchphrase = generateCatchphrase(picked, personality);
  // 5b. 口头禅品质校验（人性光谱检查）
  const cv = validateCatchphrase(catchphrase);
  if (!cv.pass) {
    // 被拦截则降级为兜底口头禅
    console.warn(`⚠️ 口头禅被拦 (${name}): ${cv.reason} → 降级为兜底口头禅`);
  }
  const safeCatchphrase = cv.pass ? catchphrase : '日子嘛，就这样';
  const speech = generateSpeechStyle(personality, safeCatchphrase);

  // ... 6. 日程保持不变 ...
  const dailySlots = generateDailySchedule(picked.occupation, grid);
  const schedule = new Schedule(dailySlots);

  // 7. 空间信息
  const isRoamer = ['快递员', '记者', '环卫工人'].includes(picked.occupation);
  const location = generateLocation(grid, picked.occupation);
  const spatial = new SpatialInfo(grid, location, isRoamer);

  // 8. 初始关系网
  const relationships = generateInitialRelationships(id, existingNpcs);

  // 9. 记忆（出生时为空白）
  const memories = [];

  // 10. 初始状态
  const state = new NPCState();
  state.currentLocation = location;
  state.currentActivity = dailySlots.length > 1 ? dailySlots[1].activity : '自由活动';

  // 11. 外观
  const appearance = new Appearance('皮影人-标准', [], ['站立', '偶尔张望']);

  // 12. 组装
  const npc = new NPCSoul(
    id, name, age, picked.occupation, picked.role,
    personality, speech, schedule, spatial,
    relationships, memories, state, appearance
  );

  // 13. 五百罗汉·镜像标签
  const mirrorTags = assignMirrorTags(personality, picked);
  npc.tags.push(...mirrorTags.map(t => `${t.tag}`));
  npc._mirrorTags = mirrorTags; // 内部记录完整标签结构

  // 14. 附加元标签
  npc.tags.push(`网格:${grid}`, `职业:${picked.occupation}`, `性别:${resolvedGender}`);
  if (isRoamer) npc.tags.push('流动者');
  if (age > 60) npc.tags.push('长者');

  // 15. 玩家记忆结构初始化（预留）
  npc._playerMemories = {}; // { playerId: [{ timestamp, summary, importance }] }

  return npc;
}

/**
 * 批量生成 NPC
 * @param {number} count 数量
 * @param {Object} options 生成选项（同 createNPC）
 * @returns {Array<NPCSoul>}
 */
function createBatch(count, options = {}) {
  const results = [];
  const existingPool = options.existingNpcs || [];

  for (let i = 0; i < count; i++) {
    const npc = createNPC({
      ...options,
      existingNpcs: [...existingPool, ...results], // 批量生成时，后面生成的可以看到前面已生成的
    });
    results.push(npc);
  }

  return results;
}

// =========================================================================
// 七、导出
// =========================================================================

module.exports = {
  OCCUPATION_TEMPLATES,
  CATCHPHRASE_TEMPLATES,
  GRID_PERSONALITY_BIAS,
  SURNAMES,
  GIVEN_NAMES_MALE,
  GIVEN_NAMES_FEMALE,
  createNPC,
  createBatch,
  generateDailySchedule,
  generatePersonality,
  generateName,
  generateCatchphrase,
  generateSpeechStyle,
  generateInitialRelationships,
};
