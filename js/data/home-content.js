(function (global) {
  "use strict";

  var data = global.HengdongData || (global.HengdongData = {});

  data.home = {
    hero: {
      image: "assets/images/hero-mishui.png",
      imageAlt: "晨雾中的洣水河与衡东山水田园风光",
      kicker: "湖南衡阳 · 衡东",
      title: "洣水汤汤，山水人文入画来",
      subtitle: "从元帅故里的红色记忆，到锡岩仙洞的地下奇观；从洣水湿地的洲滩落日，到吴集古镇的麻石老街，衡东把山水与烟火写进每一次出发。"
    },
    themes: [
      {
        category: "red",
        title: "红色人文",
        subtitle: "元帅故里与红色金融旧址，回望初心来路",
        href: "attractions.html?category=red"
      },
      {
        category: "nature",
        title: "自然奇观",
        subtitle: "锡岩仙洞与四方山竹海，探秘山水造化",
        href: "attractions.html?category=nature"
      },
      {
        category: "wetland",
        title: "生态湿地",
        subtitle: "洣水国家湿地公园，看洲滩花海与候鸟落日",
        href: "attractions.html?category=wetland"
      },
      {
        category: "heritage",
        title: "古镇人文",
        subtitle: "吴集麻石老街与杨山庙，慢读湘南商埠旧时光",
        href: "attractions.html?category=heritage"
      }
    ],
    cuisine: {
      image: "assets/images/cuisine-hengdong.png",
      imageAlt: "衡东土菜代表菜品与三樟黄贡椒、茶油等风物食材",
      pillars: [
        {
          name: "茶油",
          note: "衡东山地油茶籽压榨而成，色泽清亮、香气醇厚，是衡东土菜爆、炒、焖、炖的灵魂底味。"
        },
        {
          name: "米烧酒",
          note: "以本地稻米酿造的传统烧酒，酒体清冽、米香绵长，既是乡间待客之礼，也是烹制土菜去腥提香的秘诀。"
        },
        {
          name: "三樟黄贡椒",
          note: "产自三樟镇一带的优质黄辣椒，皮薄肉厚、色泽金黄、辣中带香，相传清代曾作贡品，是衡东土菜最具辨识度的风物。"
        }
      ],
      dishes: [
        {
          name: "黄贡椒炒石湾脆肚",
          note: "石湾猪肚切丝急火快炒，配三樟黄贡椒提鲜增辣，肚丝脆嫩爽口，锅气十足。"
        },
        {
          name: "新塘削骨肉",
          note: "选用新塘本地猪肉剔骨取肉，切片与辣椒、蒜苗同炒，肉质细嫩、咸香下饭。"
        },
        {
          name: "衡东土头碗",
          note: "衡东宴席头菜，肉丸、蛋卷、肚片、木耳等分层码入大碗蒸制，汤鲜料足，寓意团圆丰盛。"
        },
        {
          name: "大浦血米鸭",
          note: "大浦一带传统风味，以鸭肉与糯米、鸭血同锅焖煮，米香与鸭鲜交融，口感软糯醇厚。"
        }
      ]
    },
    itinerary: [
      {
        day: 1,
        label: "Day 1",
        title: "红色荣桓 · 洞天探奇",
        summary: "上午瞻仰元帅故里，下午探秘千年溶洞，傍晚在洣水江畔收束一日行程。",
        steps: [
          {
            time: "08:30",
            title: "罗荣桓故居及纪念馆",
            description: "瞻仰元帅铜像，参观异公享祠与生平业绩陈列馆，建议游览 2-3 小时。",
            spotId: "luo-ronghuan"
          },
          {
            time: "12:00",
            title: "荣桓镇品尝衡东土菜",
            description: "午餐推荐衡东土头碗、黄贡椒炒石湾脆肚，配一杯本地米烧酒。"
          },
          {
            time: "14:00",
            title: "锡岩仙洞",
            description: "探访近 2000 米喀斯特溶洞，听地下飞泉，读历代摩崖题咏。",
            spotId: "xiyan-cave"
          },
          {
            time: "17:30",
            title: "洣水江畔守候落日",
            description: "返回衡东县城，沿滨江风光带散步，看夕阳染金江面与远山。",
            spotId: "mishui-wetland"
          },
          {
            time: "19:00",
            title: "宿衡东县城",
            description: "夜宿县城，方便次日清晨前往四方山与吴集古镇。"
          }
        ]
      },
      {
        day: 2,
        label: "Day 2",
        title: "竹海古镇 · 红色金融",
        summary: "清晨入山纳凉，午间慢逛麻石老街，下午探访红色金融旧址。",
        steps: [
          {
            time: "08:00",
            title: "四方山省级森林公园",
            description: "清晨入山，看竹海云雾与狮子岩、滴水岩、玉壶岩等奇石景观，轻徒步约 2 小时。",
            spotId: "sifang-mountain"
          },
          {
            time: "10:30",
            title: "吴集古镇与杨山庙",
            description: "漫步 500 米麻石北街，观赏明清木构吊脚楼与老商铺，探访省级文物保护单位杨山庙。",
            spotId: "wuji-town"
          },
          {
            time: "12:30",
            title: "三樟黄贡椒风味午餐",
            description: "到三樟镇品尝黄贡椒炒肉与衡东土菜，顺带选购黄贡椒、茶油等本地风物。"
          },
          {
            time: "14:30",
            title: "柴山洲特别区第一农民银行旧址",
            description: "参观夏拜公祠与白竹布币展陈，了解 1926 年红色金融起点，为两日行程收束红色记忆。",
            spotId: "chaishanzhou-bank"
          },
          {
            time: "16:30",
            title: "湘江岸线返程",
            description: "沿湘江岸线稍作停留，带着衡东山水与人文记忆踏上归途。"
          }
        ]
      }
    ]
  };
})(window);
