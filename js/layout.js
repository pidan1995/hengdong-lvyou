/* ==========================================================================
 * 寻味衡东 · 全站公共布局与交互 window.HengdongUI
 * --------------------------------------------------------------------------
 * 在 DOMContentLoaded 时自动完成：
 *   1. 依据 body[data-page] 注入顶部导航（#site-header）与页脚（#site-footer），
 *      并高亮当前页面；页面未放置占位容器时自动 prepend / append 到 body。
 *   2. 注入移动端导航抽屉、返回顶部按钮、全局「我的衡东行程单」侧滑抽屉、
 *      Toast 容器与「跳到主要内容」无障碍链接。
 *   3. 订阅 window.HengdongStore，实时更新导航栏行程计数与抽屉内容；
 *      抽屉内支持删除单项、二次确认清空、一键复制文本行程单、跳转 guide.html。
 *   4. 挂载 window.HengdongUI = { showToast, openTripDrawer, closeTripDrawer,
 *      escapeHtml, observeReveals }。
 *
 * 依赖加载顺序：js/data/registry.js → js/store.js → js/modal.js → js/layout.js
 * 兼容性：纯原生脚本，无模块语法、无网络请求，可直接以 file:// 打开。
 * ========================================================================== */
(function (global) {
  'use strict';

  // 让 CSS 中的 .has-js .reveal 渐入规则生效；脚本未加载时内容仍默认可见。
  document.documentElement.classList.add('has-js');

  /* ----------------------------- 站点配置 ----------------------------- */

  var SITE_NAME = '寻味衡东';
  var SITE_TAGLINE = '湘南烟火 · 土菜之乡';

  var PAGES = [
    { id: 'home', label: '首页', href: 'index.html' },
    { id: 'attractions', label: '锦绣景点', href: 'attractions.html' },
    { id: 'celebrities', label: '衡东名人', href: 'celebrities.html' },
    { id: 'cuisine', label: '衡东土菜', href: 'cuisine.html' },
    { id: 'heritage', label: '非遗人文', href: 'heritage.html' },
    { id: 'guide', label: '旅游攻略', href: 'guide.html' }
  ];

  var MOBILE_BREAKPOINT = 900;

  var ICON_TRIP =
    '<svg class="trip-trigger__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<rect x="4" y="3" width="16" height="18" rx="2.5"></rect>' +
    '<path d="M8 8h8M8 12h8M8 16h5"></path></svg>';

  var ICON_ARROW_UP =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<path d="M12 19V5"></path><path d="M5 12l7-7 7 7"></path></svg>';

  /* ----------------------------- 模块状态 ----------------------------- */

  var initialized = false;
  var currentPage = 'home';
  var store = null;

  var mobileNavBackdrop = null;
  var mobileNavDrawer = null;
  var mobileNavIsOpen = false;
  var lastNavTrigger = null;

  var tripBackdrop = null;
  var tripDrawer = null;
  var tripBody = null;
  var tripClearBtn = null;
  var tripIsOpen = false;
  var lastTripTrigger = null;

  var toastContainer = null;
  var backToTopBtn = null;

  var clearArmed = false;
  var clearArmTimer = null;

  var revealObserver = null;
  var revealMutationObserver = null;

  /* ----------------------------- 基础工具 ----------------------------- */

  var ESCAPE_MAP = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  };

  function escapeHtml(value) {
    if (value === undefined || value === null) return '';
    return String(value).replace(/[&<>"']/g, function (ch) {
      return ESCAPE_MAP[ch];
    });
  }

  function prefersReducedMotion() {
    return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function focusQuietly(el) {
    if (!el || typeof el.focus !== 'function') return;
    try {
      el.focus({ preventScroll: true });
    } catch (err) {
      el.focus();
    }
  }

  function restartAnimation(el, className) {
    if (!el || !el.classList) return;
    el.classList.remove(className);
    // 强制重排以重启动画
    void el.offsetWidth;
    el.classList.add(className);
  }

  function pageById(id) {
    for (var i = 0; i < PAGES.length; i++) {
      if (PAGES[i].id === id) return PAGES[i];
    }
    return PAGES[0];
  }

  function resolvePage() {
    var raw = document.body && document.body.dataset ? document.body.dataset.page : '';
    var id = raw ? String(raw).trim().toLowerCase() : '';
    for (var i = 0; i < PAGES.length; i++) {
      if (PAGES[i].id === id) return id;
    }
    // 未声明 data-page 时按当前文件名兜底
    var path = global.location && global.location.pathname ? global.location.pathname : '';
    var file = path.split('/').pop().toLowerCase();
    var map = {
      'index.html': 'home',
      'attractions.html': 'attractions',
      'celebrities.html': 'celebrities',
      'cuisine.html': 'cuisine',
      'heritage.html': 'heritage',
      'guide.html': 'guide'
    };
    return map[file] || 'home';
  }

  /* -------------------------- 滚动锁定（与弹窗共享） -------------------------- */

  function lockScroll() {
    var lock = global.__hengdongScrollLock = global.__hengdongScrollLock || {
      count: 0,
      overflow: '',
      paddingRight: ''
    };
    if (lock.count === 0) {
      var body = document.body;
      var scrollbar = global.innerWidth - document.documentElement.clientWidth;
      lock.overflow = body.style.overflow;
      lock.paddingRight = body.style.paddingRight;
      body.style.overflow = 'hidden';
      if (scrollbar > 0) {
        var current = parseFloat(global.getComputedStyle(body).paddingRight) || 0;
        body.style.paddingRight = (current + scrollbar) + 'px';
      }
    }
    lock.count += 1;
  }

  function unlockScroll() {
    var lock = global.__hengdongScrollLock;
    if (!lock || lock.count <= 0) return;
    lock.count -= 1;
    if (lock.count === 0) {
      var body = document.body;
      body.style.overflow = lock.overflow;
      body.style.paddingRight = lock.paddingRight;
    }
  }

  /* ----------------------------- 焦点圈定 ----------------------------- */

  var FOCUSABLE_SELECTOR = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])'
  ].join(',');

  function getFocusable(container) {
    if (!container) return [];
    var nodes = container.querySelectorAll(FOCUSABLE_SELECTOR);
    var list = [];
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      if (node.getClientRects().length === 0) continue;
      list.push(node);
    }
    return list;
  }

  function trapFocus(event, container) {
    var focusable = getFocusable(container);
    if (focusable.length === 0) {
      event.preventDefault();
      return;
    }
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    var active = document.activeElement;

    if (event.shiftKey) {
      if (active === first || !container.contains(active)) {
        event.preventDefault();
        focusQuietly(last);
      }
    } else if (active === last || !container.contains(active)) {
      event.preventDefault();
      focusQuietly(first);
    }
  }

  /* ----------------------------- 顶部导航 ----------------------------- */

  function navLinksHtml(current, linkClass, activeClass) {
    var html = '';
    for (var i = 0; i < PAGES.length; i++) {
      var page = PAGES[i];
      var active = page.id === current;
      html +=
        '<li><a class="' + linkClass + (active ? ' ' + activeClass : '') + '" href="' + page.href + '"' +
        (active ? ' aria-current="page"' : '') + '>' + escapeHtml(page.label) + '</a></li>';
    }
    return html;
  }

  function ensurePlaceholder(id, tagName, prepend) {
    var el = document.getElementById(id);
    if (el) return el;
    el = document.createElement(tagName);
    el.id = id;
    if (prepend) {
      document.body.insertBefore(el, document.body.firstChild);
    } else {
      document.body.appendChild(el);
    }
    return el;
  }

  function renderHeader() {
    var header = ensurePlaceholder('site-header', 'header', true);
    header.classList.add('site-header');

    header.innerHTML =
      '<div class="container site-header__inner">' +
        '<a class="brand" href="index.html" aria-label="' + escapeHtml(SITE_NAME) + ' · 返回首页">' +
          '<span class="brand__seal" aria-hidden="true">衡东</span>' +
          '<span class="brand__text">' +
            '<span class="brand__title">' + escapeHtml(SITE_NAME) + '</span>' +
            '<span class="brand__tagline">' + escapeHtml(SITE_TAGLINE) + '</span>' +
          '</span>' +
        '</a>' +
        '<nav class="site-nav" aria-label="主导航">' +
          '<ul class="site-nav__list">' + navLinksHtml(currentPage, 'site-nav__link', 'is-active') + '</ul>' +
        '</nav>' +
        '<div class="site-header__actions">' +
          '<button type="button" class="trip-trigger" data-trip-open aria-controls="trip-drawer" aria-haspopup="dialog">' +
            ICON_TRIP +
            '<span class="trip-trigger__label">我的行程单</span>' +
            '<span class="trip-badge is-empty" data-trip-count>0</span>' +
          '</button>' +
          '<button type="button" class="nav-toggle" data-nav-toggle aria-expanded="false" aria-controls="mobile-nav-drawer" aria-label="打开导航菜单">' +
            '<span class="nav-toggle__bar"></span>' +
            '<span class="nav-toggle__bar"></span>' +
            '<span class="nav-toggle__bar"></span>' +
          '</button>' +
        '</div>' +
      '</div>';
  }

  function renderSkipLink() {
    var main = document.querySelector('main');
    if (!main) return;
    if (!main.id) main.id = 'main-content';

    var link = document.createElement('a');
    link.className = 'skip-link';
    link.href = '#' + main.id;
    link.textContent = '跳到主要内容';

    var header = document.getElementById('site-header');
    if (header && header.parentNode) {
      header.insertAdjacentElement('afterend', link);
    } else {
      document.body.insertBefore(link, document.body.firstChild);
    }
  }

  /* ----------------------------- 页脚 ----------------------------- */

  function renderFooter() {
    var footer = ensurePlaceholder('site-footer', 'footer', false);
    footer.classList.add('site-footer');

    var year = new Date().getFullYear();
    var navHtml = '';
    for (var i = 0; i < PAGES.length; i++) {
      var page = PAGES[i];
      navHtml +=
        '<li><a href="' + page.href + '"' +
        (page.id === currentPage ? ' aria-current="page"' : '') + '>' + escapeHtml(page.label) + '</a></li>';
    }

    footer.innerHTML =
      '<div class="container site-footer__grid">' +
        '<div class="site-footer__col site-footer__about">' +
          '<a class="site-footer__brand" href="index.html" aria-label="' + escapeHtml(SITE_NAME) + ' · 返回首页">' +
            '<span class="site-footer__seal" aria-hidden="true">衡东</span>' +
            '<span class="site-footer__brand-name">' + escapeHtml(SITE_NAME) + '</span>' +
          '</a>' +
          '<p class="site-footer__desc">衡东，湘南一隅的烟火小城：洣水绕城、名人生根、土菜飘香。这里既有元帅故里的红色记忆，也有市井灶台边的热辣鲜香，等你循着味道慢慢走来。</p>' +
          '<p class="site-footer__highlights">' +
            '<span>中国土菜名县</span>' +
            '<span>元帅故里</span>' +
            '<span>洣水百里画廊</span>' +
          '</p>' +
        '</div>' +
        '<nav class="site-footer__col" aria-label="页脚快速导航">' +
          '<h2 class="site-footer__title">快速导航</h2>' +
          '<ul class="site-footer__links">' + navHtml + '</ul>' +
        '</nav>' +
        '<div class="site-footer__col site-footer__tips">' +
          '<h2 class="site-footer__title">文旅特色提示</h2>' +
          '<ul class="site-footer__tips-list">' +
            '<li><strong>中国土菜名县</strong>：黄贡椒炒肉、三樟黄椒、石湾脆肚……一县之味，鲜辣入魂。</li>' +
            '<li><strong>元帅故里</strong>：走进罗荣桓元帅故居，触摸湘南红色记忆。</li>' +
            '<li><strong>洣水百里画廊</strong>：一江碧水串起青山古镇，四季皆可入画。</li>' +
          '</ul>' +
        '</div>' +
      '</div>' +
      '<div class="site-footer__bottom">' +
        '<div class="container site-footer__bottom-inner">' +
          '<p>© ' + year + ' ' + escapeHtml(SITE_NAME) + ' · 衡东旅游文旅展示网站</p>' +
          '<p>湘南烟火气 · 寻味衡东来 · 本站内容仅供文旅信息展示</p>' +
        '</div>' +
      '</div>';
  }

  /* ----------------------------- 移动端导航 ----------------------------- */

  function renderMobileNav() {
    mobileNavBackdrop = document.createElement('div');
    mobileNavBackdrop.className = 'mobile-nav-backdrop';
    mobileNavBackdrop.setAttribute('aria-hidden', 'true');
    mobileNavBackdrop.addEventListener('click', function () {
      closeMobileNav();
    });

    mobileNavDrawer = document.createElement('aside');
    mobileNavDrawer.id = 'mobile-nav-drawer';
    mobileNavDrawer.className = 'mobile-nav-drawer';
    mobileNavDrawer.setAttribute('aria-hidden', 'true');
    mobileNavDrawer.setAttribute('aria-label', '移动端导航');
    mobileNavDrawer.innerHTML =
      '<div class="mobile-nav__header">' +
        '<a class="brand" href="index.html" aria-label="' + escapeHtml(SITE_NAME) + ' · 返回首页">' +
          '<span class="brand__seal" aria-hidden="true">衡东</span>' +
          '<span class="brand__text"><span class="brand__title">' + escapeHtml(SITE_NAME) + '</span></span>' +
        '</a>' +
        '<button type="button" class="mobile-nav__close" data-nav-close aria-label="关闭导航菜单">&times;</button>' +
      '</div>' +
      '<nav class="mobile-nav__body" aria-label="移动端主导航">' +
        '<ul class="mobile-nav__list">' + navLinksHtml(currentPage, 'mobile-nav__link', 'is-active') + '</ul>' +
      '</nav>' +
      '<div class="mobile-nav__footer">' +
        '<button type="button" class="btn btn-primary btn-block" data-trip-open aria-haspopup="dialog">' +
          ICON_TRIP +
          '<span>我的行程单</span>' +
          '<span class="trip-badge is-empty" data-trip-count>0</span>' +
        '</button>' +
        '<p class="mobile-nav__note">中国土菜名县 · 元帅故里 · 洣水百里画廊</p>' +
      '</div>';

    mobileNavDrawer.addEventListener('click', function (event) {
      var target = event.target;
      if (target && target.closest && target.closest('a[href]')) {
        closeMobileNav(false);
      }
    });

    document.body.appendChild(mobileNavBackdrop);
    document.body.appendChild(mobileNavDrawer);
  }

  function setNavToggleState(open) {
    var toggles = document.querySelectorAll('[data-nav-toggle]');
    for (var i = 0; i < toggles.length; i++) {
      toggles[i].setAttribute('aria-expanded', open ? 'true' : 'false');
      toggles[i].setAttribute('aria-label', open ? '关闭导航菜单' : '打开导航菜单');
    }
  }

  function openMobileNav() {
    if (!mobileNavDrawer) return;
    closeTripDrawer(false);
    lastNavTrigger = document.querySelector('[data-nav-toggle]');
    mobileNavBackdrop.classList.add('is-open');
    mobileNavBackdrop.setAttribute('aria-hidden', 'false');
    mobileNavDrawer.classList.add('is-open');
    mobileNavDrawer.setAttribute('aria-hidden', 'false');
    mobileNavIsOpen = true;
    setNavToggleState(true);
    lockScroll();

    var firstLink = mobileNavDrawer.querySelector('a[href]');
    if (firstLink) focusQuietly(firstLink);
  }

  function closeMobileNav(restoreFocus) {
    if (!mobileNavIsOpen || !mobileNavDrawer) return;
    mobileNavBackdrop.classList.remove('is-open');
    mobileNavDrawer.classList.remove('is-open');
    mobileNavIsOpen = false;
    setNavToggleState(false);
    unlockScroll();

    if (restoreFocus !== false && lastNavTrigger && document.contains(lastNavTrigger)) {
      focusQuietly(lastNavTrigger);
    }
    lastNavTrigger = null;

    mobileNavBackdrop.setAttribute('aria-hidden', 'true');
    mobileNavDrawer.setAttribute('aria-hidden', 'true');
  }

  function toggleMobileNav() {
    if (mobileNavIsOpen) closeMobileNav();
    else openMobileNav();
  }

  /* ----------------------------- 行程单抽屉 ----------------------------- */

  function renderTripDrawer() {
    tripBackdrop = document.createElement('div');
    tripBackdrop.className = 'trip-drawer-backdrop';
    tripBackdrop.id = 'trip-drawer-backdrop';
    tripBackdrop.setAttribute('aria-hidden', 'true');
    tripBackdrop.addEventListener('click', function () {
      closeTripDrawer();
    });

    tripDrawer = document.createElement('aside');
    tripDrawer.id = 'trip-drawer';
    tripDrawer.className = 'trip-drawer';
    tripDrawer.setAttribute('role', 'dialog');
    tripDrawer.setAttribute('aria-modal', 'true');
    tripDrawer.setAttribute('aria-labelledby', 'trip-drawer-title');
    tripDrawer.setAttribute('aria-hidden', 'true');
    tripDrawer.innerHTML =
      '<header class="trip-drawer__header">' +
        '<div class="trip-drawer__heading">' + ICON_TRIP +
          '<h2 class="trip-drawer__title" id="trip-drawer-title">我的衡东行程单</h2>' +
        '</div>' +
        '<button type="button" class="trip-drawer__close" data-trip-close aria-label="关闭行程单">&times;</button>' +
      '</header>' +
      '<div class="trip-drawer__body" data-trip-body></div>' +
      '<div class="trip-drawer__footer">' +
        '<div class="trip-drawer__actions">' +
          '<button type="button" class="btn btn-primary btn-sm" data-trip-copy>复制文本行程单</button>' +
          '<button type="button" class="btn btn-secondary btn-sm" data-trip-clear>清空行程单</button>' +
        '</div>' +
        '<a class="btn btn-jade btn-sm btn-block" href="guide.html">前往旅游攻略 · 规划路线</a>' +
        '<p class="trip-drawer__hint">行程单保存在当前浏览器本地，刷新或关闭页面后仍会保留。</p>' +
      '</div>';

    tripBody = tripDrawer.querySelector('[data-trip-body]');
    tripClearBtn = tripDrawer.querySelector('[data-trip-clear]');

    tripDrawer.addEventListener('click', handleTripDrawerClick);

    document.body.appendChild(tripBackdrop);
    document.body.appendChild(tripDrawer);
  }

  function tripItemHtml(type, item) {
    var metaParts = [];
    if (type === 'attractions') {
      if (item.category) metaParts.push(escapeHtml(item.category));
      if (item.location) metaParts.push(escapeHtml(item.location));
      if (item.duration) metaParts.push(escapeHtml(item.duration));
    } else {
      if (item.town) metaParts.push(escapeHtml(item.town));
      if (item.spice > 0) metaParts.push('辣度 ' + escapeHtml(item.spice) + '/5 级');
    }

    var name = item.name === undefined || item.name === null ? '' : String(item.name);
    var id = item.id === undefined || item.id === null ? '' : String(item.id);

    return (
      '<li class="trip-item">' +
        '<div class="trip-item__main">' +
          '<p class="trip-item__name">' + escapeHtml(name) + '</p>' +
          (metaParts.length ? '<p class="trip-item__meta">' + metaParts.join(' · ') + '</p>' : '') +
        '</div>' +
        '<button type="button" class="trip-item__remove" data-trip-remove="' + escapeHtml(id) + '" ' +
          'data-trip-type="' + type + '" aria-label="从行程单移除 ' + escapeHtml(name) + '">移除</button>' +
      '</li>'
    );
  }

  function renderTripContent(attractions, dishes) {
    if (!tripBody) return;

    if (attractions.length === 0 && dishes.length === 0) {
      tripBody.innerHTML =
        '<div class="trip-empty">' +
          '<p class="trip-empty__title">行程单还是空的</p>' +
          '<p class="trip-empty__text">逛逛景点与土菜，点击「加入行程单」，把心动的地方和味道收进来。</p>' +
          '<div class="trip-empty__links">' +
            '<a class="btn btn-secondary btn-sm" href="attractions.html">去看锦绣景点</a>' +
            '<a class="btn btn-secondary btn-sm" href="cuisine.html">去寻衡东土菜</a>' +
          '</div>' +
        '</div>';
      return;
    }

    var html = '';

    if (attractions.length > 0) {
      var spotItems = '';
      for (var i = 0; i < attractions.length; i++) {
        spotItems += tripItemHtml('attractions', attractions[i]);
      }
      html +=
        '<section class="trip-group trip-group--attractions" aria-label="已选景点">' +
          '<h3 class="trip-group__title">锦绣景点<span class="trip-group__count">' + attractions.length + '</span></h3>' +
          '<ul class="trip-list">' + spotItems + '</ul>' +
        '</section>';
    }

    if (dishes.length > 0) {
      var dishItems = '';
      for (var j = 0; j < dishes.length; j++) {
        dishItems += tripItemHtml('dishes', dishes[j]);
      }
      html +=
        '<section class="trip-group trip-group--dishes" aria-label="已选土菜">' +
          '<h3 class="trip-group__title">衡东土菜<span class="trip-group__count">' + dishes.length + '</span></h3>' +
          '<ul class="trip-list">' + dishItems + '</ul>' +
        '</section>';
    }

    tripBody.innerHTML = html;
  }

  function syncTripUI() {
    var state = store && typeof store.getAll === 'function' ? store.getAll() : { attractions: [], dishes: [] };
    var attractions = Array.isArray(state.attractions) ? state.attractions : [];
    var dishes = Array.isArray(state.dishes) ? state.dishes : [];
    var total = attractions.length + dishes.length;

    var badges = document.querySelectorAll('[data-trip-count]');
    for (var i = 0; i < badges.length; i++) {
      var badge = badges[i];
      var previous = badge.getAttribute('data-count-value');
      var nextValue = String(total);
      badge.textContent = nextValue;
      badge.setAttribute('data-count-value', nextValue);
      badge.classList.toggle('is-empty', total === 0);
      badge.setAttribute('aria-hidden', 'true');
      if (previous !== null && previous !== nextValue) {
        restartAnimation(badge, 'is-bump');
      }
    }

    var triggers = document.querySelectorAll('[data-trip-open]');
    for (var k = 0; k < triggers.length; k++) {
      triggers[k].setAttribute(
        'aria-label',
        total > 0 ? '打开我的衡东行程单，当前已选 ' + total + ' 项' : '打开我的衡东行程单，当前为空'
      );
    }

    disarmClear();
    renderTripContent(attractions, dishes);
  }

  function disarmClear() {
    if (clearArmTimer) {
      clearTimeout(clearArmTimer);
      clearArmTimer = null;
    }
    clearArmed = false;
    if (tripClearBtn) {
      tripClearBtn.textContent = '清空行程单';
      tripClearBtn.classList.remove('is-active');
      tripClearBtn.removeAttribute('data-armed');
    }
  }

  function armClear() {
    clearArmed = true;
    if (tripClearBtn) {
      tripClearBtn.textContent = '再点一次确认清空';
      tripClearBtn.classList.add('is-active');
      tripClearBtn.setAttribute('data-armed', 'true');
    }
    clearArmTimer = setTimeout(disarmClear, 3200);
  }

  function handleRemoveItem(type, id) {
    if (!store) return;
    var state = store.getAll();
    var list = state[type] && Array.isArray(state[type]) ? state[type] : [];
    var name = '';
    for (var i = 0; i < list.length; i++) {
      if (String(list[i].id) === String(id)) {
        name = list[i].name || '';
        break;
      }
    }
    var removed = store.remove(type, id);
    if (removed) {
      showToast(name ? '已从行程单移除「' + name + '」' : '已从行程单移除', 'info');
    }
  }

  function handleClearClick() {
    if (!store) return;
    var total = store.count();
    if (total === 0) {
      showToast('行程单已经是空的', 'info');
      return;
    }
    if (!clearArmed) {
      armClear();
      return;
    }
    disarmClear();
    store.clear();
    showToast('已清空行程单', 'success');
  }

  function copyText(text, done) {
    var previousFocus = document.activeElement;

    function finish(ok) {
      if (previousFocus && typeof previousFocus.focus === 'function' && document.contains(previousFocus)) {
        focusQuietly(previousFocus);
      }
      done(ok);
    }

    function fallback() {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', 'readonly');
      area.style.position = 'fixed';
      area.style.top = '-1000px';
      area.style.left = '-1000px';
      area.style.opacity = '0';
      document.body.appendChild(area);

      var ok = false;
      try {
        area.focus();
        area.select();
        area.setSelectionRange(0, text.length);
        ok = !!(document.execCommand && document.execCommand('copy'));
      } catch (err) {
        ok = false;
      }
      if (area.parentNode) area.parentNode.removeChild(area);
      finish(ok);
    }

    if (global.navigator && global.navigator.clipboard && typeof global.navigator.clipboard.writeText === 'function') {
      try {
        global.navigator.clipboard.writeText(text).then(function () {
          finish(true);
        }, function () {
          fallback();
        });
      } catch (err) {
        fallback();
      }
    } else {
      fallback();
    }
  }

  function handleCopyClick() {
    if (!store) return;
    if (store.count() === 0) {
      showToast('行程单还是空的，先挑几个心动的地方与味道吧', 'warn');
      return;
    }
    var text = store.exportText();
    copyText(text, function (ok) {
      if (ok) {
        showToast('行程文本已复制，可粘贴到攻略或聊天里', 'success');
      } else {
        showToast('复制没有成功，请再点一次试试', 'warn');
      }
    });
  }

  function handleTripDrawerClick(event) {
    var target = event.target;
    if (!target || !target.closest) return;

    var removeBtn = target.closest('[data-trip-remove]');
    if (removeBtn && tripDrawer.contains(removeBtn)) {
      handleRemoveItem(removeBtn.getAttribute('data-trip-type'), removeBtn.getAttribute('data-trip-remove'));
      return;
    }

    if (target.closest('[data-trip-copy]')) {
      handleCopyClick();
      return;
    }

    if (target.closest('[data-trip-clear]')) {
      handleClearClick();
      return;
    }

    if (target.closest('[data-trip-close]')) {
      closeTripDrawer();
    }
  }

  function openTripDrawer() {
    if (!tripDrawer) return;
    closeMobileNav(false);

    lastTripTrigger = document.activeElement && document.activeElement.closest
      ? document.activeElement.closest('[data-trip-open]')
      : null;

    tripBackdrop.classList.add('is-open');
    tripBackdrop.setAttribute('aria-hidden', 'false');
    tripDrawer.classList.add('is-open');
    tripDrawer.setAttribute('aria-hidden', 'false');
    tripIsOpen = true;
    lockScroll();

    var closeBtn = tripDrawer.querySelector('.trip-drawer__close');
    if (closeBtn) focusQuietly(closeBtn);
  }

  function closeTripDrawer(restoreFocus) {
    if (!tripIsOpen || !tripDrawer) return;
    disarmClear();

    tripBackdrop.classList.remove('is-open');
    tripDrawer.classList.remove('is-open');
    tripIsOpen = false;
    unlockScroll();

    if (restoreFocus !== false && lastTripTrigger && document.contains(lastTripTrigger)) {
      focusQuietly(lastTripTrigger);
    }
    lastTripTrigger = null;

    tripBackdrop.setAttribute('aria-hidden', 'true');
    tripDrawer.setAttribute('aria-hidden', 'true');
  }

  /* ----------------------------- Toast ----------------------------- */

  function ensureToastContainer() {
    var existing = document.getElementById('toast-container');
    if (existing) {
      toastContainer = existing;
      if (!toastContainer.classList.contains('toast-container')) {
        toastContainer.classList.add('toast-container');
      }
      return;
    }
    toastContainer = document.createElement('div');
    toastContainer.id = 'toast-container';
    toastContainer.className = 'toast-container';
    toastContainer.setAttribute('role', 'region');
    toastContainer.setAttribute('aria-live', 'polite');
    toastContainer.setAttribute('aria-label', '操作提示');
    document.body.appendChild(toastContainer);
  }

  /**
   * 轻量提示。type 可选 'info' | 'success' | 'warn'。
   * @param {string} message
   * @param {string} [type]
   */
  function showToast(message, type) {
    if (!document.body) return null;
    ensureToastContainer();

    var toast = document.createElement('div');
    var variant = '';
    if (type === 'success') variant = ' toast--success';
    else if (type === 'warn' || type === 'error') variant = ' toast--warn';
    toast.className = 'toast' + variant;
    toast.setAttribute('role', type === 'warn' || type === 'error' ? 'alert' : 'status');

    var text = message === undefined || message === null ? '' : String(message);
    toast.textContent = text;
    toastContainer.appendChild(toast);

    var duration = 2600 + Math.min(1400, text.length * 28);
    setTimeout(function () {
      toast.classList.add('is-leaving');
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 260);
    }, duration);

    return toast;
  }

  /* ----------------------------- 返回顶部 ----------------------------- */

  function scrollToTop() {
    try {
      global.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    } catch (err) {
      global.scrollTo(0, 0);
    }
  }

  function renderBackToTop() {
    backToTopBtn = document.createElement('button');
    backToTopBtn.type = 'button';
    backToTopBtn.className = 'back-to-top';
    backToTopBtn.setAttribute('data-back-to-top', '');
    backToTopBtn.setAttribute('aria-label', '返回顶部');
    backToTopBtn.innerHTML = ICON_ARROW_UP;
    backToTopBtn.addEventListener('click', scrollToTop);
    document.body.appendChild(backToTopBtn);

    var ticking = false;

    function update() {
      ticking = false;
      var y = global.pageYOffset || document.documentElement.scrollTop || 0;
      if (backToTopBtn) {
        backToTopBtn.classList.toggle('is-visible', y > 420);
      }
      var header = document.getElementById('site-header');
      if (header) {
        header.classList.toggle('is-scrolled', y > 8);
      }
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      if (typeof global.requestAnimationFrame === 'function') {
        global.requestAnimationFrame(update);
      } else {
        update();
      }
    }

    global.addEventListener('scroll', onScroll, { passive: true });
    update();
  }

  /* ----------------------------- 滚动渐入 ----------------------------- */

  function ensureRevealObserver() {
    if (revealObserver) return revealObserver;
    if (typeof global.IntersectionObserver !== 'function') return null;

    revealObserver = new global.IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        var entry = entries[i];
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    }, {
      root: null,
      rootMargin: '0px 0px -6% 0px',
      threshold: 0.06
    });

    return revealObserver;
  }

  /**
   * 为 scope 内所有尚未显示的 .reveal 元素注册进入视口渐入动画。
   * 页面动态渲染卡片后请调用 HengdongUI.observeReveals()（或传入新节点）。
   * @param {Element|Document} [scope]
   * @returns {number} 本次观察/显示的元素数量
   */
  function observeReveals(scope) {
    var root = scope && typeof scope.querySelectorAll === 'function' ? scope : document;
    var candidates = [];

    if (root !== document && root.nodeType === 1 && root.classList && root.classList.contains('reveal') && !root.classList.contains('is-visible')) {
      candidates.push(root);
    }

    var found = root.querySelectorAll('.reveal:not(.is-visible)');
    for (var i = 0; i < found.length; i++) {
      candidates.push(found[i]);
    }

    var observer = ensureRevealObserver();
    for (var j = 0; j < candidates.length; j++) {
      var el = candidates[j];
      if (observer) {
        observer.observe(el);
      } else {
        el.classList.add('is-visible');
      }
    }
    return candidates.length;
  }

  function startRevealMutationObserver() {
    if (revealMutationObserver) return;
    if (typeof global.MutationObserver !== 'function' || !document.body) return;

    revealMutationObserver = new global.MutationObserver(function (mutations) {
      var needsScan = false;
      for (var i = 0; i < mutations.length && !needsScan; i++) {
        var added = mutations[i].addedNodes;
        for (var j = 0; j < added.length; j++) {
          var node = added[j];
          if (node.nodeType !== 1) continue;
          if (node.classList.contains('reveal') || node.querySelector('.reveal')) {
            needsScan = true;
            break;
          }
        }
      }
      if (needsScan) observeReveals(document);
    });

    revealMutationObserver.observe(document.body, { childList: true, subtree: true });
  }

  /* ----------------------------- 全局事件 ----------------------------- */

  function onDocumentClick(event) {
    var target = event.target;
    if (!target || !target.closest) return;

    var tripOpener = target.closest('[data-trip-open]');
    if (tripOpener) {
      event.preventDefault();
      openTripDrawer();
      return;
    }

    var tripCloser = target.closest('[data-trip-close]');
    if (tripCloser && tripDrawer && tripDrawer.contains(tripCloser)) {
      event.preventDefault();
      closeTripDrawer();
      return;
    }

    var navToggle = target.closest('[data-nav-toggle]');
    if (navToggle) {
      event.preventDefault();
      toggleMobileNav();
      return;
    }

    var navCloser = target.closest('[data-nav-close]');
    if (navCloser && mobileNavDrawer && mobileNavDrawer.contains(navCloser)) {
      event.preventDefault();
      closeMobileNav();
    }
  }

  function onDocumentKeydown(event) {
    var key = event.key;

    if (key === 'Escape' || key === 'Esc') {
      // 弹窗层级更高：弹窗打开时由 modal.js 自行处理 ESC
      if (global.HengdongModal && typeof global.HengdongModal.isOpen === 'function' && global.HengdongModal.isOpen()) {
        return;
      }
      if (tripIsOpen) {
        event.preventDefault();
        closeTripDrawer();
        return;
      }
      if (mobileNavIsOpen) {
        event.preventDefault();
        closeMobileNav();
      }
      return;
    }

    if (key === 'Tab') {
      if (tripIsOpen && tripDrawer) {
        trapFocus(event, tripDrawer);
      } else if (mobileNavIsOpen && mobileNavDrawer) {
        trapFocus(event, mobileNavDrawer);
      }
    }
  }

  function bindEvents() {
    document.addEventListener('click', onDocumentClick);
    document.addEventListener('keydown', onDocumentKeydown);

    global.addEventListener('resize', function () {
      if (mobileNavIsOpen && global.innerWidth > MOBILE_BREAKPOINT) {
        closeMobileNav(false);
      }
    });
  }

  function bindStore() {
    store = global.HengdongStore || null;
    if (store && typeof store.subscribe === 'function') {
      store.subscribe(function () {
        syncTripUI();
      });
    }
    syncTripUI();
  }

  /* ----------------------------- 初始化 ----------------------------- */

  function init() {
    if (initialized || global.__hengdongLayoutInitialized || !document.body) return;
    initialized = true;
    global.__hengdongLayoutInitialized = true;

    currentPage = resolvePage();
    document.body.classList.add('page-' + currentPage);

    // 先暴露接口，页面脚本在后续 DOMContentLoaded 回调中即可直接调用
    global.HengdongUI = {
      showToast: showToast,
      openTripDrawer: openTripDrawer,
      closeTripDrawer: closeTripDrawer,
      escapeHtml: escapeHtml,
      observeReveals: observeReveals
    };

    renderHeader();
    renderSkipLink();
    renderFooter();
    renderMobileNav();
    renderTripDrawer();
    ensureToastContainer();
    renderBackToTop();
    bindEvents();
    bindStore();

    observeReveals(document);
    startRevealMutationObserver();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
