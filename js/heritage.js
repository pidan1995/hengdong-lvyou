/* ==========================================================================
 * 寻味衡东 · 非遗民俗与人文历史页面交互（heritage.html 专属）
 * --------------------------------------------------------------------------
 * 负责：
 *   1. 渲染非遗展陈卡片并支持按类别筛选（全部 / 传统戏剧 / 传统技艺 / 传统美术）；
 *   2. 点击「深入了解」调用 HengdongModal.open() 展示历史渊源、艺术特征与体验方式；
 *   3. 渲染「衡东简史 · 千年洣水时间轴」；
 *   4. 动态渲染后调用 HengdongUI.observeReveals()，保证渐入动画生效。
 *
 * 依赖顺序：registry.js → store.js → modal.js → layout.js → data/heritage.js → heritage.js
 * 兼容性：纯原生脚本，无模块语法、无网络请求，可直接以 file:// 打开。
 * ========================================================================== */
(function (global) {
  'use strict';

  var ESCAPE_MAP = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  };

  var ALLOWED_FILTERS = ['all', '传统戏剧', '传统技艺', '传统美术'];

  var ICON_ARROW =
    '<svg class="heritage-card__arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<path d="M5 12h14"></path><path d="M13 6l6 6-6 6"></path></svg>';

  var ICON_PIN =
    '<svg class="heritage-card__pin" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<path d="M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11z"></path>' +
    '<circle cx="12" cy="10" r="2.4"></circle></svg>';

  var state = {
    initialized: false,
    filter: 'all',
    heritages: [],
    history: [],
    galleryEl: null,
    countEl: null,
    timelineEl: null
  };

  /* ----------------------------- 基础工具 ----------------------------- */

  function escapeHtml(value) {
    if (value === undefined || value === null) return '';
    return String(value).replace(/[&<>"']/g, function (ch) {
      return ESCAPE_MAP[ch];
    });
  }

  function pad2(number) {
    return number < 10 ? '0' + number : String(number);
  }

  function normalizeFilter(value) {
    var raw = value === undefined || value === null ? '' : String(value);
    for (var i = 0; i < ALLOWED_FILTERS.length; i++) {
      if (ALLOWED_FILTERS[i] === raw) return raw;
    }
    return 'all';
  }

  function loadCollections() {
    var data = global.HENGDONG_DATA || {};
    state.heritages = Array.isArray(data.heritages) ? data.heritages.slice() : [];
    state.history = Array.isArray(data.history) ? data.history.slice() : [];
  }

  function filteredHeritages() {
    if (state.filter === 'all') return state.heritages;
    return state.heritages.filter(function (item) {
      return item && item.category === state.filter;
    });
  }

  function levelToneClass(item) {
    return item && item.levelTone === 'gold' ? 'tag-gold' : 'tag-red';
  }

  /* ----------------------------- 非遗展陈 ----------------------------- */

  function heritageTagsHtml(item) {
    var tags = Array.isArray(item.tags) ? item.tags : [];
    if (!tags.length) return '';
    return tags.map(function (tag) {
      return '<span class="tag heritage-tag">' + escapeHtml(tag) + '</span>';
    }).join('');
  }

  function buildHeritageCard(item, originalIndex) {
    var titleId = 'heritage-title-' + escapeHtml(item.id);
    var delay = (originalIndex % 4) * 70;
    var image = item.image || '';
    var imageAlt = item.imageAlt || item.name;
    var era = item.era ? '<span class="heritage-card__era">' + escapeHtml(item.era) + '</span>' : '';
    var region = item.region ? '<span class="heritage-card__region">' + ICON_PIN + escapeHtml(item.region) + '</span>' : '';

    return (
      '<article class="heritage-card reveal" style="--reveal-delay:' + delay + 'ms" aria-labelledby="' + titleId + '">' +
        '<div class="heritage-card__media">' +
          '<img src="' + escapeHtml(image) + '" alt="' + escapeHtml(imageAlt) + '" loading="lazy">' +
          '<span class="tag ' + levelToneClass(item) + ' heritage-card__level">' + escapeHtml(item.level) + '</span>' +
          '<span class="heritage-card__number" aria-hidden="true">' + pad2(originalIndex + 1) + '</span>' +
        '</div>' +
        '<div class="heritage-card__body">' +
          '<p class="heritage-card__eyebrow">' +
            '<span class="heritage-card__category">' + escapeHtml(item.category) + '</span>' +
            (era ? '<span class="heritage-card__divider" aria-hidden="true">/</span>' + era : '') +
          '</p>' +
          '<h3 class="heritage-card__title" id="' + titleId + '">' + escapeHtml(item.name) + '</h3>' +
          '<p class="heritage-card__summary">' + escapeHtml(item.summary) + '</p>' +
          '<div class="heritage-card__tags" aria-label="核心技艺要点">' + heritageTagsHtml(item) + '</div>' +
          '<div class="heritage-card__footer">' +
            region +
            '<button type="button" class="btn btn-primary btn-sm heritage-card__btn" ' +
              'data-heritage-detail="' + escapeHtml(item.id) + '" aria-haspopup="dialog" ' +
              'aria-label="深入了解' + escapeHtml(item.name) + '">' +
              '<span>深入了解</span>' + ICON_ARROW +
            '</button>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  function renderGallery() {
    var gallery = state.galleryEl;
    if (!gallery) return;

    var list = filteredHeritages();

    if (state.countEl) {
      state.countEl.textContent = String(list.length);
    }

    gallery.classList.toggle('is-single', list.length === 1);
    gallery.classList.toggle('is-empty', list.length === 0);

    if (!list.length) {
      gallery.innerHTML =
        '<div class="empty-state">' +
          '<p class="empty-state__title">这一类暂时没有展陈项目</p>' +
          '<p class="empty-state__text">换个类别看看，衡东非遗还有更多精彩。</p>' +
        '</div>';
      return;
    }

    var html = '';
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      var originalIndex = state.heritages.indexOf(item);
      if (originalIndex < 0) originalIndex = i;
      html += buildHeritageCard(item, originalIndex);
    }

    gallery.innerHTML = html;

    if (global.HengdongUI && typeof global.HengdongUI.observeReveals === 'function') {
      global.HengdongUI.observeReveals(gallery);
    }
  }

  function syncFilterButtons() {
    var buttons = document.querySelectorAll('[data-heritage-filter]');
    for (var i = 0; i < buttons.length; i++) {
      var isActive = normalizeFilter(buttons[i].getAttribute('data-heritage-filter')) === state.filter;
      buttons[i].classList.toggle('is-active', isActive);
      buttons[i].setAttribute('aria-pressed', isActive ? 'true' : 'false');
    }
  }

  function renderFilterCounts() {
    var counts = { all: state.heritages.length };
    for (var i = 0; i < state.heritages.length; i++) {
      var category = state.heritages[i] && state.heritages[i].category;
      if (!category) continue;
      counts[category] = (counts[category] || 0) + 1;
    }

    var nodes = document.querySelectorAll('[data-filter-count]');
    for (var j = 0; j < nodes.length; j++) {
      var key = normalizeFilter(nodes[j].getAttribute('data-filter-count'));
      nodes[j].textContent = String(counts[key] || 0);
    }
  }

  function bindFilters() {
    var buttons = document.querySelectorAll('[data-heritage-filter]');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener('click', function () {
        var next = normalizeFilter(this.getAttribute('data-heritage-filter'));
        if (next === state.filter) return;
        state.filter = next;
        syncFilterButtons();
        renderGallery();
      });
    }
  }

  function bindGallery() {
    if (!state.galleryEl) return;
    state.galleryEl.addEventListener('click', function (event) {
      var target = event.target;
      if (!target || typeof target.closest !== 'function') return;
      var button = target.closest('[data-heritage-detail]');
      if (!button || !state.galleryEl.contains(button)) return;
      event.preventDefault();
      openHeritageDetail(button.getAttribute('data-heritage-detail'));
    });
  }

  /* ----------------------------- 详情弹窗 ----------------------------- */

  function findHeritage(id) {
    for (var i = 0; i < state.heritages.length; i++) {
      if (String(state.heritages[i].id) === String(id)) return state.heritages[i];
    }
    return null;
  }

  function openHeritageDetail(id) {
    var item = findHeritage(id);
    if (!item || !global.HengdongModal || typeof global.HengdongModal.open !== 'function') return;

    var tags = Array.isArray(item.tags) ? item.tags : [];
    var highlights = Array.isArray(item.highlights) ? item.highlights : [];

    var badgeTagsHtml =
      '<span class="tag ' + levelToneClass(item) + '">' + escapeHtml(item.level) + '</span>' +
      tags.map(function (tag) {
        return '<span class="tag heritage-modal__tag">' + escapeHtml(tag) + '</span>';
      }).join('');

    var highlightsHtml = highlights.length
      ? '<ul class="heritage-modal__highlights">' +
          highlights.map(function (line) {
            return '<li>' + escapeHtml(line) + '</li>';
          }).join('') +
        '</ul>'
      : '';

    var bodyHtml =
      '<div class="heritage-modal">' +
        '<p class="heritage-modal__lead">' + escapeHtml(item.summary) + '</p>' +
        '<div class="heritage-modal__tags" aria-label="项目标签">' + badgeTagsHtml + '</div>' +
        (highlightsHtml ? '<h3>技艺亮点</h3>' + highlightsHtml : '') +
        '<h3>历史渊源</h3>' +
        '<p>' + escapeHtml(item.origin || item.detail || '') + '</p>' +
        '<h3>艺术特征</h3>' +
        '<p>' + escapeHtml(item.features || '') + '</p>' +
        '<h3>体验方式</h3>' +
        '<p>' + escapeHtml(item.experience || '') + '</p>' +
      '</div>';

    global.HengdongModal.open({
      title: item.name,
      subtitle: item.level + ' · ' + item.region,
      badge: item.category,
      image: item.image,
      imageAlt: item.imageAlt || item.name,
      meta: [
        { label: '非遗级别', value: item.level },
        { label: '项目类别', value: item.category },
        { label: '流布区域', value: item.region },
        { label: '传承关键词', value: item.era || item.category }
      ],
      bodyHtml: bodyHtml,
      footerHtml:
        '<button type="button" class="btn btn-secondary" data-modal-close>关闭</button>' +
        '<button type="button" class="btn btn-primary" data-modal-close>继续浏览非遗</button>'
    });
  }

  /* ----------------------------- 衡东简史 ----------------------------- */

  function buildHistoryItem(item, index) {
    var keywords = Array.isArray(item.keywords) ? item.keywords : [];
    var keywordsHtml = keywords.map(function (keyword) {
      return '<span class="tag">' + escapeHtml(keyword) + '</span>';
    }).join('');

    return (
      '<li class="history-item reveal" style="--reveal-delay:' + (index * 80) + 'ms">' +
        '<div class="history-item__era">' +
          '<span class="history-item__index" aria-hidden="true">' + pad2(index + 1) + '</span>' +
          '<span class="history-item__era-text">' + escapeHtml(item.era) + '</span>' +
        '</div>' +
        '<div class="history-item__axis" aria-hidden="true">' +
          '<span class="history-item__dot"></span>' +
        '</div>' +
        '<article class="history-card">' +
          '<h3 class="history-card__title">' + escapeHtml(item.title) + '</h3>' +
          '<p class="history-card__summary">' + escapeHtml(item.summary) + '</p>' +
          (keywordsHtml ? '<div class="history-card__tags">' + keywordsHtml + '</div>' : '') +
        '</article>' +
      '</li>'
    );
  }

  function renderHistory() {
    var timeline = state.timelineEl;
    if (!timeline) return;

    if (!state.history.length) {
      timeline.innerHTML = '';
      return;
    }

    var html = '';
    for (var i = 0; i < state.history.length; i++) {
      html += buildHistoryItem(state.history[i], i);
    }

    timeline.innerHTML = html;

    if (global.HengdongUI && typeof global.HengdongUI.observeReveals === 'function') {
      global.HengdongUI.observeReveals(timeline);
    }
  }

  /* ----------------------------- 初始化 ----------------------------- */

  function init() {
    if (state.initialized) return;
    state.initialized = true;

    state.galleryEl = document.querySelector('[data-heritage-gallery]');
    state.countEl = document.querySelector('[data-heritage-count]');
    state.timelineEl = document.querySelector('[data-history-timeline]');

    loadCollections();
    state.filter = normalizeFilter(state.filter);

    renderFilterCounts();
    syncFilterButtons();
    bindFilters();
    bindGallery();
    renderGallery();
    renderHistory();

    if (global.HengdongUI && typeof global.HengdongUI.observeReveals === 'function') {
      global.HengdongUI.observeReveals();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
