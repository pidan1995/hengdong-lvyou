/* ==========================================================================
 * 寻味衡东 · 旅游攻略数据（guide.html 专用）
 * --------------------------------------------------------------------------
 * 仅向 window.HENGDONG_DATA 的 itineraries / transport / seasons 追加数据，
 * 不覆盖其他集合。路线节点 stops[].adds 内附带可一键加入行程单的景点/土菜
 * 条目（id/name/... 均与行程单 store 的字段约定一致，便于与景点页、土菜页
 * 使用同一 id 去重）。
 *
 * 兼容性：纯原生脚本，无模块语法、无网络请求，可直接以 file:// 打开。
 * ========================================================================== */
(function (data) {
  'use strict';

  if (!Array.isArray(data.itineraries)) data.itineraries = [];
  if (!Array.isArray(data.transport)) data.transport = [];
  if (!Array.isArray(data.seasons)) data.seasons = [];

  /* --------------------------- 行程单可复用条目 --------------------------- */

  var SPOTS = {
    luoronghuan: {
      id: 'luoronghuan-memorial',
      name: '罗荣桓故居暨纪念馆',
      category: '红色足迹',
      location: '荣桓镇南湾村',
      duration: '2 小时'
    },
    xiyan: {
      id: 'xiyan-cave',
      name: '锡岩仙洞',
      category: '自然山水',
      location: '荣桓镇南岳凤凰峰南麓',
      duration: '1.5~2 小时'
    },
    wuji: {
      id: 'wuji-ancient-town',
      name: '吴集古镇',
      category: '古镇人文',
      location: '吴集镇',
      duration: '2 小时'
    },
    mishui: {
      id: 'mishui-wetland',
      name: '洣水国家湿地公园',
      category: '自然山水',
      location: '县城洣水沿岸',
      duration: '2~3 小时'
    },
    ouyanghai: {
      id: 'ouyanghai-monument',
      name: '欧阳海烈士纪念碑',
      category: '红色足迹',
      location: '新塘镇欧阳海村',
      duration: '1 小时'
    },
    sifangshan: {
      id: 'sifangshan-forest',
      name: '四方山省级森林公园',
      category: '自然山水',
      location: '高湖镇 / 四方山林场',
      duration: '半日'
    },
    pengyuan: {
      id: 'pengyuan-peak',
      name: '蓬源峰（蓬源仙）',
      category: '自然山水',
      location: '蓬源镇',
      duration: '半日'
    },
    zhenzhuSanzhang: {
      id: 'zhenzhu-sanzhang-tour',
      name: '珍珠乡 · 三樟乡人文寻访',
      category: '乡镇人文',
      location: '珍珠乡 / 三樟乡',
      duration: '2 小时'
    },
    heritageHall: {
      id: 'hengdong-heritage-hall',
      name: '衡东非遗展馆（影子戏 · 剪纸）',
      category: '非遗人文',
      location: '衡东县城',
      duration: '1.5 小时'
    }
  };

  var DISHES = {
    shiwanCuidu: {
      id: 'shiwang-cuidu',
      name: '石湾脆肚（衡东脆肚）',
      town: '石湾镇',
      spice: 4
    },
    gongjiaoChaorou: {
      id: 'huanggongjiao-chaorou',
      name: '黄贡椒炒肉',
      town: '三樟镇',
      spice: 4
    },
    xintangXiaogurou: {
      id: 'xintang-xiaogurou',
      name: '新塘削骨肉',
      town: '新塘镇',
      spice: 4
    },
    dapuXueya: {
      id: 'dapu-xueya',
      name: '大浦血鸭',
      town: '大浦镇',
      spice: 3
    },
    tutouwan: {
      id: 'hengdong-tutouwan',
      name: '衡东土头碗（七层楼）',
      town: '洣水镇',
      spice: 1
    },
    yangqiaoFuzirou: {
      id: 'yangqiao-fuzirou',
      name: '杨桥麸子肉',
      town: '杨桥镇',
      spice: 1
    },
    caoshiDoufu: {
      id: 'caoshi-doufu',
      name: '草市豆腐',
      town: '草市镇',
      spice: 2
    }
  };

  /* ----------------------------- 精品路线 ----------------------------- */

  var day1ClassicStops = [
    {
      day: 1,
      time: '09:30',
      title: '高铁抵达衡山西站',
      tag: '交通接驳',
      description: '京广高铁衡山西站车次密集，出站后可乘专线公交、网约车或租车直奔衡东各乡镇；行李多或同行人多，建议提前约好包车。',
      adds: []
    },
    {
      day: 1,
      time: '10:30',
      title: '吴集古镇漫步',
      tag: '古镇人文',
      description: '沿着青石板老街慢慢走，看看洣水古码头与临河老铺，顺手嗦一碗吴集老街米粉，把节奏放慢下来。',
      adds: [{ type: 'attractions', item: SPOTS.wuji }]
    },
    {
      day: 1,
      time: '12:30',
      title: '新塘镇午餐 · 新塘削骨肉',
      tag: '土菜寻味',
      description: '到了新塘镇，必点一盘新塘削骨肉：肉香紧实、椒香扑鼻，是本地人从小吃到大的家乡味，配米饭尤其下饭。',
      adds: [{ type: 'dishes', item: DISHES.xintangXiaogurou }]
    },
    {
      day: 1,
      time: '14:00',
      title: '欧阳海烈士纪念碑',
      tag: '红色足迹',
      description: '在欧阳海村瞻仰英雄丰碑，了解欧阳海舍身推惊马的感人事迹，在苍松翠柏间感受衡东的红色底色。',
      adds: [{ type: 'attractions', item: SPOTS.ouyanghai }]
    },
    {
      day: 1,
      time: '17:00',
      title: '洣水国家湿地公园看日落',
      tag: '山水湿地',
      description: '傍晚沿洣水风光带散步，看晚霞铺满江面，秋冬时节还能偶遇成群候鸟，是全天最松弛的一站。',
      adds: [{ type: 'attractions', item: SPOTS.mishui }]
    },
    {
      day: 1,
      time: '19:00',
      title: '县城夜宵',
      tag: '烟火夜味',
      description: '回到县城吃一顿热热闹闹的夜宵：洣水河鲜、烧烤、炒粉与本地小炒轮番上桌，为第一天的行程收尾。',
      adds: []
    }
  ];

  var day2ClassicStops = [
    {
      day: 2,
      time: '08:30',
      title: '早登四方山省级森林公园',
      tag: '森林山水',
      description: '早起登四方山，竹海蔽日、山风清凉，登上高处俯瞰洣水大拐弯，建议预留 2~3 小时慢慢走。',
      tip: '山路部分路段较陡，穿防滑运动鞋，带足饮用水。',
      adds: [{ type: 'attractions', item: SPOTS.sifangshan }]
    },
    {
      day: 2,
      time: '12:00',
      title: '大浦镇午餐 · 大浦血鸭与土头碗',
      tag: '土菜寻味',
      description: '大浦血鸭鲜辣浓郁、越吃越香，土头碗一层层码出「七层楼」的丰盛，两三个人点这两道菜就足够满足。',
      adds: [
        { type: 'dishes', item: DISHES.dapuXueya },
        { type: 'dishes', item: DISHES.tutouwan }
      ]
    },
    {
      day: 2,
      time: '14:30',
      title: '罗荣桓故居暨纪念馆',
      tag: '红色足迹',
      description: '走进元帅故里，参观故居与纪念馆，从一件件实物与史料里读懂罗荣桓元帅的生平与家国情怀。',
      adds: [{ type: 'attractions', item: SPOTS.luoronghuan }]
    },
    {
      day: 2,
      time: '16:30',
      title: '探秘「楚南第一景」锡岩仙洞',
      tag: '溶洞奇观',
      description: '洞内钟乳石千姿百态，常年清凉，夏日尤其舒服；洞中步道湿滑，跟紧指示牌慢慢走。',
      adds: [{ type: 'attractions', item: SPOTS.xiyan }]
    },
    {
      day: 2,
      time: '18:00',
      title: '舒心返程',
      tag: '返程时刻',
      description: '返程前可在县城或沿途特产店带一罐正宗衡东黄贡椒、一瓶山茶油，把衡东的味道带回家。',
      adds: []
    }
  ];

  var day3DeepStops = [
    {
      day: 3,
      time: '08:30',
      title: '蓬源峰徒步吸氧',
      tag: '生态徒步',
      description: '沿山间竹海徒步登高，清晨空气清冽，登顶远眺群山连绵，给肺做一次彻底的大扫除。',
      tip: '登山耗时约半天，量力而行，结伴出发并留意天气变化。',
      adds: [{ type: 'attractions', item: SPOTS.pengyuan }]
    },
    {
      day: 3,
      time: '12:00',
      title: '杨桥镇 / 草市镇寻味午餐',
      tag: '土菜寻味',
      description: '杨桥麸子肉米香浓郁、肥而不腻，草市豆腐嫩滑清甜，一荤一素一汤，吃的是湘南乡野最本真的滋味。',
      adds: [
        { type: 'dishes', item: DISHES.yangqiaoFuzirou },
        { type: 'dishes', item: DISHES.caoshiDoufu }
      ]
    },
    {
      day: 3,
      time: '14:00',
      title: '珍珠乡 · 三樟乡人文寻访',
      tag: '乡镇人文',
      description: '走进湘南乡镇老街与黄贡椒种植田，和三樟老乡聊聊黄贡椒的前世今生，感受不紧不慢的乡野日常。',
      adds: [{ type: 'attractions', item: SPOTS.zhenzhuSanzhang }]
    },
    {
      day: 3,
      time: '15:30',
      title: '非遗影子戏 · 剪纸展馆',
      tag: '非遗人文',
      description: '看一场衡东影子戏，在灯影与唱腔里听老故事；再逛逛剪纸展馆，把湘南民间的光影与纹样收进记忆。',
      tip: '展馆开放时间与演出场次以当日公告为准，可提前向当地文旅服务点咨询。',
      adds: [{ type: 'attractions', item: SPOTS.heritageHall }]
    },
    {
      day: 3,
      time: '17:30',
      title: '县城土菜宴 · 舒心返程',
      tag: '返程时刻',
      description: '用一桌完整的衡东土菜宴为三日慢旅收尾，饭后带齐黄贡椒、山茶油等伴手礼，踏上归途。',
      adds: []
    }
  ];

  data.itineraries.push(
    {
      id: 'route-1d-essence',
      title: '1 日精华游｜红色元帅故里 + 地道土菜过瘾线',
      tabTitle: '1 日精华游',
      tabSub: '红色故里 · 土菜过瘾',
      days: 1,
      theme: '红色寻根 · 土菜寻味',
      bestFor: '首次到访 · 周末短途 · 自驾家庭',
      distance: '全程约 90 公里，建议自驾或当地包车',
      summary: '一天串起元帅故里与「楚南第一景」，中午在荣桓镇、石湾镇吃一顿地道土菜，傍晚返程前带一罐正宗衡东黄贡椒或山茶油回家。',
      tags: ['红色足迹', '溶洞奇观', '土菜寻味', '伴手礼'],
      dayPlans: [{ day: 1, title: 'Day 1 · 红色故里与土菜寻味' }],
      tips: '上午先逛罗荣桓故居暨纪念馆，中午在荣桓镇或石湾镇用餐，下午游锡岩仙洞，路线顺、少走回头路；吃辣程度可提前和店家说明。',
      stops: [
        {
          day: 1,
          time: '08:30',
          title: '罗荣桓故居暨纪念馆',
          tag: '红色足迹',
          description: '上午光线柔和、游人相对较少，先参观故居与纪念馆，慢慢读完「元帅故里」的红色故事，建议预留约 2 小时。',
          tip: '纪念馆开放时间以现场公告为准，出发前可先查询当日安排。',
          adds: [{ type: 'attractions', item: SPOTS.luoronghuan }]
        },
        {
          day: 1,
          time: '12:00',
          title: '荣桓镇 / 石湾镇午餐',
          tag: '土菜寻味',
          description: '在镇上找一家本地人常去的土菜馆，点一份石湾脆肚、一盘黄贡椒炒肉，再来碗热汤，鲜辣过瘾。',
          adds: [
            { type: 'dishes', item: DISHES.shiwanCuidu },
            { type: 'dishes', item: DISHES.gongjiaoChaorou }
          ]
        },
        {
          day: 1,
          time: '14:00',
          title: '探秘「楚南第一景」锡岩仙洞',
          tag: '溶洞奇观',
          description: '洞内钟乳石千姿百态、清凉宜人，跟着步道慢慢走约 1.5~2 小时，夏日避暑尤其舒服。',
          tip: '洞内步道潮湿，穿防滑鞋；拍摄时留意脚下并关闭闪光灯。',
          adds: [{ type: 'attractions', item: SPOTS.xiyan }]
        },
        {
          day: 1,
          time: '17:30',
          title: '返程前带一份衡东味道',
          tag: '伴手礼',
          description: '返程前到县城或沿途特产店，带一罐正宗衡东黄贡椒或三樟剁椒、一瓶本地山茶油，回家也能复刻一桌衡东菜。',
          adds: []
        }
      ]
    },
    {
      id: 'route-2d-classic',
      title: '2 日经典游｜洣水山水画廊 + 乡镇寻味慢游',
      tabTitle: '2 日经典游',
      tabSub: '山水画廊 · 乡镇慢游',
      days: 2,
      theme: '洣水画廊 · 乡镇慢游',
      bestFor: '周末两天 · 情侣朋友 · 自驾或包车',
      distance: '全程约 150 公里，建议住在县城（洣水镇）',
      summary: '第一天从衡山西站落地，逛古镇、吃新塘削骨肉、追一场洣水日落；第二天登四方山看大拐弯，再访元帅故里与锡岩仙洞，山水、红色与土菜一次集齐。',
      tags: ['洣水风光', '古镇漫步', '乡镇土菜', '红色足迹'],
      dayPlans: [
        { day: 1, title: 'Day 1 · 古镇寻味与洣水日落' },
        { day: 2, title: 'Day 2 · 竹海登高与红色寻踪' }
      ],
      tips: '住宿建议选在县城（洣水镇）或新塘镇，第二天去四方山更顺路；Day 2 下午的罗荣桓故居与锡岩仙洞同在荣桓镇，可以连着玩不走回头路。',
      stops: day1ClassicStops.concat(day2ClassicStops)
    },
    {
      id: 'route-3d-deep',
      title: '3 日深度游｜湘南人文非遗 + 四季乡野全景',
      tabTitle: '3 日深度游',
      tabSub: '非遗人文 · 四季乡野',
      days: 3,
      theme: '人文非遗 · 乡野全景',
      bestFor: '小长假 · 深度旅行 · 亲子研学',
      distance: '全程约 210 公里，建议全程包车或自驾',
      summary: '在 2 日经典线路的基础上多留一天：登蓬源峰徒步吸氧，去珍珠乡、三樟乡做人文寻访，再看一场非遗影子戏与剪纸展，慢享杨桥麸子肉与草市豆腐。',
      tags: ['非遗人文', '徒步吸氧', '乡野寻访', '慢旅深游'],
      dayPlans: [
        { day: 1, title: 'Day 1 · 古镇寻味与洣水日落' },
        { day: 2, title: 'Day 2 · 竹海登高与红色寻踪' },
        { day: 3, title: 'Day 3 · 徒步吸氧与非遗寻访' }
      ],
      tips: '三日游节奏更松弛，建议三晚住县城同一家酒店不换房；Day 3 的蓬源峰、杨桥镇、草市镇与县城方向较分散，包车会更省心。',
      stops: day1ClassicStops.concat(day2ClassicStops, day3DeepStops)
    }
  );

  /* ----------------------------- 交通指引 ----------------------------- */

  data.transport.push(
    {
      id: 'transport-hengshan-west',
      mode: '高铁',
      badge: '高铁首选',
      title: '衡山西站',
      tone: 'red',
      detail: '京广高铁重要站点，车次密集，距衡东县城约 20~30 分钟车程。出站后可乘专线公交、网约车或租车直达衡东各乡镇。',
      tags: ['京广高铁', '车次密集', '距县城 20~30 分钟'],
      tip: '行李较多或要直奔荣桓镇、石湾镇，建议出站直接网约车或包车，省去多次换乘。',
      icon: 'train'
    },
    {
      id: 'transport-hengyang-east',
      mode: '高铁',
      badge: '高铁备选',
      title: '衡阳东站',
      tone: 'gold',
      detail: '车次更多，适合全国长途游客。转乘大巴或自驾约 40~50 分钟可达衡东。',
      tags: ['车次更多', '长途游客', '车程 40~50 分钟'],
      tip: '旺季直达班车紧张时，可先到衡阳市区，再转乘前往衡东县城或各乡镇的班车。',
      icon: 'train'
    },
    {
      id: 'transport-hengdong-station',
      mode: '普速',
      badge: '普速铁路',
      title: '衡东站',
      tone: 'jade',
      detail: '京广线普速站，适合时间充裕、喜欢慢旅的游客。具体车次以 12306 当日开行信息为准。',
      tags: ['京广线', '普速列车', '以 12306 为准'],
      tip: '普速车次变化较大，出发前与返程前都建议在 12306 核对当日时刻，并预留县城接驳时间。',
      icon: 'rail'
    },
    {
      id: 'transport-self-drive',
      mode: '自驾',
      badge: '最推荐',
      title: '自驾出行',
      tone: 'dark',
      detail: '京港澳高速（G4）、泉南高速（G72）、武深高速等穿境而过。强烈推荐自驾或当地包车，最适合串起石湾、新塘、荣桓镇、四方山等分散乡镇景点与土菜老店。',
      tags: ['G4 京港澳', 'G72 泉南', '武深高速', '适合包车'],
      tip: '乡镇道路弯多路窄，赶集日与饭点停车不易，建议错峰出发，把土菜馆集中的乡镇安排在上午或下午早段。',
      icon: 'car'
    }
  );

  /* ------------------------- 四季旅行与寻味日历 ------------------------- */

  data.seasons.push(
    {
      id: 'season-spring',
      season: '春',
      months: '3-5 月',
      title: '洣水踏青 · 春鲜上桌',
      highlights: [
        '洣水沿岸踏青观鸟，水边新柳正好',
        '乡间油菜花海连片盛开，适合慢走拍照',
        '吃鲜嫩春笋与草市豆腐，清鲜解腻'
      ],
      tip: '春季多细雨，乡间田埂湿滑，备一双防滑鞋和轻便雨具。'
    },
    {
      id: 'season-summer',
      season: '夏',
      months: '6-8 月',
      title: '溶洞避暑 · 竹海纳凉',
      highlights: [
        '锡岩仙洞天然溶洞避暑，洞内清凉宜人',
        '蓬源峰与四方山竹海纳凉，山风消暑',
        '新摘鲜黄贡椒上市，椒香正浓'
      ],
      tip: '户外注意防晒补水，遇雷雨天气及时下山，不长时间停留在山脊。'
    },
    {
      id: 'season-autumn',
      season: '秋',
      months: '9-11 月',
      title: '登高望远 · 晒椒收秋',
      highlights: [
        '秋高气爽登四方山，看洣水大拐弯日落',
        '秋收时节晒椒，村庄红火一片',
        '新榨山茶油开榨，油香醇厚'
      ],
      tip: '秋季日落较早，建议提前 1 小时上山；早晚温差大，记得加带外套。'
    },
    {
      id: 'season-winter',
      season: '冬',
      months: '12-2 月',
      title: '湘南暖冬 · 围炉年味',
      highlights: [
        '湘南暖冬年俗，乡镇集市年味渐浓',
        '围炉吃热腾腾土头碗（七层楼）',
        '杨桥麸子肉越煮越香，暖胃暖心'
      ],
      tip: '冬季湿冷，室内多无暖气，注意保暖；年关前后土菜馆聚餐建议提前预订。'
    }
  );
})(window.HENGDONG_DATA);
