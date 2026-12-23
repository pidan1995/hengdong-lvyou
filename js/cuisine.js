/* ==========================================================================
 * 寻味衡东 · 衡东土菜页面交互（cuisine.html 专用）
 * --------------------------------------------------------------------------
 * 负责：
 *   1. 渲染衡东必吃名菜图鉴（8 道经典土菜）；
 *   2. 类别筛选 / 辣度筛选 / 关键词搜索 / 乡镇筛选联动；
 *   3. 「品鉴典故」详情弹窗（HengdongModal）；
 *   4. 「加入想吃清单」与全局行程单实时同步（HengdongStore）；
 *   5. 渲染后调用 HengdongUI.observeReveals() 触发渐入动画。
 * 兼容性：纯原生脚本，无模块语法、无网络请求，可直接以 file:// 打开。
 * ========================================================================== */
(function (global) {
  'use strict';

  /* ----------------------------- 常量与工具 ----------------------------- */

  var CATEGORY_ALL = 'all';
  var SPICE_ALL = 'all';

  var SPICE_RULES = {
    all: null,
    mild: [0, 2],
    medium: [3, 3],
    hot: [4, 5]
  };

  var SPICE_WORDS = {
    0: '不辣',
    1: '微辣',
    2: '小辣',
    3: '中辣',
    4: '特辣',
    5: '衡东爆辣'
  };

  var ESCAPE_MAP = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  };

  var ICON_PIN =
    '<svg class="dish-town-tag__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z"></path>' +
    '<circle cx="12" cy="10" r="2.5"></circle></svg>';

  function escapeHtml(value) {
    if (value === undefined || value === null) return '';
    return String(value).replace(/[&<>"']/g, function (ch) {
      return ESCAPE_MAP[ch];
    });
  }

  function prefersReducedMotion() {
    return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function normalizeSpice(value) {
    var num = Number(value);
    if (!isFinite(num)) return 0;
    num = Math.round(num);
    if (num < 0) return 0;
    if (num > 5) return 5;
    return num;
  }

  /* ----------------------------- 模块状态 ----------------------------- */

  var allDishes = [];
  var dishIndex = {};
  var store = null;

  var state = {
    category: CATEGORY_ALL,
    spice: SPICE_ALL,
    query: '',
    town: ''
  };

  var gridEl = null;
  var countEl = null;
  var searchInput = null;
  var searchClearBtn = null;
  var townNoteEl = null;
  var townNoteNameEl = null;

  var initialized = false;

  /* ----------------------------- 数据访问 ----------------------------- */

  function loadDishes() {
    var source = global.HENGDONG_DATA && Array.isArray(global.HENGDONG_DATA.dishes)
      ? global.HENGDONG_DATA.dishes
      : [];
    allDishes = source.slice();
    dishIndex = {};
    for (var i = 0; i < allDishes.length; i++) {
      var dish = allDishes[i];
      if (dish && dish.id) dishIndex[dish.id] = dish;
    }
  }

  function findDish(id) {
    if (!id) return null;
    return Object.prototype.hasOwnProperty.call(dishIndex, id) ? dishIndex[id] : null;
  }

  function getFilteredDishes() {
    var query = state.query.trim().toLowerCase();
    var range = SPICE_RULES[state.spice] || null;

    var result = [];
    for (var i = 0; i < allDishes.length; i++) {
      var dish = allDishes[i];
      if (!dish) continue;

      if (state.town && dish.town !== state.town) continue;
      if (state.category !== CATEGORY_ALL && dish.category !== state.category) continue;

      if (range) {
        var level = normalizeSpice(dish.spice);
        if (level < range[0] || level > range[1]) continue;
      }

      if (query) {
        var haystack = [
          dish.name,
          dish.town,
          dish.category,
          dish.summary,
          dish.story,
          dish.howToEat,
          Array.isArray(dish.tags) ? dish.tags.join(' ') : '',
          Array.isArray(dish.ingredients) ? dish.ingredients.join(' ') : ''
        ].join(' ').toLowerCase();
        if (haystack.indexOf(query) === -1) continue;
      }

      result.push(dish);
    }
    return result;
  }

  /* ----------------------------- 模板片段 ----------------------------- */

  function spiceMeterHtml(level) {
    var safeLevel = normalizeSpice(level);
    var word = SPICE_WORDS[safeLevel] || '不辣';
    var bars = '';
    for (var i = 0; i < 5; i++) {
      bars += '<span class="spice-meter__level"></span>';
    }
    return (
      '<span class="spice-meter spice-meter--sm" data-level="' + safeLevel + '" role="img" ' +
        'aria-label="辣度 ' + safeLevel + ' 级，共 5 级：' + escapeHtml(word) + '">' +
        bars +
        '<span class="spice-meter__text">' + escapeHtml(word) + '</span>' +
      '</span>'
    );
  }

  function isDishInTrip(id) {
    if (!store || typeof store.has !== 'function') return false;
    try {
      return !!store.has('dishes', id);
    } catch (err) {
      return false;
    }
  }

  function cardHtml(dish, index) {
    var esc = escapeHtml;
    var tags = Array.isArray(dish.tags) ? dish.tags : [];
    var added = isDishInTrip(dish.id);
    var townActive = state.town === dish.town;

    var tagsHtml = '';
    if (tags.length) {
      var tagParts = [];
      for (var i = 0; i < tags.length; i++) {
        tagParts.push('<span class="tag">' + esc(tags[i]) + '</span>');
      }
      tagsHtml = '<div class="travel-card__tags">' + tagParts.join('') + '</div>';
    }

    return (
      '<article class="travel-card dish-card reveal" style="--reveal-delay:' + ((index % 4) * 70) + 'ms">' +
        '<div class="travel-card__media">' +
          '<img src="' + esc(dish.image) + '" alt="' + esc(dish.imageAlt || dish.name) + '" loading="lazy">' +
          '<span class="travel-card__badge travel-card__badge--gold">' + esc(dish.category) + '</span>' +
        '</div>' +
        '<div class="travel-card__body">' +
          '<h3 class="travel-card__title">' + esc(dish.name) + '</h3>' +
          '<div class="dish-card__meta-row">' +
            '<button type="button" class="tag-gold dish-town-tag' + (townActive ? ' is-active' : '') + '" ' +
              'data-town-filter="' + esc(dish.town) + '" aria-pressed="' + (townActive ? 'true' : 'false') + '" ' +
              'aria-label="筛选' + esc(dish.town) + '的招牌名菜">' +
              ICON_PIN + '<span>' + esc(dish.town) + '</span>' +
            '</button>' +
            spiceMeterHtml(dish.spice) +
          '</div>' +
          '<p class="travel-card__desc">' + esc(dish.summary) + '</p>' +
          tagsHtml +
          '<div class="travel-card__footer dish-card__footer">' +
            '<div class="travel-card__actions dish-card__actions">' +
              '<button type="button" class="btn btn-secondary btn-sm btn-block" data-dish-detail="' + esc(dish.id) + '">品鉴典故</button>' +
              '<button type="button" class="btn btn-primary btn-sm btn-block trip-toggle dish-trip-toggle' + (added ? ' is-added' : '') + '" ' +
                'data-dish-toggle="' + esc(dish.id) + '" aria-pressed="' + (added ? 'true' : 'false') + '">' +
                (added ? '已加入清单' : '加入想吃清单') +
              '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  function emptyStateHtml() {
    return (
      '<div class="empty-state">' +
        '<p class="empty-state__title">暂时没有符合条件的衡东土菜</p>' +
        '<p class="empty-state__text">换个辣度、类别或关键词试试，也可以回到全部名菜。</p>' +
        '<button type="button" class="btn btn-secondary btn-sm empty-state__action" data-reset-filters>重置筛选</button>' +
      '</div>'
    );
  }

  /* ----------------------------- 渲染与状态同步 ----------------------------- */

  function renderDishes() {
    if (!gridEl) return;

    var list = getFilteredDishes();
    if (!list.length) {
      gridEl.innerHTML = emptyStateHtml();
    } else {
      var html = '';
      for (var i = 0; i < list.length; i++) {
        html += cardHtml(list[i], i);
      }
      gridEl.innerHTML = html;
    }

    if (countEl) countEl.textContent = String(list.length);

    if (global.HengdongUI && typeof global.HengdongUI.observeReveals === 'function') {
      global.HengdongUI.observeReveals(gridEl);
    }
  }

  function updateFilterUI() {
    var i;
    var categoryPills = document.querySelectorAll('[data-category]');
    for (i = 0; i < categoryPills.length; i++) {
      var pill = categoryPills[i];
      var isActiveCategory = pill.getAttribute('data-category') === state.category;
      pill.classList.toggle('is-active', isActiveCategory);
      pill.setAttribute('aria-pressed', isActiveCategory ? 'true' : 'false');
    }

    var spicePills = document.querySelectorAll('[data-spice]');
    for (i = 0; i < spicePills.length; i++) {
      var spicePill = spicePills[i];
      var isActiveSpice = spicePill.getAttribute('data-spice') === state.spice;
      spicePill.classList.toggle('is-active', isActiveSpice);
      spicePill.setAttribute('aria-pressed', isActiveSpice ? 'true' : 'false');
    }

    var townButtons = document.querySelectorAll('[data-town-filter]');
    for (i = 0; i < townButtons.length; i++) {
      var townBtn = townButtons[i];
      var isActiveTown = !!state.town && townBtn.getAttribute('data-town-filter') === state.town;
      townBtn.classList.toggle('is-active', isActiveTown);
      townBtn.setAttribute('aria-pressed', isActiveTown ? 'true' : 'false');
      var townCard = townBtn.closest ? townBtn.closest('.town-card') : null;
      if (townCard) townCard.classList.toggle('is-active', isActiveTown);
    }

    if (townNoteEl) {
      townNoteEl.hidden = !state.town;
    }
    if (townNoteNameEl) {
      townNoteNameEl.textContent = state.town || '';
    }
  }

  function updateSearchClear() {
    if (!searchClearBtn || !searchInput) return;
    searchClearBtn.hidden = searchInput.value.length === 0;
  }

  function syncToggleButtons() {
    var buttons = document.querySelectorAll('[data-dish-toggle]');
    for (var i = 0; i < buttons.length; i++) {
      var btn = buttons[i];
      var id = btn.getAttribute('data-dish-toggle');
      var added = isDishInTrip(id);
      btn.classList.toggle('is-added', added);
      btn.setAttribute('aria-pressed', added ? 'true' : 'false');
      btn.textContent = added ? '已加入清单' : '加入想吃清单';
    }
  }

  /* ----------------------------- 筛选动作 ----------------------------- */

  function setCategory(category) {
    state.category = category || CATEGORY_ALL;
    state.town = '';
    updateFilterUI();
    renderDishes();
  }

  function setSpice(spiceKey) {
    state.spice = SPICE_RULES[spiceKey] ? spiceKey : SPICE_ALL;
    state.town = '';
    updateFilterUI();
    renderDishes();
  }

  function setTown(town, source, shouldScroll) {
    state.town = town || '';
    updateFilterUI();
    renderDishes();

    if (shouldScroll && state.town) {
      scrollToDishesSection();
    }
    if (source === 'user' && state.town && global.HengdongUI && typeof global.HengdongUI.showToast === 'function') {
      global.HengdongUI.showToast('已筛出「' + state.town + '」的招牌名菜', 'success');
    }
  }

  function applyTownFilter(town, trigger) {
    if (!town) return;
    state.category = CATEGORY_ALL;
    state.spice = SPICE_ALL;
    state.query = '';
    if (searchInput) searchInput.value = '';
    updateSearchClear();

    var fromTownMap = !!(trigger && trigger.closest && trigger.closest('.town-map'));
    setTown(town, 'user', fromTownMap);
  }

  function clearTown() {
    if (!state.town) return;
    state.town = '';
    updateFilterUI();
    renderDishes();
  }

  function resetAllFilters() {
    state.category = CATEGORY_ALL;
    state.spice = SPICE_ALL;
    state.query = '';
    state.town = '';
    if (searchInput) searchInput.value = '';
    updateSearchClear();
    updateFilterUI();
    renderDishes();
  }

  function scrollToDishesSection() {
    var section = document.getElementById('dishes');
    if (!section || typeof section.scrollIntoView !== 'function') return;
    try {
      section.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'start'
      });
    } catch (err) {
      section.scrollIntoView();
    }
  }

  /* ----------------------------- 品鉴典故弹窗 ----------------------------- */

  function buildDishModalOptions(dish) {
    var esc = escapeHtml;
    var added = isDishInTrip(dish.id);
    var level = normalizeSpice(dish.spice);
    var spiceWord = SPICE_WORDS[level] || '不辣';

    var ingredientItems = '';
    if (Array.isArray(dish.ingredients)) {
      for (var i = 0; i < dish.ingredients.length; i++) {
        ingredientItems += '<li>' + esc(dish.ingredients[i]) + '</li>';
      }
    }

    var bodyHtml =
      '<h3>典故来源</h3>' +
      '<p>' + esc(dish.story) + '</p>' +
      '<h3>核心食材</h3>' +
      '<ul class="dish-ingredient-list">' + ingredientItems + '</ul>' +
      '<h3>地道吃法建议</h3>' +
      '<p>' + esc(dish.howToEat) + '</p>' +
      '<h3>风味笔记</h3>' +
      '<p>' + esc(dish.detail) + '</p>';

    var footerHtml =
      '<button type="button" class="btn btn-secondary" data-modal-close>关闭</button>' +
      '<button type="button" class="btn btn-primary trip-toggle' + (added ? ' is-added' : '') + '" ' +
        'id="modal-dish-toggle" data-dish-toggle="' + esc(dish.id) + '" aria-pressed="' + (added ? 'true' : 'false') + '">' +
        (added ? '已加入清单' : '加入想吃清单') +
      '</button>';

    return {
      title: dish.name,
      subtitle: dish.town + ' · ' + dish.category,
      badge: '品鉴典故',
      image: dish.image,
      imageAlt: dish.imageAlt || dish.name,
      meta: [
        { label: '发源乡镇', value: dish.town },
        { label: '菜品类别', value: dish.category },
        { label: '辣度等级', value: level + ' 级 · ' + spiceWord },
        { label: '风味关键词', value: Array.isArray(dish.tags) ? dish.tags.join(' / ') : '' }
      ],
      bodyHtml: bodyHtml,
      footerHtml: footerHtml
    };
  }

  function openDishModal(id) {
    var dish = findDish(id);
    if (!dish) return;
    if (!global.HengdongModal || typeof global.HengdongModal.open !== 'function') return;
    global.HengdongModal.open(buildDishModalOptions(dish));
  }

  /* ----------------------------- 想吃清单 ----------------------------- */

  function toggleDishTrip(id) {
    var dish = findDish(id);
    if (!dish || !store || typeof store.toggle !== 'function') return;

    var added;
    try {
      added = store.toggle('dishes', {
        id: dish.id,
        name: dish.name,
        town: dish.town,
        spice: normalizeSpice(dish.spice)
      });
    } catch (err) {
      return;
    }

    syncToggleButtons();

    if (global.HengdongUI && typeof global.HengdongUI.showToast === 'function') {
      if (added) {
        global.HengdongUI.showToast('已加入想吃清单：' + dish.name, 'success');
      } else {
        global.HengdongUI.showToast('已从想吃清单移除：' + dish.name, 'info');
      }
    }
  }

  /* ----------------------------- 事件绑定 ----------------------------- */

  function onDocumentClick(event) {
    var target = event.target;
    if (!target) return;
    if (target.nodeType !== 1) target = target.parentElement;
    if (!target || typeof target.closest !== 'function') return;

    var categoryBtn = target.closest('[data-category]');
    if (categoryBtn) {
      event.preventDefault();
      setCategory(categoryBtn.getAttribute('data-category'));
      return;
    }

    var spiceBtn = target.closest('[data-spice]');
    if (spiceBtn) {
      event.preventDefault();
      setSpice(spiceBtn.getAttribute('data-spice'));
      return;
    }

    var townBtn = target.closest('[data-town-filter]');
    if (townBtn) {
      event.preventDefault();
      applyTownFilter(townBtn.getAttribute('data-town-filter'), townBtn);
      return;
    }

    var townClearBtn = target.closest('[data-town-clear]');
    if (townClearBtn) {
      event.preventDefault();
      clearTown();
      return;
    }

    var detailBtn = target.closest('[data-dish-detail]');
    if (detailBtn) {
      event.preventDefault();
      openDishModal(detailBtn.getAttribute('data-dish-detail'));
      return;
    }

    var toggleBtn = target.closest('[data-dish-toggle]');
    if (toggleBtn) {
      event.preventDefault();
      toggleDishTrip(toggleBtn.getAttribute('data-dish-toggle'));
      return;
    }

    var resetBtn = target.closest('[data-reset-filters]');
    if (resetBtn) {
      event.preventDefault();
      resetAllFilters();
      return;
    }

    var clearBtn = target.closest('[data-search-clear]');
    if (clearBtn) {
      event.preventDefault();
      if (searchInput) {
        searchInput.value = '';
        state.query = '';
        updateSearchClear();
        updateFilterUI();
        renderDishes();
        try {
          searchInput.focus({ preventScroll: true });
        } catch (err) {
          searchInput.focus();
        }
      }
    }
  }

  function onSearchInput() {
    if (!searchInput) return;
    state.query = searchInput.value;
    if (state.town && state.query.trim() !== '') {
      state.town = '';
    }
    updateSearchClear();
    updateFilterUI();
    renderDishes();
  }

  function bindEvents() {
    document.addEventListener('click', onDocumentClick);

    if (searchInput) {
      searchInput.addEventListener('input', onSearchInput);
      searchInput.addEventListener('search', onSearchInput);
    }

    if (store && typeof store.subscribe === 'function') {
      store.subscribe(function () {
        syncToggleButtons();
      });
    }
  }

  /* ----------------------------- 初始化 ----------------------------- */

  function init() {
    if (initialized) return;
    initialized = true;

    loadDishes();

    store = global.HengdongStore || null;
    gridEl = document.getElementById('dish-grid');
    countEl = document.querySelector('[data-result-count]');
    searchInput = document.querySelector('[data-search-input]');
    searchClearBtn = document.querySelector('[data-search-clear]');
    townNoteEl = document.querySelector('[data-town-note]');
    townNoteNameEl = document.querySelector('[data-town-note-name]');

    if (!gridEl) return;

    bindEvents();
    updateSearchClear();
    updateFilterUI();
    renderDishes();
    syncToggleButtons();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
