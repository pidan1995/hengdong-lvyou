/* ==========================================================================
 * 寻味衡东 · 旅游攻略与我的行程单页面交互（guide.html）
 * --------------------------------------------------------------------------
 * 职责：
 *   1. 渲染「我的衡东行程单」页面内管理区（已选景点 / 想吃土菜两栏），
 *      支持单项移除、清空全部、复制纯文本攻略与空状态快捷导入。
 *   2. 渲染 1~3 日精品路线 Tab 切换器、时间轴卡片，并支持一键将路线
 *      核心景点与土菜加入行程单。
 *   3. 渲染交通指引 4 卡与四季旅行日历 4 卡。
 *   4. 订阅 HengdongStore 变化，与顶部全局行程单抽屉保持实时同步。
 *
 * 依赖：js/data/registry.js、js/store.js、js/layout.js（HengdongStore / HengdongUI）
 * 兼容性：纯原生脚本，零 ES Module、零网络请求，可直接以 file:// 打开。
 * ========================================================================== */
(function (global) {
  'use strict';

  var doc = global.document;
  var store = global.HengdongStore;

  var SPICE_TEXT = {
    0: '不辣',
    1: '微辣',
    2: '小辣',
    3: '中辣',
    4: '特辣',
    5: '衡东爆辣'
  };

  var SEASON_THEME = {
    '春': 'spring',
    '夏': 'summer',
    '秋': 'autumn',
    '冬': 'winter'
  };

  var REMOVE_ICON =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
      '<path d="M6 6l12 12M18 6L6 18"></path>' +
    '</svg>';

  var INFO_ICON =
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="9"></circle>' +
      '<path d="M12 11v5"></path>' +
      '<circle cx="12" cy="7.5" r="0.8" fill="currentColor" stroke="none"></circle>' +
    '</svg>';

  var COPY_ICON =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="9" y="9" width="10" height="11" rx="2"></rect>' +
      '<path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"></path>' +
    '</svg>';

  var BAG_ICON =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M9 8V6a3 3 0 0 1 6 0v2"></path>' +
      '<path d="M5 8h14l-1 11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 8z"></path>' +
      '<path d="M9 12v4M15 12v4"></path>' +
    '</svg>';

  var ICONS = {
    train:
      '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<rect x="5" y="3" width="14" height="14" rx="3"></rect>' +
        '<path d="M8 7h8M8 11h8M9 17l-1.5 3M15 17l1.5 3M5 17h14"></path>' +
        '<circle cx="9" cy="14" r="0.9" fill="currentColor" stroke="none"></circle>' +
        '<circle cx="15" cy="14" r="0.9" fill="currentColor" stroke="none"></circle>' +
      '</svg>',
    rail:
      '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<rect x="6" y="4" width="12" height="13" rx="2.5"></rect>' +
        '<path d="M6 13h12M9 17l-1.5 3M15 17l1.5 3M9 8h6M9 11h6"></path>' +
        '<circle cx="9" cy="14.5" r="0.8" fill="currentColor" stroke="none"></circle>' +
        '<circle cx="15" cy="14.5" r="0.8" fill="currentColor" stroke="none"></circle>' +
      '</svg>',
    car:
      '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M4 13l1.6-4.4A2 2 0 0 1 7.5 7.2h9a2 2 0 0 1 1.9 1.4L20 13"></path>' +
        '<path d="M3 13h18v4.2a1 1 0 0 1-1 1h-1.2a1 1 0 0 1-1-1v-1.2H6.2v1.2a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V13z"></path>' +
        '<circle cx="7.2" cy="14.8" r="0.9" fill="currentColor" stroke="none"></circle>' +
        '<circle cx="16.8" cy="14.8" r="0.9" fill="currentColor" stroke="none"></circle>' +
      '</svg>'
  };

  var state = {
    initialized: false,
    activeRouteId: null
  };

  /* ----------------------------- 基础工具 ----------------------------- */

  function dataRoot() {
    return global.HENGDONG_DATA || {};
  }

  function escapeHtml(value) {
    if (value === undefined || value === null) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message, type) {
    if (global.HengdongUI && typeof global.HengdongUI.showToast === 'function') {
      global.HengdongUI.showToast(message, type);
    }
  }

  function observeReveals(scope) {
    if (global.HengdongUI && typeof global.HengdongUI.observeReveals === 'function') {
      global.HengdongUI.observeReveals(scope);
    }
  }

  function getRoutes() {
    var data = dataRoot();
    return Array.isArray(data.itineraries) ? data.itineraries : [];
  }

  function getTransports() {
    var data = dataRoot();
    return Array.isArray(data.transport) ? data.transport : [];
  }

  function getSeasons() {
    var data = dataRoot();
    return Array.isArray(data.seasons) ? data.seasons : [];
  }

  function findRoute(routeId) {
    var routes = getRoutes();
    for (var i = 0; i < routes.length; i++) {
      if (routes[i] && routes[i].id === routeId) return routes[i];
    }
    return null;
  }

  function closestEl(target, selector) {
    if (!target) return null;
    if (typeof target.closest === 'function') return target.closest(selector);
    var node = target;
    while (node && node.nodeType === 1) {
      if (typeof node.matches === 'function' && node.matches(selector)) return node;
      node = node.parentElement;
    }
    return null;
  }

  /* --------------------------- 行程单条目收集 --------------------------- */

  function collectItemsFromStops(stops) {
    var result = { attractions: [], dishes: [] };
    var seen = { attractions: {}, dishes: {} };
    if (!Array.isArray(stops)) return result;

    for (var i = 0; i < stops.length; i++) {
      var adds = stops[i] && Array.isArray(stops[i].adds) ? stops[i].adds : [];
      for (var j = 0; j < adds.length; j++) {
        var add = adds[j];
        if (!add || !add.item || !add.item.id) continue;
        var type = add.type;
        if (type !== 'attractions' && type !== 'dishes') continue;
        var id = String(add.item.id);
        if (seen[type][id]) continue;
        seen[type][id] = true;
        result[type].push(add.item);
      }
    }
    return result;
  }

  function collectStopItems(stop) {
    return collectItemsFromStops(stop ? [stop] : []);
  }

  function collectRouteItems(route) {
    return collectItemsFromStops(route && Array.isArray(route.stops) ? route.stops : []);
  }

  function countItems(items) {
    return {
      attractions: items.attractions.length,
      dishes: items.dishes.length,
      total: items.attractions.length + items.dishes.length
    };
  }

  function hasInSnapshot(snapshot, type, id) {
    var list = snapshot && Array.isArray(snapshot[type]) ? snapshot[type] : [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].id === id) return true;
    }
    return false;
  }

  function isAllPresent(items, snapshot) {
    var types = ['attractions', 'dishes'];
    var total = 0;
    for (var t = 0; t < types.length; t++) {
      var type = types[t];
      var list = items[type] || [];
      for (var i = 0; i < list.length; i++) {
        total++;
        if (!hasInSnapshot(snapshot, type, list[i].id)) return false;
      }
    }
    return total > 0;
  }

  /**
   * 将景点/土菜条目加入行程单（只补缺，不因重复点击而误删已有条目）。
   * @returns {{added: number, skipped: number}}
   */
  function addItems(items) {
    var added = 0;
    var skipped = 0;
    var types = ['attractions', 'dishes'];

    for (var t = 0; t < types.length; t++) {
      var type = types[t];
      var list = items[type] || [];
      for (var i = 0; i < list.length; i++) {
        var item = list[i];
        if (!item || !item.id) continue;
        if (store.has(type, item.id)) {
          skipped++;
          continue;
        }
        try {
          if (store.toggle(type, item)) added++;
          else skipped++;
        } catch (err) {
          skipped++;
        }
      }
    }
    return { added: added, skipped: skipped };
  }

  function reportAddResult(result) {
    if (result.added > 0 && result.skipped > 0) {
      showToast('已加入 ' + result.added + ' 项，另有 ' + result.skipped + ' 项已在行程单中', 'success');
    } else if (result.added > 0) {
      showToast('已加入 ' + result.added + ' 项到我的行程单', 'success');
    } else {
      showToast('这些内容已全部在行程单中', 'info');
    }
  }

  function addRouteItems(routeId) {
    var route = findRoute(routeId);
    if (!route) {
      showToast('没有找到对应的路线', 'warn');
      return;
    }
    var items = collectRouteItems(route);
    if (countItems(items).total === 0) {
      showToast('该路线暂无可加入行程单的内容', 'info');
      return;
    }
    reportAddResult(addItems(items));
  }

  function addStopItems(routeId, stopIndex) {
    var route = findRoute(routeId);
    if (!route || !Array.isArray(route.stops)) return;
    var stop = route.stops[stopIndex];
    if (!stop) return;
    var items = collectStopItems(stop);
    if (countItems(items).total === 0) return;
    reportAddResult(addItems(items));
  }

  function addFirstRoute() {
    var routes = getRoutes();
    if (!routes.length) {
      showToast('暂无可导入的推荐路线', 'warn');
      return;
    }
    addRouteItems(routes[0].id);
  }

  /* --------------------------- 复制纯文本攻略 --------------------------- */

  function legacyCopy(text) {
    if (!doc.body) return false;
    var previousFocus = doc.activeElement;
    var textarea = doc.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', 'readonly');
    textarea.setAttribute('aria-hidden', 'true');
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    doc.body.appendChild(textarea);

    var selection = typeof doc.getSelection === 'function' ? doc.getSelection() : null;
    var previousRange = null;
    if (selection && selection.rangeCount > 0) {
      try {
        previousRange = selection.getRangeAt(0);
      } catch (err) {
        previousRange = null;
      }
    }

    var copied = false;
    try {
      textarea.focus();
      textarea.select();
      if (typeof textarea.setSelectionRange === 'function') {
        textarea.setSelectionRange(0, textarea.value.length);
      }
      copied = doc.execCommand('copy');
    } catch (err) {
      copied = false;
    }

    if (textarea.parentNode) textarea.parentNode.removeChild(textarea);

    if (selection) {
      try {
        selection.removeAllRanges();
        if (previousRange) selection.addRange(previousRange);
      } catch (err) {
        // 恢复选区失败不影响复制结果
      }
    }
    if (previousFocus && typeof previousFocus.focus === 'function' && doc.contains(previousFocus)) {
      try {
        previousFocus.focus();
      } catch (err) {
        // 忽略焦点恢复异常
      }
    }
    return copied;
  }

  function copyText(text, done) {
    var fallback = function () {
      done(legacyCopy(text));
    };

    if (global.navigator && global.navigator.clipboard && typeof global.navigator.clipboard.writeText === 'function') {
      try {
        var promise = global.navigator.clipboard.writeText(text);
        if (promise && typeof promise.then === 'function') {
          promise.then(function () {
            done(true);
          }, function () {
            fallback();
          });
          return;
        }
        fallback();
        return;
      } catch (err) {
        fallback();
        return;
      }
    }
    fallback();
  }

  function handleCopyClick() {
    var text = store.exportText();
    copyText(text, function (ok) {
      if (ok) {
        showToast('已复制纯文本攻略，可直接粘贴分享', 'success');
      } else {
        showToast('复制没有成功，请手动选中清单文本复制', 'warn');
      }
    });
  }

  /* ------------------------ 我的衡东行程单渲染 ------------------------ */

  function removeButtonHtml(type, name, id) {
    var safeName = escapeHtml(name);
    return (
      '<button type="button" class="guide-trip-item__remove" data-guide-remove="' + type + '" ' +
        'data-guide-id="' + escapeHtml(id) + '" data-guide-name="' + safeName + '" ' +
        'aria-label="从行程单移除' + (type === 'attractions' ? '景点' : '土菜') + '：' + safeName + '">' +
        REMOVE_ICON +
      '</button>'
    );
  }

  function renderTripSpot(item) {
    var name = item && item.name ? String(item.name) : '未命名景点';
    var metaParts = [];
    if (item.location) metaParts.push('<span>位置：' + escapeHtml(item.location) + '</span>');
    if (item.duration) metaParts.push('<span>建议游玩：' + escapeHtml(item.duration) + '</span>');

    return (
      '<li class="guide-trip-item">' +
        '<div class="guide-trip-item__main">' +
          '<div class="guide-trip-item__top">' +
            '<h4 class="guide-trip-item__name">' + escapeHtml(name) + '</h4>' +
            (item.category ? '<span class="tag tag-red">' + escapeHtml(item.category) + '</span>' : '') +
          '</div>' +
          (metaParts.length ? '<p class="guide-trip-item__meta">' + metaParts.join('') + '</p>' : '') +
        '</div>' +
        removeButtonHtml('attractions', name, item.id) +
      '</li>'
    );
  }

  function renderTripDish(item) {
    var name = item && item.name ? String(item.name) : '未命名土菜';
    var spice = Number(item && item.spice);
    if (!isFinite(spice) || spice < 0) spice = 0;
    spice = Math.min(5, Math.round(spice));
    var spiceText = SPICE_TEXT[spice] || '不辣';
    var levels = '';
    for (var i = 0; i < 5; i++) {
      levels += '<span class="spice-meter__level"></span>';
    }

    return (
      '<li class="guide-trip-item">' +
        '<div class="guide-trip-item__main">' +
          '<div class="guide-trip-item__top">' +
            '<h4 class="guide-trip-item__name">' + escapeHtml(name) + '</h4>' +
            (item.town ? '<span class="tag tag-gold">' + escapeHtml(item.town) + '</span>' : '') +
          '</div>' +
          '<p class="guide-trip-item__meta">' +
            '<span class="spice-meter spice-meter--sm" data-level="' + spice + '" role="img" aria-label="辣度 ' + spice + ' 级，共 5 级">' +
              levels +
              '<span class="spice-meter__text">' + escapeHtml(spiceText) + '</span>' +
            '</span>' +
          '</p>' +
        '</div>' +
        removeButtonHtml('dishes', name, item.id) +
      '</li>'
    );
  }

  function renderTripEmptyColumn(type) {
    if (type === 'attractions') {
      return '<li class="guide-trip-list__empty">还没有选景点，去 <a href="attractions.html">锦绣景点</a> 挑几处心动的吧。</li>';
    }
    return '<li class="guide-trip-list__empty">还没有选土菜，去 <a href="cuisine.html">衡东土菜</a> 挑几道解馋的吧。</li>';
  }

  function renderTrip(snapshot) {
    var tripRoot = doc.getElementById('my-trip');
    if (!tripRoot) return;

    var current = snapshot && typeof snapshot === 'object' ? snapshot : store.getAll();
    var attractions = Array.isArray(current.attractions) ? current.attractions : [];
    var dishes = Array.isArray(current.dishes) ? current.dishes : [];
    var total = attractions.length + dishes.length;

    var countEls = tripRoot.querySelectorAll('[data-guide-count]');
    for (var c = 0; c < countEls.length; c++) {
      var key = countEls[c].getAttribute('data-guide-count');
      var value = key === 'attractions' ? attractions.length : key === 'dishes' ? dishes.length : total;
      countEls[c].textContent = String(value);
    }

    var clearBtn = tripRoot.querySelector('[data-guide-clear]');
    if (clearBtn) clearBtn.disabled = total === 0;

    var emptyEl = tripRoot.querySelector('[data-guide-empty]');
    if (emptyEl) emptyEl.hidden = total !== 0;

    var columnsEl = tripRoot.querySelector('[data-guide-columns]');
    if (columnsEl) columnsEl.hidden = total === 0;

    var spotsList = tripRoot.querySelector('[data-guide-list="attractions"]');
    if (spotsList) {
      spotsList.innerHTML = attractions.length
        ? attractions.map(renderTripSpot).join('')
        : renderTripEmptyColumn('attractions');
    }

    var dishesList = tripRoot.querySelector('[data-guide-list="dishes"]');
    if (dishesList) {
      dishesList.innerHTML = dishes.length
        ? dishes.map(renderTripDish).join('')
        : renderTripEmptyColumn('dishes');
    }
  }

  function handleRemoveClick(btn) {
    var type = btn.getAttribute('data-guide-remove');
    var id = btn.getAttribute('data-guide-id');
    var name = btn.getAttribute('data-guide-name') || '';
    if (!type || !id) return;
    var removed = store.remove(type, id);
    if (removed) {
      showToast('已从行程单移除' + (name ? '「' + name + '」' : ''), 'info');
    }
  }

  function handleClearClick() {
    if (store.count() === 0) {
      showToast('行程单本来就是空的', 'info');
      return;
    }
    if (store.clear()) {
      showToast('已清空我的衡东行程单', 'success');
    }
  }

  /* ----------------------------- 精品路线 ----------------------------- */

  function renderStopFoot(route, stopIndex, stopItems) {
    var chips = [];
    var i;
    for (i = 0; i < stopItems.attractions.length; i++) {
      chips.push('<span class="guide-timeline__chip">' + escapeHtml(stopItems.attractions[i].name) + '</span>');
    }
    for (i = 0; i < stopItems.dishes.length; i++) {
      chips.push('<span class="guide-timeline__chip guide-timeline__chip--dish">' + escapeHtml(stopItems.dishes[i].name) + '</span>');
    }

    return (
      '<div class="guide-timeline__foot">' +
        '<div class="guide-timeline__items">' +
          '<span class="guide-timeline__items-label">可加入行程单：</span>' + chips.join('') +
        '</div>' +
        '<button type="button" class="btn btn-secondary btn-sm guide-stop-add" ' +
          'data-guide-add-route="' + escapeHtml(route.id) + '" data-guide-add-index="' + stopIndex + '" ' +
          'aria-label="将本节点可加入的景点与土菜加入我的行程单">' +
          '<span class="guide-stop-add__label">加入本节点</span>' +
        '</button>' +
      '</div>'
    );
  }

  function renderRoutePanel(route, routeIndex, active) {
    var items = collectRouteItems(route);
    var counts = countItems(items);
    var stops = Array.isArray(route.stops) ? route.stops : [];
    var multiDay = Number(route.days) > 1;
    var tabId = 'guide-route-tab-' + route.id;
    var panelId = 'guide-route-panel-' + route.id;

    var dayPlanMap = {};
    if (Array.isArray(route.dayPlans)) {
      for (var d = 0; d < route.dayPlans.length; d++) {
        var plan = route.dayPlans[d];
        if (plan && plan.day !== undefined && plan.day !== null) {
          dayPlanMap[String(plan.day)] = plan.title || '';
        }
      }
    }

    var facts = [];
    facts.push('<li><strong>' + escapeHtml(route.days) + ' 天</strong>行程</li>');
    facts.push('<li><strong>' + stops.length + '</strong>个时间节点</li>');
    if (route.bestFor) facts.push('<li>适合：<strong>' + escapeHtml(route.bestFor) + '</strong></li>');
    if (route.distance) facts.push('<li>' + escapeHtml(route.distance) + '</li>');

    var tagHtml = '';
    if (Array.isArray(route.tags) && route.tags.length) {
      tagHtml = '<div class="guide-route-panel__tags">' +
        route.tags.map(function (tag) {
          return '<span class="tag">' + escapeHtml(tag) + '</span>';
        }).join('') +
      '</div>';
    }

    var timelineHtml = '';
    var lastDay = null;
    for (var s = 0; s < stops.length; s++) {
      var stop = stops[s];
      var stopDay = stop.day !== undefined && stop.day !== null ? stop.day : 1;
      if (String(stopDay) !== String(lastDay)) {
        lastDay = stopDay;
        var dayTitle = dayPlanMap[String(stopDay)] || ('Day ' + stopDay);
        timelineHtml += '<li class="guide-timeline__day"><span class="guide-timeline__day-text">' + escapeHtml(dayTitle) + '</span></li>';
      }

      var stopItems = collectStopItems(stop);
      var stopTotal = countItems(stopItems).total;
      var delay = Math.min(300, (s % 6) * 55);

      timelineHtml +=
        '<li class="guide-timeline__item reveal" style="--reveal-delay:' + delay + 'ms">' +
          '<div class="guide-timeline__time">' +
            '<span class="guide-timeline__clock">' + escapeHtml(stop.time || '') + '</span>' +
            (multiDay ? '<span class="guide-timeline__daybadge">第 ' + escapeHtml(stopDay) + ' 天</span>' : '') +
          '</div>' +
          '<div class="guide-timeline__card">' +
            '<div class="guide-timeline__card-head">' +
              '<h4 class="guide-timeline__title">' + escapeHtml(stop.title || '') + '</h4>' +
              (stop.tag ? '<span class="tag tag-jade">' + escapeHtml(stop.tag) + '</span>' : '') +
            '</div>' +
            (stop.description ? '<p class="guide-timeline__desc">' + escapeHtml(stop.description) + '</p>' : '') +
            (stop.tip ? '<p class="guide-timeline__tip">' + INFO_ICON + '<span>' + escapeHtml(stop.tip) + '</span></p>' : '') +
            (stopTotal > 0 ? renderStopFoot(route, s, stopItems) : '') +
          '</div>' +
        '</li>';
    }

    return (
      '<article class="guide-route-panel" role="tabpanel" id="' + escapeHtml(panelId) + '" ' +
        'aria-labelledby="' + escapeHtml(tabId) + '" data-guide-route-panel="' + escapeHtml(route.id) + '"' +
        (active ? '' : ' hidden') + '>' +
        '<div class="guide-route-panel__head reveal">' +
          '<div class="guide-route-panel__intro">' +
            '<span class="guide-route-panel__eyebrow">路线 ' + (routeIndex + 1) + ' · ' + escapeHtml(route.theme || '') + '</span>' +
            '<h3 class="guide-route-panel__title">' + escapeHtml(route.title || '') + '</h3>' +
            '<p class="guide-route-panel__summary">' + escapeHtml(route.summary || '') + '</p>' +
            '<ul class="guide-route-panel__facts">' + facts.join('') + '</ul>' +
            tagHtml +
          '</div>' +
          '<aside class="guide-route-panel__cta" aria-label="路线快捷加入行程单">' +
            '<p class="guide-route-panel__cta-title">把这条路线装进行囊</p>' +
            '<p class="guide-route-panel__cta-desc">含 ' + counts.attractions + ' 处景点 · ' + counts.dishes + ' 道土菜，可随时在页面顶部行程单中增删。</p>' +
            '<button type="button" class="btn btn-primary guide-route-bulk-add" data-guide-route-bulk-add="' + escapeHtml(route.id) + '">' +
              BAG_ICON +
              '<span class="guide-route-bulk-add__label">一键将该路线核心景点与土菜加入我的行程单</span>' +
            '</button>' +
          '</aside>' +
        '</div>' +
        (timelineHtml ? '<ol class="guide-timeline">' + timelineHtml + '</ol>' : '') +
        (route.tips ? '<div class="guide-route-panel__notice notice-bar reveal"><span><strong>路线小贴士：</strong>' + escapeHtml(route.tips) + '</span></div>' : '') +
      '</article>'
    );
  }

  function renderRoutes() {
    var tabsEl = doc.querySelector('[data-guide-route-tabs]');
    var panelsEl = doc.querySelector('[data-guide-route-panels]');
    if (!tabsEl || !panelsEl) return;

    var routes = getRoutes();
    if (!routes.length) {
      tabsEl.innerHTML = '';
      panelsEl.innerHTML =
        '<div class="empty-state">' +
          '<p class="empty-state__title">精品路线正在整理中</p>' +
          '<p class="empty-state__text">稍后再来看看衡东的推荐玩法。</p>' +
        '</div>';
      return;
    }

    if (!state.activeRouteId || !findRoute(state.activeRouteId)) {
      state.activeRouteId = routes[0].id;
    }

    var tabsHtml = '';
    var panelsHtml = '';
    for (var i = 0; i < routes.length; i++) {
      var route = routes[i];
      var active = route.id === state.activeRouteId;
      var tabId = 'guide-route-tab-' + route.id;
      var panelId = 'guide-route-panel-' + route.id;

      tabsHtml +=
        '<button type="button" class="guide-route-tab' + (active ? ' is-active' : '') + '" role="tab" ' +
          'id="' + escapeHtml(tabId) + '" aria-selected="' + (active ? 'true' : 'false') + '" ' +
          'aria-controls="' + escapeHtml(panelId) + '" tabindex="' + (active ? '0' : '-1') + '" ' +
          'data-guide-route-tab="' + escapeHtml(route.id) + '">' +
          '<span class="guide-route-tab__title">' + escapeHtml(route.tabTitle || (route.days + ' 日游')) + '</span>' +
          '<span class="guide-route-tab__sub">' + escapeHtml(route.tabSub || route.theme || '') + '</span>' +
        '</button>';

      panelsHtml += renderRoutePanel(route, i, active);
    }

    tabsEl.innerHTML = tabsHtml;
    panelsEl.innerHTML = panelsHtml;

    observeReveals(tabsEl);
    observeReveals(panelsEl);
    syncRouteButtons(store.getAll());
  }

  function activateRoute(routeId, focusTab) {
    var route = findRoute(routeId);
    if (!route) return;
    state.activeRouteId = routeId;

    var tabsEl = doc.querySelector('[data-guide-route-tabs]');
    if (tabsEl) {
      var tabs = tabsEl.querySelectorAll('[data-guide-route-tab]');
      for (var i = 0; i < tabs.length; i++) {
        var tab = tabs[i];
        var isActive = tab.getAttribute('data-guide-route-tab') === routeId;
        tab.classList.toggle('is-active', isActive);
        tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
        tab.setAttribute('tabindex', isActive ? '0' : '-1');
        if (isActive && focusTab) tab.focus();
      }
    }

    var panelsEl = doc.querySelector('[data-guide-route-panels]');
    if (panelsEl) {
      var panels = panelsEl.querySelectorAll('[data-guide-route-panel]');
      var activePanel = null;
      for (var j = 0; j < panels.length; j++) {
        var panel = panels[j];
        var show = panel.getAttribute('data-guide-route-panel') === routeId;
        panel.hidden = !show;
        if (show) activePanel = panel;
      }
      if (activePanel) observeReveals(activePanel);
    }
  }

  function syncRouteButtons(snapshot) {
    var current = snapshot && typeof snapshot === 'object' ? snapshot : store.getAll();

    var routeBulkBtns = doc.querySelectorAll('[data-guide-route-bulk-add]');
    for (var i = 0; i < routeBulkBtns.length; i++) {
      var btn = routeBulkBtns[i];
      var route = findRoute(btn.getAttribute('data-guide-route-bulk-add'));
      if (!route) continue;
      var items = collectRouteItems(route);
      var total = countItems(items).total;
      var allAdded = total > 0 && isAllPresent(items, current);
      btn.disabled = allAdded;
      btn.classList.toggle('is-added', allAdded);
      var label = btn.querySelector('.guide-route-bulk-add__label');
      if (label) {
        label.textContent = allAdded
          ? '该路线核心景点与土菜已全部加入'
          : '一键将该路线核心景点与土菜加入我的行程单';
      }
    }

    var stopBtns = doc.querySelectorAll('[data-guide-add-route]');
    for (var j = 0; j < stopBtns.length; j++) {
      var stopBtn = stopBtns[j];
      var stopRoute = findRoute(stopBtn.getAttribute('data-guide-add-route'));
      var stopIndex = parseInt(stopBtn.getAttribute('data-guide-add-index'), 10);
      if (!stopRoute || isNaN(stopIndex) || !Array.isArray(stopRoute.stops)) continue;
      var stop = stopRoute.stops[stopIndex];
      if (!stop) continue;
      var stopItems = collectStopItems(stop);
      var stopTotal = countItems(stopItems).total;
      var stopAllAdded = stopTotal > 0 && isAllPresent(stopItems, current);
      stopBtn.disabled = stopAllAdded;
      stopBtn.classList.toggle('is-added', stopAllAdded);
      var stopLabel = stopBtn.querySelector('.guide-stop-add__label');
      if (stopLabel) {
        stopLabel.textContent = stopAllAdded ? '已加入行程单' : '加入本节点';
      }
    }
  }

  /* --------------------------- 交通指引 4 卡 --------------------------- */

  function renderTransport() {
    var grid = doc.querySelector('[data-guide-transport-grid]');
    if (!grid) return;

    var list = getTransports();
    if (!list.length) {
      grid.innerHTML =
        '<div class="empty-state">' +
          '<p class="empty-state__title">交通信息正在整理中</p>' +
          '<p class="empty-state__text">可以先参考高铁与自驾路线规划行程。</p>' +
        '</div>';
      return;
    }

    grid.innerHTML = list.map(function (item, index) {
      var icon = ICONS[item.icon] || ICONS.train;
      var tone = item.tone ? ' guide-transport-card--' + item.tone : '';
      var tags = '';
      if (Array.isArray(item.tags) && item.tags.length) {
        tags = '<div class="guide-transport-card__tags">' +
          item.tags.map(function (tag) {
            return '<span class="tag">' + escapeHtml(tag) + '</span>';
          }).join('') +
        '</div>';
      }
      return (
        '<article class="guide-transport-card' + tone + ' reveal" style="--reveal-delay:' + (index % 4) * 70 + 'ms">' +
          '<div class="guide-transport-card__top">' +
            '<span class="guide-transport-card__icon" aria-hidden="true">' + icon + '</span>' +
            '<span class="guide-transport-card__badge">' + escapeHtml(item.badge || item.mode || '') + '</span>' +
          '</div>' +
          '<div class="guide-transport-card__body">' +
            '<h3 class="guide-transport-card__title">' + escapeHtml(item.title || '') + '</h3>' +
            '<p class="guide-transport-card__detail">' + escapeHtml(item.detail || '') + '</p>' +
            tags +
          '</div>' +
          (item.tip
            ? '<p class="guide-transport-card__tip"><strong>出行贴士：</strong>' + escapeHtml(item.tip) + '</p>'
            : '') +
        '</article>'
      );
    }).join('');

    observeReveals(grid);
  }

  /* ------------------------ 四季旅行与寻味日历 ------------------------ */

  function renderSeasons() {
    var grid = doc.querySelector('[data-guide-seasons-grid]');
    if (!grid) return;

    var list = getSeasons();
    if (!list.length) {
      grid.innerHTML =
        '<div class="empty-state">' +
          '<p class="empty-state__title">四季日历正在整理中</p>' +
          '<p class="empty-state__text">衡东四季皆有风物，欢迎稍后再来查看。</p>' +
        '</div>';
      return;
    }

    grid.innerHTML = list.map(function (item, index) {
      var theme = SEASON_THEME[item.season] || 'spring';
      var highlights = '';
      if (Array.isArray(item.highlights) && item.highlights.length) {
        highlights = '<ul class="guide-season-card__list">' +
          item.highlights.map(function (line) {
            return '<li>' + escapeHtml(line) + '</li>';
          }).join('') +
        '</ul>';
      }
      var period = item.season || '';
      if (item.months) period += (period ? ' · ' : '') + item.months;

      return (
        '<article class="guide-season-card guide-season-card--' + theme + ' reveal" style="--reveal-delay:' + (index % 4) * 70 + 'ms">' +
          '<span class="guide-season-card__mark" aria-hidden="true">' + escapeHtml(item.season || '') + '</span>' +
          '<div class="guide-season-card__head">' +
            '<span class="guide-season-card__period">' + escapeHtml(period) + '</span>' +
            '<h3 class="guide-season-card__title">' + escapeHtml(item.title || '') + '</h3>' +
          '</div>' +
          highlights +
          (item.tip ? '<p class="guide-season-card__tip"><strong>时令贴士：</strong>' + escapeHtml(item.tip) + '</p>' : '') +
        '</article>'
      );
    }).join('');

    observeReveals(grid);
  }

  /* ----------------------------- 事件绑定 ----------------------------- */

  function onTripClick(event) {
    var tripRoot = doc.getElementById('my-trip');
    var target = event.target;
    if (!tripRoot || !target) return;

    var removeBtn = closestEl(target, '[data-guide-remove]');
    if (removeBtn && tripRoot.contains(removeBtn)) {
      handleRemoveClick(removeBtn);
      return;
    }

    var copyBtn = closestEl(target, '[data-guide-copy]');
    if (copyBtn && tripRoot.contains(copyBtn)) {
      handleCopyClick();
      return;
    }

    var clearBtn = closestEl(target, '[data-guide-clear]');
    if (clearBtn && tripRoot.contains(clearBtn)) {
      handleClearClick();
      return;
    }

    var quickBtn = closestEl(target, '[data-guide-quick-add]');
    if (quickBtn && tripRoot.contains(quickBtn)) {
      addFirstRoute();
    }
  }

  function onRoutesClick(event) {
    var routesRoot = doc.getElementById('itineraries');
    var target = event.target;
    if (!routesRoot || !target) return;

    var tab = closestEl(target, '[data-guide-route-tab]');
    if (tab && routesRoot.contains(tab)) {
      activateRoute(tab.getAttribute('data-guide-route-tab'));
      return;
    }

    var routeBulkBtn = closestEl(target, '[data-guide-route-bulk-add]');
    if (routeBulkBtn && routesRoot.contains(routeBulkBtn)) {
      addRouteItems(routeBulkBtn.getAttribute('data-guide-route-bulk-add'));
      return;
    }

    var stopBtn = closestEl(target, '[data-guide-add-route]');
    if (stopBtn && routesRoot.contains(stopBtn)) {
      var routeId = stopBtn.getAttribute('data-guide-add-route');
      var index = parseInt(stopBtn.getAttribute('data-guide-add-index'), 10);
      if (!isNaN(index)) addStopItems(routeId, index);
    }
  }

  function onRoutesKeydown(event) {
    var key = event.key;
    if (key !== 'ArrowRight' && key !== 'ArrowLeft' && key !== 'Home' && key !== 'End') return;

    var target = event.target;
    var tab = closestEl(target, '[data-guide-route-tab]');
    if (!tab) return;

    var tabsEl = doc.querySelector('[data-guide-route-tabs]');
    if (!tabsEl) return;
    var tabs = Array.prototype.slice.call(tabsEl.querySelectorAll('[data-guide-route-tab]'));
    var index = tabs.indexOf(tab);
    if (index === -1) return;

    var nextIndex = index;
    if (key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
    else if (key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
    else if (key === 'Home') nextIndex = 0;
    else nextIndex = tabs.length - 1;

    event.preventDefault();
    var nextTab = tabs[nextIndex];
    if (nextTab) activateRoute(nextTab.getAttribute('data-guide-route-tab'), true);
  }

  function bindEvents() {
    var tripRoot = doc.getElementById('my-trip');
    if (tripRoot) tripRoot.addEventListener('click', onTripClick);

    var routesRoot = doc.getElementById('itineraries');
    if (routesRoot) {
      routesRoot.addEventListener('click', onRoutesClick);
      routesRoot.addEventListener('keydown', onRoutesKeydown);
    }

    if (store && typeof store.subscribe === 'function') {
      store.subscribe(function (snapshot) {
        renderTrip(snapshot);
        syncRouteButtons(snapshot);
      });
    }
  }

  /* ------------------------------- 初始化 ------------------------------- */

  function init() {
    if (state.initialized) return;
    if (!doc || !store) return;
    state.initialized = true;

    var routes = getRoutes();
    if (routes.length) state.activeRouteId = routes[0].id;

    renderRoutes();
    renderTransport();
    renderSeasons();
    renderTrip(store.getAll());
    bindEvents();
    observeReveals();
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
