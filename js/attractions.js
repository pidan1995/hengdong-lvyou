/* ==========================================================================
 * 寻味衡东 · 锦绣景点页面交互
 * --------------------------------------------------------------------------
 * 依赖（按约定顺序加载）：
 *   js/data/registry.js → js/store.js → js/modal.js → js/layout.js
 *   → js/data/attractions.js → 本文件
 * 功能：
 *   1. 主题胶囊筛选（全部 / 红色足迹 / 自然山水 / 古镇人文）
 *   2. 实时关键词搜索（名称、位置、标签、简介）+ 清除按钮
 *   3. 结果计数、筛选提示与无结果空状态（一键重置）
 *   4. 景点卡片渲染、查看详情弹窗与顺路土菜推荐
 *   5. 「加入行程单」卡片按钮与弹窗按钮通过 HengdongStore 实时双向同步
 * 兼容性：纯原生脚本，无模块语法、无网络请求，可直接以 file:// 打开。
 * ========================================================================== */
(function (global) {
  'use strict';

  var CATEGORY_ALL = '全部';
  var CATEGORY_RED = '红色足迹';
  var CATEGORY_NATURE = '自然山水';
  var CATEGORY_ANCIENT = '古镇人文';

  var ESCAPE_MAP = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  };

  var ICON_PIN =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<path d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11z"></path>' +
    '<circle cx="12" cy="10" r="2.5"></circle></svg>';

  var ICON_CLOCK =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<circle cx="12" cy="12" r="8.5"></circle><path d="M12 7.5V12l3 2"></path></svg>';

  var ICON_TICKET =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<rect x="3.5" y="6.5" width="17" height="11" rx="2"></rect>' +
    '<path d="M9 6.5v11M13 10h4M13 14h4"></path></svg>';

  var ICON_SEASON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<circle cx="12" cy="12" r="4"></circle>' +
    '<path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6"></path></svg>';

  var ICON_EMPTY =
    '<svg class="empty-state__icon" viewBox="0 0 64 64" fill="none" stroke="currentColor" ' +
    'stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<circle cx="28" cy="28" r="16"></circle><path d="M40.5 40.5 53 53"></path>' +
    '<path d="M21 28c2.4-3.4 4.8-3.4 7 0s4.6 3.4 7 0"></path></svg>';

  var state = {
    category: CATEGORY_ALL,
    query: ''
  };

  var spots = [];
  var dom = {
    grid: null,
    pills: null,
    input: null,
    clear: null,
    count: null,
    hint: null
  };

  var modalSpotId = null;

  /* ----------------------------- 基础工具 ----------------------------- */

  function escapeHtml(value) {
    if (value === undefined || value === null) return '';
    return String(value).replace(/[&<>"']/g, function (ch) {
      return ESCAPE_MAP[ch];
    });
  }

  function normalizeText(value) {
    if (value === undefined || value === null) return '';
    return String(value).replace(/\s+/g, ' ').trim().toLowerCase();
  }

  function pad2(num) {
    return num < 10 ? '0' + num : String(num);
  }

  function getStore() {
    return global.HengdongStore || null;
  }

  function isAdded(id) {
    var store = getStore();
    if (!store || typeof store.has !== 'function') return false;
    return store.has('attractions', id);
  }

  function findSpot(id) {
    var target = String(id === undefined || id === null ? '' : id);
    for (var i = 0; i < spots.length; i++) {
      if (String(spots[i].id) === target) return spots[i];
    }
    return null;
  }

  /* ----------------------------- 筛选与搜索 ----------------------------- */

  function buildHaystack(spot) {
    var tags = Array.isArray(spot.tags) ? spot.tags.join(' ') : '';
    return normalizeText([spot.name, spot.location, spot.summary, tags].join(' '));
  }

  function getFilteredSpots() {
    var tokens = state.query ? state.query.split(' ').filter(Boolean) : [];

    var list = [];
    for (var i = 0; i < spots.length; i++) {
      var spot = spots[i];
      if (state.category !== CATEGORY_ALL && spot.category !== state.category) continue;

      if (tokens.length) {
        var haystack = buildHaystack(spot);
        var matched = true;
        for (var t = 0; t < tokens.length; t++) {
          if (haystack.indexOf(tokens[t]) === -1) {
            matched = false;
            break;
          }
        }
        if (!matched) continue;
      }

      list.push(spot);
    }
    return list;
  }

  function updateFilterCounts() {
    var counters = document.querySelectorAll('[data-filter-count]');
    for (var i = 0; i < counters.length; i++) {
      var key = counters[i].getAttribute('data-filter-count');
      var count = 0;
      if (key === CATEGORY_ALL) {
        count = spots.length;
      } else {
        for (var j = 0; j < spots.length; j++) {
          if (spots[j].category === key) count += 1;
        }
      }
      counters[i].textContent = String(count);
    }
  }

  function syncPills() {
    if (!dom.pills) return;
    var pills = dom.pills.querySelectorAll('[data-filter]');
    for (var i = 0; i < pills.length; i++) {
      var pill = pills[i];
      var active = pill.getAttribute('data-filter') === state.category;
      pill.classList.toggle('is-active', active);
      pill.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  }

  function syncHint() {
    if (!dom.hint) return;
    var parts = [];
    if (state.category !== CATEGORY_ALL) parts.push('主题「' + state.category + '」');
    if (state.query) parts.push('关键词「' + state.query + '」');
    dom.hint.textContent = parts.length
      ? '当前筛选：' + parts.join(' · ')
      : '当前展示全部主题，点击卡片可查看图文详情';
  }

  /* ----------------------------- 卡片与空状态 ----------------------------- */

  function badgeClassFor(category) {
    if (category === CATEGORY_NATURE) return 'travel-card__badge travel-card__badge--jade';
    if (category === CATEGORY_ANCIENT) return 'travel-card__badge travel-card__badge--gold';
    return 'travel-card__badge';
  }

  function tagClassFor(category) {
    if (category === CATEGORY_NATURE) return 'tag-jade';
    if (category === CATEGORY_ANCIENT) return 'tag-gold';
    return 'tag-red';
  }

  function factHtml(icon, label, value) {
    if (!value) return '';
    return (
      '<li class="spot-card__fact">' + icon +
        '<span class="spot-card__fact-label">' + escapeHtml(label) + '</span>' +
        '<span class="spot-card__fact-value">' + escapeHtml(value) + '</span>' +
      '</li>'
    );
  }

  function cardHtml(spot, index) {
    var tags = Array.isArray(spot.tags) ? spot.tags : [];
    var tagClass = tagClassFor(spot.category);
    var tagsHtml = '';
    for (var i = 0; i < tags.length; i++) {
      tagsHtml += '<span class="tag ' + tagClass + '">' + escapeHtml(tags[i]) + '</span>';
    }

    var added = isAdded(spot.id);
    var delay = (index % 3) * 70;

    return (
      '<article class="travel-card spot-card reveal" data-spot-id="' + escapeHtml(spot.id) + '" ' +
        'data-category="' + escapeHtml(spot.category) + '" style="--reveal-delay:' + delay + 'ms">' +
        '<div class="travel-card__media">' +
          '<img src="' + escapeHtml(spot.image) + '" alt="' + escapeHtml(spot.imageAlt || spot.name) + '" ' +
            'width="1344" height="756" loading="lazy" decoding="async">' +
          '<span class="' + badgeClassFor(spot.category) + '">' + escapeHtml(spot.category) + '</span>' +
          '<span class="travel-card__corner" aria-hidden="true">' + pad2(index + 1) + '</span>' +
        '</div>' +
        '<div class="travel-card__body">' +
          '<h3 class="travel-card__title">' + escapeHtml(spot.name) + '</h3>' +
          '<p class="travel-card__desc">' + escapeHtml(spot.summary) + '</p>' +
          (tagsHtml ? '<div class="travel-card__tags">' + tagsHtml + '</div>' : '') +
          '<ul class="spot-card__facts">' +
            factHtml(ICON_CLOCK, '时长', spot.duration) +
            factHtml(ICON_TICKET, '门票', spot.ticket) +
            factHtml(ICON_SEASON, '季节', spot.bestSeason) +
          '</ul>' +
          '<div class="travel-card__footer">' +
            '<span class="travel-card__meta">' + ICON_PIN + escapeHtml(spot.location) + '</span>' +
            '<div class="travel-card__actions">' +
              '<button type="button" class="btn btn-secondary btn-sm" data-detail="' + escapeHtml(spot.id) + '">查看详情</button>' +
              '<button type="button" class="btn btn-primary btn-sm trip-toggle' + (added ? ' is-added' : '') + '" ' +
                'data-trip-toggle="' + escapeHtml(spot.id) + '" aria-pressed="' + (added ? 'true' : 'false') + '">' +
                (added ? '已加入行程单' : '加入行程单') +
              '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  function emptyHtml() {
    var desc = '';
    if (state.query) {
      desc = '没有找到与「<span class="empty-state__query">' + escapeHtml(state.query) + '</span>」相关的景点，换个关键词或重置筛选试试。';
    } else if (state.category !== CATEGORY_ALL) {
      desc = '「' + escapeHtml(state.category) + '」主题下暂时没有匹配内容，点击下方按钮查看全部景点。';
    } else {
      desc = '暂时没有可展示的景点数据，稍后再来看看吧。';
    }

    return (
      '<div class="empty-state reveal">' +
        ICON_EMPTY +
        '<p class="empty-state__title">没有找到匹配的景点</p>' +
        '<p class="empty-state__text">' + desc + '</p>' +
        '<button type="button" class="btn btn-secondary" data-reset-filters>一键重置筛选</button>' +
      '</div>'
    );
  }

  /* ----------------------------- 行程单同步 ----------------------------- */

  function syncToggleButtons() {
    var buttons = document.querySelectorAll('.spot-card [data-trip-toggle]');
    for (var i = 0; i < buttons.length; i++) {
      var btn = buttons[i];
      var id = btn.getAttribute('data-trip-toggle');
      var added = isAdded(id);
      btn.classList.toggle('is-added', added);
      btn.setAttribute('aria-pressed', added ? 'true' : 'false');
      btn.textContent = added ? '已加入行程单' : '加入行程单';
    }
    syncModalToggle();
  }

  function syncModalToggle() {
    var btn = document.getElementById('attraction-modal-toggle');
    if (!btn || !modalSpotId) return;
    var added = isAdded(modalSpotId);
    btn.classList.toggle('is-added', added);
    btn.setAttribute('aria-pressed', added ? 'true' : 'false');
    btn.textContent = added ? '移出行程单' : '加入行程单';
  }

  function toggleSpot(id) {
    var spot = findSpot(id);
    var store = getStore();
    if (!spot || !store || typeof store.toggle !== 'function') return;

    var added = store.toggle('attractions', {
      id: spot.id,
      name: spot.name,
      category: spot.category,
      location: spot.location,
      duration: spot.duration
    });

    // 订阅回调已会同步；此处再刷新一次，避免极端环境下订阅未触发导致态不同步
    syncToggleButtons();

    if (global.HengdongUI && typeof global.HengdongUI.showToast === 'function') {
      if (added) {
        global.HengdongUI.showToast('已加入行程单：' + spot.name, 'success');
      } else {
        global.HengdongUI.showToast('已移出行程单：' + spot.name, 'info');
      }
    }
  }

  /* ----------------------------- 详情弹窗 ----------------------------- */

  function buildModalBody(spot) {
    var html = '';
    var lead = spot.summary ? '<p class="attraction-detail__lead">' + escapeHtml(spot.summary) + '</p>' : '';
    html += lead;

    if (spot.detail) {
      var paragraphs = String(spot.detail).split(/\n+/);
      for (var i = 0; i < paragraphs.length; i++) {
        var text = paragraphs[i].trim();
        if (text) html += '<p>' + escapeHtml(text) + '</p>';
      }
    }

    if (Array.isArray(spot.highlights) && spot.highlights.length) {
      var items = '';
      for (var h = 0; h < spot.highlights.length; h++) {
        items += '<li>' + escapeHtml(spot.highlights[h]) + '</li>';
      }
      html += '<h3>游玩亮点</h3><ul class="attraction-highlights">' + items + '</ul>';
    }

    if (Array.isArray(spot.nearFood) && spot.nearFood.length) {
      var foodItems = '';
      for (var f = 0; f < spot.nearFood.length; f++) {
        var food = spot.nearFood[f];
        if (!food) continue;
        if (typeof food === 'string') {
          foodItems +=
            '<li class="attraction-food__item">' +
              '<p class="attraction-food__name">' + escapeHtml(food) + '</p>' +
            '</li>';
          continue;
        }
        foodItems +=
          '<li class="attraction-food__item">' +
            '<div class="attraction-food__head">' +
              '<strong class="attraction-food__name">' + escapeHtml(food.name) + '</strong>' +
              (food.town ? '<span class="attraction-food__town">' + escapeHtml(food.town) + '</span>' : '') +
            '</div>' +
            (food.note ? '<p class="attraction-food__note">' + escapeHtml(food.note) + '</p>' : '') +
          '</li>';
      }
      html += '<h3>顺路土菜推荐</h3><ul class="attraction-food__list">' + foodItems + '</ul>';
    }

    return html;
  }

  function openDetail(id) {
    var spot = findSpot(id);
    var modal = global.HengdongModal;
    if (!spot || !modal || typeof modal.open !== 'function') return;

    modalSpotId = spot.id;
    var added = isAdded(spot.id);

    var meta = [
      { label: '位置', value: spot.location },
      { label: '建议时长', value: spot.duration },
      { label: '门票参考', value: spot.ticket },
      { label: '最佳季节', value: spot.bestSeason }
    ];

    var footerHtml =
      '<button type="button" class="btn btn-secondary" data-modal-close>关闭</button>' +
      '<button type="button" class="btn btn-primary trip-toggle attraction-modal__toggle' + (added ? ' is-added' : '') + '" ' +
        'id="attraction-modal-toggle" aria-pressed="' + (added ? 'true' : 'false') + '">' +
        (added ? '移出行程单' : '加入行程单') +
      '</button>';

    modal.open({
      title: spot.name,
      subtitle: spot.category + ' · ' + spot.location + ' · 建议游玩 ' + spot.duration,
      badge: spot.category,
      image: spot.image,
      imageAlt: spot.imageAlt || spot.name,
      meta: meta,
      bodyHtml: buildModalBody(spot),
      footerHtml: footerHtml
    });

    var toggleBtn = document.getElementById('attraction-modal-toggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        toggleSpot(spot.id);
      });
    }
  }

  /* ----------------------------- 渲染与事件 ----------------------------- */

  function render() {
    var list = getFilteredSpots();

    if (dom.count) dom.count.textContent = String(list.length);
    syncHint();

    if (dom.grid) {
      if (!list.length) {
        dom.grid.innerHTML = emptyHtml();
      } else {
        var html = '';
        for (var i = 0; i < list.length; i++) {
          html += cardHtml(list[i], i);
        }
        dom.grid.innerHTML = html;
      }

      if (global.HengdongUI && typeof global.HengdongUI.observeReveals === 'function') {
        global.HengdongUI.observeReveals(dom.grid);
      }
    }

    syncToggleButtons();
  }

  function clearSearch() {
    if (dom.input) dom.input.value = '';
    if (dom.clear) dom.clear.hidden = true;
    state.query = '';
    render();
    focusQuietly(dom.input);
  }

  function resetFilters() {
    state.category = CATEGORY_ALL;
    state.query = '';
    if (dom.input) dom.input.value = '';
    if (dom.clear) dom.clear.hidden = true;
    syncPills();
    render();
  }

  function focusQuietly(el) {
    if (!el || typeof el.focus !== 'function') return;
    try {
      el.focus({ preventScroll: true });
    } catch (err) {
      el.focus();
    }
  }

  function handlePillClick(event) {
    var target = event.target;
    if (!target || !target.closest) return;
    var pill = target.closest('[data-filter]');
    if (!pill) return;

    var next = pill.getAttribute('data-filter');
    if (!next) return;
    state.category = next;
    syncPills();
    render();
  }

  function handleGridClick(event) {
    var target = event.target;
    if (!target || !target.closest) return;

    var detailBtn = target.closest('[data-detail]');
    if (detailBtn) {
      openDetail(detailBtn.getAttribute('data-detail'));
      return;
    }

    var toggleBtn = target.closest('[data-trip-toggle]');
    if (toggleBtn) {
      toggleSpot(toggleBtn.getAttribute('data-trip-toggle'));
      return;
    }

    var resetBtn = target.closest('[data-reset-filters]');
    if (resetBtn) {
      resetFilters();
    }
  }

  function handleSearchInput() {
    if (!dom.input) return;
    state.query = normalizeText(dom.input.value);
    if (dom.clear) dom.clear.hidden = dom.input.value.length === 0;
    render();
  }

  function bindEvents() {
    if (dom.pills) dom.pills.addEventListener('click', handlePillClick);
    if (dom.grid) dom.grid.addEventListener('click', handleGridClick);

    if (dom.input) {
      dom.input.addEventListener('input', handleSearchInput);
    }

    if (dom.clear) {
      dom.clear.addEventListener('click', clearSearch);
    }

    var store = getStore();
    if (store && typeof store.subscribe === 'function') {
      store.subscribe(function () {
        syncToggleButtons();
      });
    }
  }

  function init() {
    if (global.__hengdongAttractionsInitialized) return;
    global.__hengdongAttractionsInitialized = true;

    dom.grid = document.querySelector('[data-attractions-grid]');
    dom.pills = document.querySelector('.attractions-explorer .filter-pills');
    dom.input = document.querySelector('[data-search-input]');
    dom.clear = document.querySelector('[data-search-clear]');
    dom.count = document.querySelector('[data-result-count]');
    dom.hint = document.querySelector('[data-filter-hint]');

    var data = global.HENGDONG_DATA;
    spots = data && Array.isArray(data.attractions) ? data.attractions.slice() : [];

    updateFilterCounts();
    syncPills();
    bindEvents();
    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
