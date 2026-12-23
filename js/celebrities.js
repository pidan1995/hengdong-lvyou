/* ==========================================================================
 * 寻味衡东 · 衡东名人页面交互 js/celebrities.js
 * --------------------------------------------------------------------------
 * 依赖：js/data/registry.js → js/store.js → js/modal.js → js/layout.js
 *       → js/data/celebrities.js → js/celebrities.js（普通脚本顺序加载）
 *
 * 功能：
 *   1. 人文时间轴节点点击 → 快捷筛选 / 高亮对应时代人物；
 *   2. 分类筛选（全部 / 红色元勋与英烈 / 科举名宦 / 文化与科学）与
 *      关键词搜索（姓名、称号、事迹关键词、摘要、籍贯、生平）联动；
 *   3. 渲染「名人立牌」卡片：风物意象图 + 朱砂竖排印章 + 生卒年份 +
 *      籍贯 / 渊源徽章 + 核心称号 + 生平亮点摘要；
 *   4. 点击「阅读传略」调用 HengdongModal.open() 展示完整传记、
 *      历史评价 / 题词挽联摘录与故里寻访建议（附 attractions.html 入口）；
 *   5. 每次渲染后调用 HengdongUI.observeReveals()。
 *
 * 兼容性：纯原生脚本，无模块语法、无网络请求，可直接以 file:// 打开。
 * ========================================================================== */
(function (global) {
  'use strict';

  var CATEGORY_ACCENT = {
    '红色元勋与英烈': 'red',
    '科举名宦': 'gold',
    '文化与科学': 'jade'
  };

  var ARROW_ICON =
    '<svg class="celeb-card__visit-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<path d="M12 21s7-6.1 7-11.5A7 7 0 0 0 5 9.5C5 14.9 12 21 12 21z"></path>' +
    '<circle cx="12" cy="9.5" r="2.4"></circle></svg>';

  var state = {
    category: 'all',
    era: 'all',
    query: ''
  };

  var allItems = [];
  var hasRendered = false;
  var els = {
    grid: null,
    search: null,
    searchClear: null,
    resultCount: null,
    totalCount: null,
    eraIndicator: null,
    eraLabel: null,
    eraClear: null
  };
  var categoryButtons = [];
  var eraButtons = [];

  /* ----------------------------- 工具函数 ----------------------------- */

  function escapeHtml(value) {
    if (value === undefined || value === null) return '';
    return String(value).replace(/[&<>"']/g, function (ch) {
      var map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
      return map[ch];
    });
  }

  function prefersReducedMotion() {
    return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function normalize(value) {
    return String(value === undefined || value === null ? '' : value)
      .toLowerCase()
      .replace(/\s+/g, '');
  }

  function buildSearchText(item) {
    var parts = [
      item.name,
      item.title,
      item.category,
      item.eraLabel,
      item.originLabel,
      item.origin,
      item.originShort,
      item.years,
      item.summary,
      (item.keywords || []).join(' '),
      (item.highlights || []).join(' '),
      (item.detail || []).join(' '),
      item.visit && item.visit.place ? item.visit.place : ''
    ];
    return normalize(parts.join(' '));
  }

  function findItem(id) {
    for (var i = 0; i < allItems.length; i++) {
      if (allItems[i].id === id) return allItems[i];
    }
    return null;
  }

  function getFiltered() {
    var query = normalize(state.query);
    var rawTokens = String(state.query || '').trim().toLowerCase().split(/\s+/).filter(function (token) {
      return token.length > 0;
    });

    return allItems.filter(function (item) {
      if (state.category !== 'all' && item.category !== state.category) return false;
      if (state.era !== 'all' && item.eraKey !== state.era) return false;
      if (!query) return true;
      var haystack = buildSearchText(item);
      if (haystack.indexOf(query) !== -1) return true;
      // 支持空格分隔的多关键词（全部命中才算匹配）
      if (rawTokens.length > 1) {
        for (var i = 0; i < rawTokens.length; i++) {
          if (haystack.indexOf(normalize(rawTokens[i])) === -1) return false;
        }
        return true;
      }
      return false;
    });
  }

  /* ----------------------------- 卡片渲染 ----------------------------- */

  function tagsHtml(item) {
    var keywords = Array.isArray(item.keywords) ? item.keywords : [];
    return keywords.map(function (kw) {
      return '<span class="tag celeb-card__tag">' + escapeHtml(kw) + '</span>';
    }).join('');
  }

  function highlightsHtml(item) {
    var highlights = Array.isArray(item.highlights) ? item.highlights.slice(0, 3) : [];
    return highlights.map(function (line) {
      return '<li>' + escapeHtml(line) + '</li>';
    }).join('');
  }

  function cardHtml(item, index, animate) {
    var accent = CATEGORY_ACCENT[item.category] || 'red';
    var revealClass = animate ? ' reveal' : ' reveal is-visible';
    var delay = animate ? (index % 3) * 80 : 0;
    var originLabel = item.originLabel || '籍贯';
    var visitPlace = item.visit && item.visit.place ? item.visit.place : '';
    var imageAlt = item.imageAlt || (item.name + '故里风物意象');
    var image = item.image || 'assets/images/celebrities/courtyard-classic.jpg';

    return (
      '<article class="celeb-card celeb-card--' + accent + revealClass + '"' +
        ' style="--reveal-delay:' + delay + 'ms"' +
        ' data-celebrity-id="' + escapeHtml(item.id) + '"' +
        ' data-category="' + escapeHtml(item.category) + '"' +
        ' data-era="' + escapeHtml(item.eraKey) + '">' +
        '<div class="celeb-card__media">' +
          '<img src="' + escapeHtml(image) + '" alt="' + escapeHtml(imageAlt) + '" loading="lazy">' +
          '<span class="celeb-card__badge">' + escapeHtml(item.category) + '</span>' +
          '<span class="celeb-card__seal" aria-hidden="true">' + escapeHtml(item.seal || item.name.charAt(0)) + '</span>' +
          '<span class="celeb-card__years">' + escapeHtml(item.years) + '</span>' +
        '</div>' +
        '<div class="celeb-card__body">' +
          '<p class="celeb-card__era">' + escapeHtml(item.eraLabel || '') + '</p>' +
          '<h3 class="celeb-card__name">' + escapeHtml(item.name) + '</h3>' +
          '<p class="celeb-card__title"><span class="celeb-card__title-label">称号</span>' + escapeHtml(item.title) + '</p>' +
          '<p class="celeb-card__origin"><span class="celeb-card__origin-label">' + escapeHtml(originLabel) + '</span>' + escapeHtml(item.originShort || item.origin) + '</p>' +
          '<p class="celeb-card__summary">' + escapeHtml(item.summary) + '</p>' +
          '<ul class="celeb-card__highlights" aria-label="生平亮点">' + highlightsHtml(item) + '</ul>' +
          '<div class="celeb-card__tags">' + tagsHtml(item) + '</div>' +
          '<div class="celeb-card__footer">' +
            '<span class="celeb-card__visit" title="' + escapeHtml(visitPlace) + '">' +
              ARROW_ICON +
              '<span class="celeb-card__visit-text"><span class="celeb-card__visit-label">寻访</span>' + escapeHtml(visitPlace) + '</span>' +
            '</span>' +
            '<button type="button" class="btn btn-primary btn-sm celeb-card__more" data-detail="' + escapeHtml(item.id) + '" aria-label="阅读' + escapeHtml(item.name) + '传略">阅读传略</button>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  function emptyHtml() {
    return (
      '<div class="empty-state celeb-empty">' +
        '<p class="empty-state__title">没有找到匹配的衡东名人</p>' +
        '<p class="empty-state__text">换个姓名、称号或事迹关键词试试，或清除筛选回到全部人物。</p>' +
        '<button type="button" class="btn btn-secondary btn-sm celeb-empty__reset" data-reset-filters>重置全部筛选</button>' +
      '</div>'
    );
  }

  function render() {
    if (!els.grid) return;

    var list = getFiltered();
    var animate = !hasRendered;

    if (list.length === 0) {
      els.grid.innerHTML = emptyHtml();
    } else {
      els.grid.innerHTML = list.map(function (item, index) {
        return cardHtml(item, index, animate);
      }).join('');
    }

    if (els.resultCount) els.resultCount.textContent = String(list.length);
    if (els.totalCount) els.totalCount.textContent = String(allItems.length);

    syncControls();

    hasRendered = true;

    // 渲染后统一触发公共渐入观察（无 IntersectionObserver 时会自动直接显示）
    if (global.HengdongUI && typeof global.HengdongUI.observeReveals === 'function') {
      global.HengdongUI.observeReveals(els.grid);
    }
  }

  function syncControls() {
    var i;

    for (i = 0; i < categoryButtons.length; i++) {
      var btn = categoryButtons[i];
      var active = btn.getAttribute('data-category') === state.category;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }

    for (i = 0; i < eraButtons.length; i++) {
      var eraBtn = eraButtons[i];
      var eraActive = eraBtn.getAttribute('data-era') === state.era;
      eraBtn.classList.toggle('is-active', eraActive);
      eraBtn.setAttribute('aria-pressed', eraActive ? 'true' : 'false');
      if (eraBtn.parentNode && eraBtn.parentNode.classList) {
        eraBtn.parentNode.classList.toggle('is-active', eraActive);
      }
    }

    if (els.eraIndicator) {
      if (state.era === 'all') {
        els.eraIndicator.hidden = true;
        if (els.eraLabel) els.eraLabel.textContent = '';
      } else {
        var activeEraBtn = null;
        for (i = 0; i < eraButtons.length; i++) {
          if (eraButtons[i].getAttribute('data-era') === state.era) {
            activeEraBtn = eraButtons[i];
            break;
          }
        }
        var label = activeEraBtn
          ? (activeEraBtn.querySelector('.celeb-timeline__era') || {}).textContent || ''
          : '';
        var names = activeEraBtn
          ? (activeEraBtn.querySelector('.celeb-timeline__names') || {}).textContent || ''
          : '';
        if (els.eraLabel) {
          els.eraLabel.textContent = label ? (label + (names ? ' · ' + names : '')) : state.era;
        }
        els.eraIndicator.hidden = false;
      }
    }

    if (els.searchClear) {
      els.searchClear.hidden = state.query.length === 0;
    }
  }

  function updateCategoryCounts() {
    var counts = { all: allItems.length };
    for (var i = 0; i < allItems.length; i++) {
      var key = allItems[i].category;
      counts[key] = (counts[key] || 0) + 1;
    }
    var nodes = document.querySelectorAll('[data-category-count]');
    for (var j = 0; j < nodes.length; j++) {
      var name = nodes[j].getAttribute('data-category-count');
      if (Object.prototype.hasOwnProperty.call(counts, name)) {
        nodes[j].textContent = String(counts[name]);
      }
    }
  }

  /* ----------------------------- 详情弹窗 ----------------------------- */

  function modalBodyHtml(item) {
    var html = '';

    html += '<p class="celeb-modal__lead">' + escapeHtml(item.summary) + '</p>';

    if (Array.isArray(item.keywords) && item.keywords.length) {
      html += '<div class="celeb-modal__tags">';
      for (var k = 0; k < item.keywords.length; k++) {
        html += '<span class="tag">' + escapeHtml(item.keywords[k]) + '</span>';
      }
      html += '</div>';
    }

    html += '<h3>生平传略</h3>';
    var detail = Array.isArray(item.detail) ? item.detail : [];
    for (var i = 0; i < detail.length; i++) {
      html += '<p>' + escapeHtml(detail[i]) + '</p>';
    }

    var quotes = Array.isArray(item.quotes) ? item.quotes : [];
    var appraisals = Array.isArray(item.appraisals) ? item.appraisals : [];
    if (quotes.length || appraisals.length) {
      html += '<h3>历史评价与题词挽联</h3>';
      for (var q = 0; q < quotes.length; q++) {
        var quote = quotes[q] || {};
        html += '<blockquote class="celeb-modal__quote">' +
          '<span class="celeb-modal__quote-text">「' + escapeHtml(quote.text) + '」</span>' +
          (quote.source ? '<cite class="celeb-modal__quote-source">——' + escapeHtml(quote.source) + '</cite>' : '') +
          '</blockquote>';
      }
      if (appraisals.length) {
        html += '<ul class="celeb-modal__appraisals">';
        for (var a = 0; a < appraisals.length; a++) {
          html += '<li>' + escapeHtml(appraisals[a]) + '</li>';
        }
        html += '</ul>';
      }
    }

    var visit = item.visit || {};
    html += '<h3>衡东故里寻访建议</h3>';
    html += '<div class="celeb-modal__visit">';
    if (visit.place) {
      html += '<p class="celeb-modal__visit-place"><span class="celeb-modal__visit-label">寻访坐标</span>' + escapeHtml(visit.place) + '</p>';
    }
    if (visit.tips) {
      html += '<p>' + escapeHtml(visit.tips) + '</p>';
    }
    html += '<p><a class="text-link" href="' + escapeHtml(visit.link || 'attractions.html') + '">' +
      escapeHtml(visit.linkText || '前往锦绣景点 · 寻访故里') + '</a></p>';
    html += '</div>';

    html += '<p class="celeb-modal__note">注：人物配图取意于故里风物与纪念地，不作人物肖像；生平史实以地方志乘与公开史料为准。</p>';

    return html;
  }

  function openModal(item) {
    if (!item) return;
    var modal = global.HengdongModal;
    if (!modal || typeof modal.open !== 'function') return;

    var visit = item.visit || {};
    var link = visit.link || 'attractions.html';
    var linkText = visit.linkText || '前往锦绣景点 · 寻访故里';

    modal.open({
      title: item.name,
      subtitle: item.years + ' · ' + (item.eraLabel || item.category),
      badge: item.category + ' · ' + item.title,
      image: item.image || 'assets/images/celebrities/courtyard-classic.jpg',
      imageAlt: item.imageAlt || (item.name + '故里风物意象'),
      meta: [
        { label: '生卒 / 年代', value: item.years },
        { label: item.originLabel || '籍贯', value: item.origin },
        { label: '核心称号', value: item.title },
        { label: '寻访坐标', value: visit.place || '衡东故里' }
      ],
      bodyHtml: modalBodyHtml(item),
      footerHtml:
        '<button type="button" class="btn btn-secondary" data-modal-close>关闭</button>' +
        '<a class="btn btn-jade" href="' + escapeHtml(link) + '">' + escapeHtml(linkText) + '</a>'
    });
  }

  /* ----------------------------- 事件处理 ----------------------------- */

  function scrollToDirectory() {
    var target = document.getElementById('celebrity-directory');
    if (!target) return;
    var top = target.getBoundingClientRect().top + (global.pageYOffset || document.documentElement.scrollTop || 0) - 76;
    try {
      global.scrollTo({ top: top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    } catch (err) {
      global.scrollTo(0, top);
    }
  }

  function setCategory(category) {
    if (state.category === category) return;
    state.category = category;
    render();
  }

  function setEra(era, shouldScroll) {
    state.era = state.era === era ? 'all' : era;
    render();
    if (shouldScroll && state.era !== 'all') scrollToDirectory();
  }

  function resetFilters() {
    state.category = 'all';
    state.era = 'all';
    state.query = '';
    if (els.search) els.search.value = '';
    render();
    if (els.search) {
      try {
        els.search.focus({ preventScroll: true });
      } catch (err) {
        els.search.focus();
      }
    }
  }

  function bindEvents() {
    var i;

    for (i = 0; i < categoryButtons.length; i++) {
      categoryButtons[i].addEventListener('click', function (event) {
        setCategory(event.currentTarget.getAttribute('data-category') || 'all');
      });
    }

    for (i = 0; i < eraButtons.length; i++) {
      eraButtons[i].addEventListener('click', function (event) {
        var era = event.currentTarget.getAttribute('data-era');
        if (era) setEra(era, true);
      });
    }

    if (els.eraClear) {
      els.eraClear.addEventListener('click', function () {
        state.era = 'all';
        render();
      });
    }

    if (els.search) {
      els.search.addEventListener('input', function () {
        state.query = els.search.value || '';
        render();
      });
      // 阻止回车触发任何隐式提交
      els.search.addEventListener('keydown', function (event) {
        if (event.key === 'Enter') event.preventDefault();
      });
    }

    if (els.searchClear) {
      els.searchClear.addEventListener('click', function () {
        state.query = '';
        if (els.search) {
          els.search.value = '';
          els.search.focus();
        }
        render();
      });
    }

    if (els.grid) {
      els.grid.addEventListener('click', function (event) {
        var target = event.target;
        if (!target || !target.closest) return;

        var resetBtn = target.closest('[data-reset-filters]');
        if (resetBtn) {
          resetFilters();
          return;
        }

        var detailBtn = target.closest('[data-detail]');
        if (detailBtn) {
          openModal(findItem(detailBtn.getAttribute('data-detail')));
        }
      });
    }
  }

  /* ----------------------------- 初始化 ----------------------------- */

  function init() {
    els.grid = document.getElementById('celebrity-grid');
    if (!els.grid) return;

    els.search = document.querySelector('[data-search-input]');
    els.searchClear = document.querySelector('[data-search-clear]');
    els.resultCount = document.querySelector('[data-result-count]');
    els.totalCount = document.querySelector('[data-total-count]');
    els.eraIndicator = document.querySelector('[data-era-indicator]');
    els.eraLabel = document.querySelector('[data-era-label]');
    els.eraClear = document.querySelector('[data-era-clear]');

    categoryButtons = Array.prototype.slice.call(document.querySelectorAll('.filter-pill[data-category]'));
    eraButtons = Array.prototype.slice.call(document.querySelectorAll('.celeb-timeline__node[data-era]'));

    var source = global.HENGDONG_DATA && Array.isArray(global.HENGDONG_DATA.celebrities)
      ? global.HENGDONG_DATA.celebrities
      : [];
    allItems = source.slice();

    bindEvents();
    updateCategoryCounts();
    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
