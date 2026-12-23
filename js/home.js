/* ==========================================================================
 * 寻味衡东 · 主页交互脚本（index.html）
 * --------------------------------------------------------------------------
 * 依赖加载顺序：js/data/registry.js → js/store.js → js/modal.js → js/layout.js
 *
 * 功能：
 *   1. 维护主页精选景点与招牌土菜的展示 / 弹窗数据（页面内使用，不改写公共集合）。
 *   2. 「速览」调用 window.HengdongModal.open() 展示景点详情，弹窗内亦可加入行程单。
 *   3. 「加入行程单 / 加入想吃清单」调用 window.HengdongStore.toggle()，
 *      并订阅 Store 变化同步全部按钮的文案、aria-pressed 与高亮态。
 *   4. 不包含 ES Module 语法、不发起任何网络请求，可直接以 file:// 打开。
 * ========================================================================== */
(function (global) {
  'use strict';

  /* ----------------------------- 页面数据 ----------------------------- */

  var SPOTS = [
    {
      id: 'ronghuan-former-residence',
      name: '罗荣桓故居',
      category: '红色足迹',
      location: '荣桓镇',
      duration: '1.5 小时',
      tags: ['元帅故里', '红色旅游'],
      image: 'assets/images/home/home-luoronghuan.jpg',
      imageAlt: '罗荣桓故居的青瓦院落与故居门前景致',
      summary: '青瓦土墙的湘南院落里，走出共和国元帅。故居与纪念馆相映，一砖一瓦皆是红色记忆。',
      detail: '故居坐落在荣桓镇南湾村，保留着湘南农家院落格局：青瓦土墙、木格窗棂与堂屋旧物，静静诉说元帅的少年时光。毗邻的罗荣桓元帅纪念馆以史料与实物陈列，串起他从衡东走向井冈山、走向开国大典的革命足迹。',
      tip: '建议预留 1.5 小时，先参观故居再进纪念馆；团队出行可提前预约讲解。'
    },
    {
      id: 'mishui-wetland',
      name: '洣水国家湿地公园',
      category: '山水画廊',
      location: '洣水镇',
      duration: '2 小时',
      tags: ['百里画廊', '湿地观鸟'],
      image: 'assets/images/home/home-mishui.jpg',
      imageAlt: '洣水国家湿地公园蜿蜒的碧水、洲滩与田园',
      summary: '一江洣水蜿蜒百里，洲滩、白鹭与田园村落相映成趣，泛舟或骑行都能撞见画意。',
      detail: '洣水自南向北穿境而过，形成滩涂、沙洲、河漫滩与稻田交错的湿地画卷。春看油菜花海，夏赏荷塘碧浪，秋观白鹭翔集，冬候鸟掠过水面；沿江步道适合慢骑与散步，傍晚的金色江面尤其出片。',
      tip: '清晨或日落前 1 小时光线最佳；沿江风大，夏季记得防晒防蚊。'
    },
    {
      id: 'xiyan-cave',
      name: '锡岩仙洞',
      category: '溶洞奇观',
      location: '荣桓镇',
      duration: '1.5 小时',
      tags: ['溶洞奇观', '消暑探幽'],
      image: 'assets/images/home/home-xiyan.jpg',
      imageAlt: '锡岩仙洞内灯光映照下层层叠叠的钟乳石',
      summary: '洞中钟乳层叠、暗河潺潺，凉意扑面，是夏日探幽避暑的天然秘境。',
      detail: '洞内廊道曲折，石笋、石幔、石柱在灯光下千姿百态，暗河沿洞底缓缓流淌。相传古人曾在此炼丹修行，留下「锡岩仙洞」之名。洞中常年清凉，与洞外湘南暑气形成鲜明反差，适合安排在行程午后。',
      tip: '洞内湿滑凉意重，建议穿防滑鞋并备一件薄外套，拍照时关闭闪光灯。'
    },
    {
      id: 'sifangshan',
      name: '四方山',
      category: '竹海森林',
      location: '四方山林场',
      duration: '3 小时',
      tags: ['万亩竹海', '登高徒步'],
      image: 'assets/images/home/home-sifangshan.jpg',
      imageAlt: '四方山连绵起伏的竹海与山间步道',
      summary: '万亩竹海随山势铺展，登高可望洣水如带，春看新笋、夏听松风，四季皆宜。',
      detail: '四方山以连片楠竹与原始次生林著称，山间负氧离子充沛，石阶步道穿行竹荫之间。登临高处视野开阔，层叠山峦与远处田园尽收眼底；春季可看竹笋破土，秋日云淡风轻，是徒步与森呼吸的好去处。',
      tip: '登山约需 2~3 小时，请穿轻便徒步鞋并自带饮水；雨后山路湿滑，慢行。'
    }
  ];

  var DISHES = [
    {
      id: 'shiwan-cuidu',
      name: '石湾脆肚',
      town: '石湾镇',
      spice: 4,
      spiceLabel: '特辣',
      image: 'assets/images/home/home-cuidu.jpg',
      imageAlt: '石湾脆肚：黄贡椒与山茶油猛火快炒的脆嫩猪肚',
      summary: '猪肚切得薄而脆爽，猛火与黄贡椒同爆，入口脆响、辣香直冲眉梢。',
      detail: '石湾脆肚讲究「快、脆、鲜、辣」：新鲜猪肚去膜切薄片，猛火滚油下锅，佐以黄贡椒、姜蒜与农家山茶油，数十秒起锅。肚片卷曲爽脆、椒香裹身，配一碗热米饭最是过瘾。'
    },
    {
      id: 'xintang-xiaogurou',
      name: '新塘削骨肉',
      town: '新塘镇',
      spice: 3,
      spiceLabel: '中辣',
      image: 'assets/images/home/home-xiaogurou.jpg',
      imageAlt: '新塘削骨肉：带骨土猪肉与黄贡椒同炒的农家下饭菜',
      summary: '带骨土猪肉现削现炒，山茶油激出肉香，黄贡椒提鲜，鲜辣入味越嚼越香。',
      detail: '新塘削骨肉选用农家土猪带骨部位，现削成薄片，以农家山茶油下锅煸香，再入黄贡椒、蒜苗大火翻炒。肉片带筋带骨、越嚼越香，辣度适中却后劲十足，是衡东人餐桌上最实在的下饭硬菜。'
    }
  ];

  var TOGGLE_CONFIG = {
    attractions: { idle: '加入行程单', added: '已加入行程单', listName: '行程单' },
    dishes: { idle: '加入想吃清单', added: '已加入想吃清单', listName: '想吃清单' }
  };

  var spotMap = {};
  var dishMap = {};

  (function buildMaps() {
    var i;
    for (i = 0; i < SPOTS.length; i++) {
      spotMap[SPOTS[i].id] = SPOTS[i];
    }
    for (i = 0; i < DISHES.length; i++) {
      dishMap[DISHES[i].id] = DISHES[i];
    }
  })();

  /* ----------------------------- 内部状态 ----------------------------- */

  var initialized = false;
  var activeModal = null;

  /* ----------------------------- 工具函数 ----------------------------- */

  function fallbackEscapeHtml(value) {
    if (value === undefined || value === null) return '';
    return String(value).replace(/[&<>"']/g, function (ch) {
      if (ch === '&') return '&amp;';
      if (ch === '<') return '&lt;';
      if (ch === '>') return '&gt;';
      if (ch === '"') return '&quot;';
      return '&#39;';
    });
  }

  function getEscaper() {
    var modal = global.HengdongModal;
    if (modal && typeof modal.escapeHtml === 'function') {
      return modal.escapeHtml;
    }
    return fallbackEscapeHtml;
  }

  function showToast(message, type) {
    var ui = global.HengdongUI;
    if (ui && typeof ui.showToast === 'function') {
      ui.showToast(message, type);
    }
  }

  function toSpotPayload(spot) {
    return {
      id: spot.id,
      name: spot.name,
      category: spot.category,
      location: spot.location,
      duration: spot.duration
    };
  }

  function toDishPayload(dish) {
    return {
      id: dish.id,
      name: dish.name,
      town: dish.town,
      spice: dish.spice
    };
  }

  function itemName(type, id) {
    if (type === 'attractions') return spotMap[id] ? spotMap[id].name : '';
    return dishMap[id] ? dishMap[id].name : '';
  }

  /* ----------------------------- 按钮状态同步 ----------------------------- */

  function applyButtonState(btn, type, id, added) {
    var config = TOGGLE_CONFIG[type];
    if (!btn || !config) return;
    btn.textContent = added ? config.added : config.idle;
    btn.classList.toggle('is-added', added);
    btn.setAttribute('aria-pressed', added ? 'true' : 'false');
  }

  function updateModalButton() {
    if (!activeModal) return;
    var btn = document.getElementById('home-modal-trip');
    if (!btn) return;
    var store = global.HengdongStore;
    if (!store) return;
    applyButtonState(btn, activeModal.type, activeModal.id, store.has(activeModal.type, activeModal.id));
  }

  function syncButtons() {
    var store = global.HengdongStore;
    if (!store) return;

    var spotButtons = document.querySelectorAll('[data-spot-toggle]');
    for (var i = 0; i < spotButtons.length; i++) {
      var spotBtn = spotButtons[i];
      var spotId = spotBtn.getAttribute('data-spot-toggle');
      applyButtonState(spotBtn, 'attractions', spotId, store.has('attractions', spotId));
    }

    var dishButtons = document.querySelectorAll('[data-dish-toggle]');
    for (var j = 0; j < dishButtons.length; j++) {
      var dishBtn = dishButtons[j];
      var dishId = dishBtn.getAttribute('data-dish-toggle');
      applyButtonState(dishBtn, 'dishes', dishId, store.has('dishes', dishId));
    }

    updateModalButton();
  }

  /* ----------------------------- 加入 / 移出 ----------------------------- */

  function toggleItem(type, id) {
    var store = global.HengdongStore;
    if (!store) return;
    var item = type === 'attractions' ? spotMap[id] : dishMap[id];
    if (!item) return;

    var payload = type === 'attractions' ? toSpotPayload(item) : toDishPayload(item);
    var added = false;

    try {
      added = store.toggle(type, payload);
    } catch (err) {
      if (global.console && typeof global.console.error === 'function') {
        global.console.error('[home] 更新清单失败：', err);
      }
      return;
    }

    syncButtons();

    var config = TOGGLE_CONFIG[type];
    var verb = added ? '加入' : '移出';
    showToast('已将「' + item.name + '」' + verb + config.listName, added ? 'success' : 'info');
  }

  /* ----------------------------- 景点「速览」弹窗 ----------------------------- */

  function openSpotModal(id) {
    var spot = spotMap[id];
    if (!spot) return;
    var modal = global.HengdongModal;
    if (!modal || typeof modal.open !== 'function') return;

    var esc = getEscaper();
    var bodyHtml =
      '<p>' + esc(spot.summary) + '</p>' +
      '<h3>游玩亮点</h3>' +
      '<p>' + esc(spot.detail) + '</p>' +
      (spot.tip ? '<blockquote>' + esc(spot.tip) + '</blockquote>' : '') +
      '<p><a href="attractions.html">查看全部 8 处锦绣景点 →</a></p>';

    activeModal = { type: 'attractions', id: spot.id };

    modal.open({
      title: spot.name,
      subtitle: spot.location + ' · 建议游玩 ' + spot.duration,
      badge: spot.category,
      image: spot.image,
      imageAlt: spot.imageAlt,
      meta: [
        { label: '位置', value: spot.location },
        { label: '建议游玩', value: spot.duration },
        { label: '类型', value: spot.category }
      ],
      bodyHtml: bodyHtml,
      footerHtml:
        '<button type="button" class="btn btn-secondary" data-modal-close>关闭</button>' +
        '<button type="button" class="btn btn-primary trip-toggle" id="home-modal-trip">加入行程单</button>'
    });

    var modalBtn = document.getElementById('home-modal-trip');
    if (modalBtn) {
      modalBtn.addEventListener('click', function () {
        if (!activeModal) return;
        toggleItem(activeModal.type, activeModal.id);
        updateModalButton();
      });
      updateModalButton();
    }
  }

  /* ----------------------------- 事件委托 ----------------------------- */

  function onDocumentClick(event) {
    var target = event.target;
    if (!target || !target.closest) return;

    var detailBtn = target.closest('[data-spot-detail]');
    if (detailBtn) {
      event.preventDefault();
      openSpotModal(detailBtn.getAttribute('data-spot-detail'));
      return;
    }

    var spotBtn = target.closest('[data-spot-toggle]');
    if (spotBtn) {
      event.preventDefault();
      toggleItem('attractions', spotBtn.getAttribute('data-spot-toggle'));
      return;
    }

    var dishBtn = target.closest('[data-dish-toggle]');
    if (dishBtn) {
      event.preventDefault();
      toggleItem('dishes', dishBtn.getAttribute('data-dish-toggle'));
    }
  }

  /* ----------------------------- 初始化 ----------------------------- */

  function init() {
    if (initialized) return;
    initialized = true;

    document.addEventListener('click', onDocumentClick);

    var store = global.HengdongStore;
    if (store && typeof store.subscribe === 'function') {
      store.subscribe(function () {
        syncButtons();
      });
    }

    syncButtons();

    var ui = global.HengdongUI;
    if (ui && typeof ui.observeReveals === 'function') {
      ui.observeReveals();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
