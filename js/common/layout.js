(function (global) {
  "use strict";

  var layout = global.HengdongLayout || (global.HengdongLayout = {});
  var utils = global.HengdongUtils || {};
  var escapeHtml = typeof utils.escapeHtml === "function" ? utils.escapeHtml : function (value) {
    if (value === null || value === undefined) {
      return "";
    }
    return String(value).replace(/[&<>"']/g, function (character) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[character];
    });
  };
  var createIconSvg = typeof utils.createIconSvg === "function" ? utils.createIconSvg : function () {
    return "";
  };

  var NAV_ITEMS = [
    { key: "home", label: "首页", href: "index.html" },
    { key: "attractions", label: "精选景点", href: "attractions.html" }
  ];

  var MOBILE_BREAKPOINT = 768;
  var initialized = false;
  var drawerRefs = {
    toggle: null,
    drawer: null,
    backdrop: null,
    closeButton: null,
    lastFocused: null
  };

  function getCurrentPageKey() {
    var body = document.body;
    var page = body && body.getAttribute ? String(body.getAttribute("data-page") || "") : "";
    if (page === "home" || page === "attractions" || page === "detail") {
      return page;
    }
    var pathname = "";
    try {
      pathname = global.location ? String(global.location.pathname || "") : "";
    } catch (error) {
      pathname = "";
    }
    var fileName = pathname.split("/").pop() || "";
    if (fileName === "attractions.html") {
      return "attractions";
    }
    if (fileName === "attraction-detail.html") {
      return "detail";
    }
    if (fileName === "index.html" || fileName === "") {
      return "home";
    }
    return page;
  }

  function getActiveNavKey(pageKey) {
    if (pageKey === "detail") {
      return "attractions";
    }
    return pageKey;
  }

  function renderHeader() {
    var mount = document.getElementById("site-header");
    if (!mount) {
      return;
    }
    mount.classList.add("site-header");
    var activeKey = getActiveNavKey(getCurrentPageKey());

    var navLinks = NAV_ITEMS.map(function (item) {
      var isActive = item.key === activeKey;
      var activeClass = isActive ? " is-active" : "";
      var currentAttr = isActive ? ' aria-current="page"' : "";
      return '<li class="site-nav__item"><a class="site-nav__link' + activeClass + '" href="' + escapeHtml(item.href) + '"' + currentAttr + ">" + escapeHtml(item.label) + "</a></li>";
    }).join("");

    var mobileLinks = NAV_ITEMS.map(function (item) {
      var isActive = item.key === activeKey;
      var activeClass = isActive ? " is-active" : "";
      var currentAttr = isActive ? ' aria-current="page"' : "";
      return '<li><a class="mobile-nav__link' + activeClass + '" href="' + escapeHtml(item.href) + '"' + currentAttr + "><span>" + escapeHtml(item.label) + "</span>" + createIconSvg("arrowRight") + "</a></li>";
    }).join("");

    mount.innerHTML = [
      '<div class="site-header__inner container">',
      '  <a class="brand" href="index.html" aria-label="衡东旅游首页">',
      '    <span class="brand__seal" aria-hidden="true">衡东</span>',
      '    <span class="brand__text">',
      '      <span class="brand__name">衡东旅游</span>',
      '      <span class="brand__tagline">湖湘山水人文志</span>',
      "    </span>",
      "  </a>",
      '  <nav class="site-nav" aria-label="主导航">',
      '    <ul class="site-nav__list">' + navLinks + "</ul>",
      "  </nav>",
      '  <div class="site-header__actions">',
      '    <a class="btn btn--outline btn--sm site-header__cta" href="attractions.html">寻访衡东</a>',
      '    <button type="button" class="nav-toggle" aria-controls="mobile-drawer" aria-expanded="false" aria-label="打开导航菜单">' + createIconSvg("menu") + "</button>",
      "  </div>",
      "</div>",
      '<div class="mobile-drawer-backdrop" data-drawer-backdrop aria-hidden="true"></div>',
      '<aside class="mobile-drawer" id="mobile-drawer" aria-label="移动端导航" aria-hidden="true">',
      '  <div class="mobile-drawer__head">',
      '    <a class="brand brand--drawer" href="index.html" aria-label="衡东旅游首页">',
      '      <span class="brand__seal" aria-hidden="true">衡东</span>',
      '      <span class="brand__text">',
      '        <span class="brand__name">衡东旅游</span>',
      '        <span class="brand__tagline">湖湘山水人文志</span>',
      "      </span>",
      "    </a>",
      '    <button type="button" class="mobile-drawer__close" aria-label="关闭导航菜单">' + createIconSvg("close") + "</button>",
      "  </div>",
      '  <nav class="mobile-nav" aria-label="移动端主导航">',
      '    <ul class="mobile-nav__list">' + mobileLinks + "</ul>",
      "  </nav>",
      '  <div class="mobile-drawer__foot">',
      '    <p class="mobile-drawer__note">洣水汤汤，文脉绵长。从红色荣桓到古镇吴集，慢慢走读衡东。</p>',
      '    <a class="btn btn--primary mobile-drawer__cta" href="attractions.html">浏览全部精选景点' + createIconSvg("arrowRight") + "</a>",
      "  </div>",
      "</aside>"
    ].join("\n");
  }

  function renderFooter() {
    var mount = document.getElementById("site-footer");
    if (!mount) {
      return;
    }
    mount.classList.add("site-footer");
    var activeKey = getActiveNavKey(getCurrentPageKey());

    var navLinks = NAV_ITEMS.map(function (item) {
      var isActive = item.key === activeKey;
      var activeClass = isActive ? " is-active" : "";
      var currentAttr = isActive ? ' aria-current="page"' : "";
      return '<li><a class="site-footer__link' + activeClass + '" href="' + escapeHtml(item.href) + '"' + currentAttr + ">" + escapeHtml(item.label) + "</a></li>";
    }).join("");

    mount.innerHTML = [
      '<div class="site-footer__inner container">',
      '  <div class="site-footer__grid">',
      '    <div class="site-footer__brand">',
      '      <a class="brand" href="index.html" aria-label="衡东旅游首页">',
      '        <span class="brand__seal" aria-hidden="true">衡东</span>',
      '        <span class="brand__text">',
      '          <span class="brand__name">衡东旅游</span>',
      '          <span class="brand__tagline">湖湘山水人文志</span>',
      "        </span>",
      "      </a>",
      '      <p class="site-footer__intro">洣水汤汤，文脉绵长。这里汇集衡东红色人文、自然奇观、生态湿地与古镇风物，带你以从容步履读懂湖湘山水。</p>',
      "    </div>",
      '    <div class="site-footer__col">',
      '      <h2 class="site-footer__heading">页面导航</h2>',
      '      <ul class="site-footer__list">' + navLinks + "</ul>",
      "    </div>",
      '    <div class="site-footer__col">',
      '      <h2 class="site-footer__heading">衡东出行速记</h2>',
      '      <ul class="site-footer__list site-footer__list--tips">',
      '        <li class="site-footer__tip"><span class="site-footer__tip-label">高铁接驳</span><span>乘高铁至衡山西站或衡阳东站，转乘班车或出租车至衡东县城，再换乘乡镇班车前往各景点。</span></li>',
      '        <li class="site-footer__tip"><span class="site-footer__tip-label">自驾建议</span><span>建议以衡东县城为落脚点，按荣桓镇、吴集镇、三樟镇方向分段游览，山区与村道注意减速慢行。</span></li>',
      '        <li class="site-footer__tip"><span class="site-footer__tip-label">游览提示</span><span>纪念馆与旧址开放时间以现场公告为准，节假日请提前确认并错峰出行。</span></li>',
      "      </ul>",
      "    </div>",
      "  </div>",
      '  <div class="site-footer__bottom">',
      '    <p class="site-footer__copyright">版权所有 2026 衡东旅游 · 湖湘山水人文志</p>',
      '    <p class="site-footer__disclaimer">景点开放与交通信息以官方最新公告为准，出行前请提前确认。</p>',
      "  </div>",
      "</div>"
    ].join("\n");
  }

  function setDrawerInert(drawer, isInert) {
    if ("inert" in drawer) {
      drawer.inert = isInert;
    }
  }

  function openDrawer() {
    var drawer = drawerRefs.drawer;
    var backdrop = drawerRefs.backdrop;
    var toggle = drawerRefs.toggle;
    if (!drawer || !backdrop || !toggle || drawer.classList.contains("is-open")) {
      return;
    }
    drawerRefs.lastFocused = document.activeElement;
    drawer.classList.add("is-open");
    backdrop.classList.add("is-visible");
    document.body.classList.add("nav-open");
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "关闭导航菜单");
    drawer.setAttribute("aria-hidden", "false");
    backdrop.setAttribute("aria-hidden", "false");
    setDrawerInert(drawer, false);
    if (drawerRefs.closeButton) {
      drawerRefs.closeButton.focus();
    }
  }

  function closeDrawer(restoreFocus) {
    var drawer = drawerRefs.drawer;
    var backdrop = drawerRefs.backdrop;
    var toggle = drawerRefs.toggle;
    if (!drawer || !backdrop || !toggle || !drawer.classList.contains("is-open")) {
      return;
    }
    drawer.classList.remove("is-open");
    backdrop.classList.remove("is-visible");
    document.body.classList.remove("nav-open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "打开导航菜单");
    drawer.setAttribute("aria-hidden", "true");
    backdrop.setAttribute("aria-hidden", "true");
    setDrawerInert(drawer, true);
    if (restoreFocus && drawerRefs.lastFocused && typeof drawerRefs.lastFocused.focus === "function") {
      drawerRefs.lastFocused.focus();
    }
    drawerRefs.lastFocused = null;
  }

  function initMobileDrawer() {
    var header = document.getElementById("site-header");
    if (!header) {
      return;
    }
    var toggle = header.querySelector(".nav-toggle");
    var drawer = header.querySelector("#mobile-drawer");
    var backdrop = header.querySelector("[data-drawer-backdrop]");
    var closeButton = header.querySelector(".mobile-drawer__close");
    if (!toggle || !drawer || !backdrop) {
      return;
    }
    drawerRefs.toggle = toggle;
    drawerRefs.drawer = drawer;
    drawerRefs.backdrop = backdrop;
    drawerRefs.closeButton = closeButton;
    setDrawerInert(drawer, true);

    toggle.addEventListener("click", function () {
      if (drawer.classList.contains("is-open")) {
        closeDrawer(true);
      } else if (global.innerWidth < MOBILE_BREAKPOINT) {
        openDrawer();
      }
    });

    backdrop.addEventListener("click", function () {
      closeDrawer(true);
    });

    if (closeButton) {
      closeButton.addEventListener("click", function () {
        closeDrawer(true);
      });
    }

    var drawerLinks = drawer.querySelectorAll("a[href]");
    for (var i = 0; i < drawerLinks.length; i += 1) {
      drawerLinks[i].addEventListener("click", function () {
        closeDrawer(false);
      });
    }

    document.addEventListener("keydown", function (event) {
      if (!drawer.classList.contains("is-open")) {
        return;
      }
      if (event.key === "Escape" || event.key === "Esc") {
        event.preventDefault();
        closeDrawer(true);
        return;
      }
      if (event.key !== "Tab") {
        return;
      }
      var focusable = drawer.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])');
      if (!focusable.length) {
        return;
      }
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (!drawer.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    global.addEventListener("resize", function () {
      if (global.innerWidth >= MOBILE_BREAKPOINT && drawer.classList.contains("is-open")) {
        closeDrawer(false);
      }
    });
  }

  function init() {
    if (initialized) {
      return;
    }
    initialized = true;
    renderHeader();
    renderFooter();
    initMobileDrawer();
  }

  layout.NAV_ITEMS = NAV_ITEMS;
  layout.init = init;
  layout.getCurrentPageKey = getCurrentPageKey;

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", init);
    } else {
      init();
    }
  }
})(window);
