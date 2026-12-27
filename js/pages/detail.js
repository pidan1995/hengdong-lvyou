(function (global) {
  "use strict";

  var doc = global.document;
  var data = global.HengdongData || {};
  var attractions = Array.isArray(data.attractions) ? data.attractions : [];
  var categories = Array.isArray(data.categories) ? data.categories : [];
  var utils = global.HengdongUtils || {};

  var CHINESE_NUMERALS = ["壹", "贰", "叁", "肆", "伍", "陆", "柒", "捌"];
  var initialized = false;

  function escapeHtml(value) {
    if (typeof utils.escapeHtml === "function") {
      return utils.escapeHtml(value);
    }
    if (value === null || value === undefined) {
      return "";
    }
    return String(value).replace(/[&<>"']/g, function (character) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[character];
    });
  }

  function createIconSvg(name) {
    if (typeof utils.createIconSvg === "function") {
      return utils.createIconSvg(name);
    }
    return "";
  }

  function getBadgeClass(category) {
    if (typeof utils.getCategoryBadgeClass === "function") {
      return utils.getCategoryBadgeClass(category);
    }
    return "badge";
  }

  function getQueryParam(key) {
    if (typeof utils.getQueryParam === "function") {
      return utils.getQueryParam(key);
    }
    return "";
  }

  function setPageTitle(name) {
    doc.title = (name || "景点详情") + " · 山水衡东";
  }

  function setMetaDescription(text) {
    var meta = doc.querySelector('meta[name="description"]');
    if (meta && text) {
      meta.setAttribute("content", String(text));
    }
  }

  function shortenText(value, maxLength) {
    var text = String(value);
    if (text.length <= maxLength) {
      return text;
    }
    return text.slice(0, maxLength) + "…";
  }

  function getSpotById(id) {
    for (var i = 0; i < attractions.length; i += 1) {
      var spot = attractions[i];
      if (spot && spot.id && String(spot.id) === id) {
        return spot;
      }
    }
    return null;
  }

  function getCategoryLabel(spot) {
    if (spot && spot.categoryLabel) {
      return String(spot.categoryLabel);
    }
    var category = spot && spot.category ? String(spot.category) : "";
    for (var i = 0; i < categories.length; i += 1) {
      if (categories[i] && String(categories[i].id) === category && categories[i].label) {
        return String(categories[i].label);
      }
    }
    return "";
  }

  function pickRelatedSpots(currentSpot, list) {
    var others = list.filter(function (spot) {
      return spot && spot.id && String(spot.id) !== String(currentSpot.id);
    });
    var sameCategory = others.filter(function (spot) {
      return spot.category === currentSpot.category;
    });
    var featured = others.filter(function (spot) {
      return spot.featured === true && sameCategory.indexOf(spot) === -1;
    });
    var rest = others.filter(function (spot) {
      return sameCategory.indexOf(spot) === -1 && featured.indexOf(spot) === -1;
    });
    return sameCategory.concat(featured, rest).slice(0, 3);
  }

  function pickFallbackSpots(list) {
    var valid = list.filter(function (spot) {
      return spot && spot.id;
    });
    var featured = valid.filter(function (spot) {
      return spot.featured === true;
    });
    var rest = valid.filter(function (spot) {
      return featured.indexOf(spot) === -1;
    });
    return featured.concat(rest).slice(0, 3);
  }

  function renderSpotCards(spots) {
    if (typeof utils.renderSpotCard !== "function") {
      return "";
    }
    return spots.map(function (spot) {
      return utils.renderSpotCard(spot);
    }).join("\n");
  }

  function bindImageFallbacks(root) {
    if (!root || typeof root.querySelectorAll !== "function") {
      return;
    }
    var images = root.querySelectorAll("img");
    for (var i = 0; i < images.length; i += 1) {
      (function (image) {
        function showFallback() {
          image.classList.add("is-missing");
        }
        function clearFallback() {
          image.classList.remove("is-missing");
        }
        image.addEventListener("error", showFallback);
        image.addEventListener("load", clearFallback);
        if (image.complete) {
          if (image.naturalWidth === 0) {
            showFallback();
          } else {
            clearFallback();
          }
        }
      })(images[i]);
    }
  }

  function renderHeroLandscape() {
    return [
      '<svg class="detail-hero__landscape" viewBox="0 0 1440 720" preserveAspectRatio="xMidYMax slice" focusable="false">',
      '  <defs>',
      '    <linearGradient id="detail-mist" x1="0" y1="0" x2="0" y2="1">',
      '      <stop offset="0" stop-color="#F7F4EE" stop-opacity="0"/>',
      '      <stop offset="0.55" stop-color="#F7F4EE" stop-opacity="0.14"/>',
      '      <stop offset="1" stop-color="#F7F4EE" stop-opacity="0"/>',
      "    </linearGradient>",
      '    <linearGradient id="detail-river" x1="0" y1="0" x2="1" y2="0">',
      '      <stop offset="0" stop-color="#F7F4EE" stop-opacity="0.04"/>',
      '      <stop offset="0.5" stop-color="#E4AC70" stop-opacity="0.3"/>',
      '      <stop offset="1" stop-color="#F7F4EE" stop-opacity="0.05"/>',
      "    </linearGradient>",
      "  </defs>",
      '  <circle cx="1090" cy="176" r="92" fill="#E4AC70" opacity="0.16"/>',
      '  <circle cx="1090" cy="176" r="54" fill="#E4AC70" opacity="0.26"/>',
      '  <path d="M0 458 L164 350 L304 424 L478 262 L642 400 L816 300 L992 420 L1150 326 L1300 404 L1440 332 L1440 720 L0 720 Z" fill="#10201C" opacity="0.36"/>',
      '  <path d="M0 522 L196 436 L378 504 L574 388 L764 512 L954 420 L1132 512 L1308 440 L1440 500 L1440 720 L0 720 Z" fill="#10201C" opacity="0.44"/>',
      '  <rect y="356" width="1440" height="252" fill="url(#detail-mist)"/>',
      '  <path d="M0 602 L232 536 L446 598 L666 514 L894 606 L1094 544 L1272 604 L1440 554 L1440 720 L0 720 Z" fill="#10201C" opacity="0.52"/>',
      '  <path d="M0 662 C242 632 428 678 724 658 C986 640 1186 674 1440 648 L1440 720 L0 720 Z" fill="url(#detail-river)"/>',
      '  <path d="M176 684 C384 672 562 694 770 682" fill="none" stroke="#F7F4EE" stroke-opacity="0.2" stroke-width="1.5"/>',
      '  <path d="M836 702 C996 692 1172 708 1330 696" fill="none" stroke="#F7F4EE" stroke-opacity="0.14" stroke-width="1.5"/>',
      "</svg>"
    ].join("\n");
  }

  function renderBreadcrumbMarkup(isInverse, currentLabel) {
    var classes = "breadcrumb" + (isInverse ? " breadcrumb--inverse detail-hero__breadcrumb" : " detail-fallback__breadcrumb");
    return [
      '<nav class="' + classes + '" aria-label="面包屑导航">',
      '  <ol class="breadcrumb__list">',
      '    <li class="breadcrumb__item"><a href="index.html">首页</a></li>',
      '    <li class="breadcrumb__item"><a href="attractions.html">精选景点</a></li>',
      '    <li class="breadcrumb__item"><span aria-current="page">' + escapeHtml(currentLabel) + "</span></li>",
      "  </ol>",
      "</nav>"
    ].join("\n");
  }

  function renderHero(spot) {
    var name = spot.name ? String(spot.name) : "景点详情";
    var categoryLabel = getCategoryLabel(spot);
    var categoryBadge = categoryLabel
      ? '<span class="' + getBadgeClass(spot.category) + ' detail-hero__badge">' + escapeHtml(categoryLabel) + "</span>"
      : "";
    var honorBadge = spot.badge
      ? '<span class="detail-hero__honor">' + escapeHtml(spot.badge) + "</span>"
      : "";
    var heroImage = spot.image
      ? '<img class="detail-hero__image" src="' + escapeHtml(spot.image) + '" alt="' + escapeHtml(spot.imageAlt || name) + '" width="1600" height="900" decoding="async" fetchpriority="high">'
      : "";
    var subtitleMarkup = spot.subtitle
      ? '        <p class="detail-hero__subtitle">' + escapeHtml(spot.subtitle) + "</p>"
      : "";

    return [
      '  <header class="detail-hero" data-category="' + escapeHtml(spot.category || "") + '">',
      '    <div class="detail-hero__backdrop" aria-hidden="true">',
      "      " + renderHeroLandscape(),
      "    </div>",
      '    <div class="detail-hero__media">' + heroImage + "</div>",
      '    <div class="detail-hero__scrim" aria-hidden="true"></div>',
      '    <div class="container detail-hero__inner">',
      "      " + renderBreadcrumbMarkup(true, name),
      '      <div class="detail-hero__content">',
      '        <div class="detail-hero__tags">' + categoryBadge + honorBadge + "</div>",
      '        <h1 class="detail-hero__title" id="detail-title">' + escapeHtml(name) + "</h1>",
      subtitleMarkup,
      '        <p class="detail-hero__location">' + createIconSvg("location") + "<span>" + escapeHtml(spot.location || "湖南衡东") + "</span></p>",
      "      </div>",
      "    </div>",
      "  </header>"
    ].join("\n");
  }

  function renderOverviewBlock(spot) {
    var name = spot.name ? String(spot.name) : "衡东景点";
    var paragraphs = Array.isArray(spot.description) ? spot.description.filter(function (item) {
      return item !== null && item !== undefined && String(item).trim() !== "";
    }) : [];
    if (!paragraphs.length && spot.summary) {
      paragraphs = [spot.summary];
    }
    var proseMarkup = paragraphs.length
      ? paragraphs.map(function (paragraph) {
        return "            <p>" + escapeHtml(paragraph) + "</p>";
      }).join("\n")
      : '            <p>暂无详细简介，可参考景区现场公告或咨询当地游客服务中心。</p>';

    return [
      '        <section class="detail-block detail-block--overview reveal" aria-labelledby="overview-title">',
      '          <header class="detail-block__head">',
      '            <p class="section-kicker">景点概览</p>',
      '            <h2 class="detail-block__title" id="overview-title">走近' + escapeHtml(name) + "</h2>",
      "          </header>",
      '          <div class="detail-prose">',
      proseMarkup,
      "          </div>",
      "        </section>"
    ].join("\n");
  }

  function renderHighlightsBlock(spot) {
    var highlights = Array.isArray(spot.highlights) ? spot.highlights.filter(function (item) {
      return item !== null && item !== undefined && String(item).trim() !== "";
    }) : [];
    var listMarkup;
    if (highlights.length) {
      listMarkup = highlights.map(function (highlight, index) {
        return [
          '            <li class="detail-highlight reveal">',
          '              <span class="detail-highlight__num" aria-hidden="true">' + (CHINESE_NUMERALS[index] || String(index + 1)) + "</span>",
          '              <p class="detail-highlight__text">' + escapeHtml(highlight) + "</p>",
          "            </li>"
        ].join("\n");
      }).join("\n");
    } else {
      listMarkup = '            <li class="detail-highlight reveal"><span class="detail-highlight__num" aria-hidden="true">壹</span><p class="detail-highlight__text">暂无游玩亮点信息，可到景区咨询最新游览路线。</p></li>';
    }

    return [
      '        <section class="detail-block" aria-labelledby="highlights-title">',
      '          <header class="detail-block__head">',
      '            <p class="section-kicker">游玩亮点</p>',
      '            <h2 class="detail-block__title" id="highlights-title">不可错过的体验</h2>',
      "          </header>",
      '          <ol class="detail-highlights">',
      listMarkup,
      "          </ol>",
      "        </section>"
    ].join("\n");
  }

  function renderTransportBlock(spot) {
    var transport = spot.transport && typeof spot.transport === "object" ? spot.transport : {};
    var rail = transport.highSpeedRail || "可乘高铁至衡山西站或衡阳东站，再转乘班车或出租车前往衡东县城与各景点。";
    var drive = transport.selfDrive || "建议以衡东县城为落脚点，导航至景点名称，经县乡道路前往；山区与村道请减速慢行。";

    return [
      '        <section class="detail-block reveal" aria-labelledby="transport-title">',
      '          <header class="detail-block__head">',
      '            <p class="section-kicker">交通出行</p>',
      '            <h2 class="detail-block__title" id="transport-title">如何抵达</h2>',
      "          </header>",
      '          <div class="detail-transport">',
      '            <article class="detail-transport__card">',
      '              <span class="detail-transport__icon" aria-hidden="true">' + createIconSvg("compass") + "</span>",
      '              <div class="detail-transport__body">',
      '                <h3 class="detail-transport__title">高铁接驳</h3>',
      '                <p class="detail-transport__text">' + escapeHtml(rail) + "</p>",
      "              </div>",
      "            </article>",
      '            <article class="detail-transport__card">',
      '              <span class="detail-transport__icon" aria-hidden="true">' + createIconSvg("location") + "</span>",
      '              <div class="detail-transport__body">',
      '                <h3 class="detail-transport__title">自驾建议</h3>',
      '                <p class="detail-transport__text">' + escapeHtml(drive) + "</p>",
      "              </div>",
      "            </article>",
      "          </div>",
      "        </section>"
    ].join("\n");
  }

  function renderCuisineBlock(spot) {
    var cuisines = Array.isArray(spot.nearbyCuisine) ? spot.nearbyCuisine : [];
    var items = cuisines.map(function (dish, index) {
      var name = dish && dish.name ? String(dish.name) : "";
      var note = dish && dish.note ? String(dish.note) : "";
      return [
        '            <li class="detail-cuisine__item reveal">',
        '              <span class="detail-cuisine__mark" aria-hidden="true">' + (CHINESE_NUMERALS[index] || String(index + 1)) + "</span>",
        '              <div class="detail-cuisine__body">',
        '                <h3 class="detail-cuisine__name">' + escapeHtml(name) + "</h3>",
        '                <p class="detail-cuisine__note">' + escapeHtml(note) + "</p>",
        "              </div>",
        "            </li>"
      ].join("\n");
    }).join("\n");

    if (!items) {
      items = '            <li class="detail-cuisine__item reveal"><span class="detail-cuisine__mark" aria-hidden="true">壹</span><div class="detail-cuisine__body"><h3 class="detail-cuisine__name">衡东土菜</h3><p class="detail-cuisine__note">到衡东不妨尝尝当地土头碗、黄贡椒炒石湾脆肚与米烧酒，感受中国土菜名县的鲜辣醇香。</p></div></li>';
    }

    return [
      '        <section class="detail-block" aria-labelledby="cuisine-title">',
      '          <header class="detail-block__head">',
      '            <p class="section-kicker">周边风味</p>',
      '            <h2 class="detail-block__title" id="cuisine-title">必尝衡东土菜</h2>',
      "          </header>",
      '          <ul class="detail-cuisine">',
      items,
      "          </ul>",
      "        </section>"
    ].join("\n");
  }

  function renderInfoItem(iconName, label, value) {
    var text = value !== null && value !== undefined && String(value).trim() !== ""
      ? String(value)
      : "以景区现场公告为准";
    return [
      '            <div class="detail-info-item">',
      '              <span class="detail-info-item__icon" aria-hidden="true">' + createIconSvg(iconName) + "</span>",
      '              <dt class="detail-info-item__label">' + escapeHtml(label) + "</dt>",
      '              <dd class="detail-info-item__value">' + escapeHtml(text) + "</dd>",
      "            </div>"
    ].join("\n");
  }

  function renderInfoCard(spot) {
    var practical = spot.practicalInfo && typeof spot.practicalInfo === "object" ? spot.practicalInfo : {};
    var category = spot.category ? String(spot.category) : "";
    var categoryHref = category ? "attractions.html?category=" + encodeURIComponent(category) : "attractions.html";

    return [
      '        <aside class="detail-sidebar" aria-labelledby="practical-title">',
      '          <div class="detail-info-card reveal">',
      '            <header class="detail-info-card__head">',
      '              <p class="detail-info-card__kicker">实用信息</p>',
      '              <h2 class="detail-info-card__title" id="practical-title">出行速览</h2>',
      "            </header>",
      '            <dl class="detail-info-card__list">',
      renderInfoItem("clock", "开放时间", practical.openHours),
      renderInfoItem("ticket", "门票参考", practical.ticket),
      renderInfoItem("calendar", "建议游玩时长", practical.duration),
      renderInfoItem("info", "最佳游览季节", practical.bestSeason),
      renderInfoItem("location", "详细地址", practical.address),
      "            </dl>",
      '            <div class="detail-info-card__actions">',
      '              <a class="btn btn--primary detail-info-card__btn" href="attractions.html">' + createIconSvg("arrowLeft") + "返回精选景点</a>",
      '              <a class="btn btn--outline detail-info-card__btn" href="' + escapeHtml(categoryHref) + '">浏览同主题景点' + createIconSvg("arrowRight") + "</a>",
      '              <p class="detail-info-card__note">开放时间、门票与交通信息以景区及官方最新公告为准，出行前请再次确认。</p>',
      "            </div>",
      "          </div>",
      "        </aside>"
    ].join("\n");
  }

  function renderRelatedSection(spots) {
    var cards = renderSpotCards(spots);
    if (!cards) {
      return "";
    }
    return [
      '  <section class="section section--tinted detail-related" aria-labelledby="related-title">',
      '    <div class="container">',
      '      <div class="section-header section-header--center reveal">',
      '        <p class="section-kicker">延伸探索</p>',
      '        <h2 class="section-title" id="related-title">继续走读衡东山水</h2>',
      '        <p class="section-subtitle">循着同主题与精选足迹，再访三处衡东风物，把旅程慢慢铺开。</p>',
      "      </div>",
      '      <div class="detail-related__grid">',
      cards,
      "      </div>",
      "    </div>",
      "  </section>"
    ].join("\n");
  }

  function renderDetail(spot) {
    var root = doc.getElementById("detail-root");
    if (!root) {
      return;
    }
    var name = spot.name ? String(spot.name) : "景点详情";
    var related = pickRelatedSpots(spot, attractions);
    var descriptionText = spot.summary
      ? String(spot.summary)
      : name + "位于" + (spot.location || "衡东县") + "，是衡东山水人文之旅的重要一站。";

    setPageTitle(name);
    setMetaDescription(shortenText(descriptionText, 150));

    var contentMarkup = [
      '    <div class="container detail-layout">',
      '      <div class="detail-content">',
      renderOverviewBlock(spot),
      renderHighlightsBlock(spot),
      renderTransportBlock(spot),
      renderCuisineBlock(spot),
      "      </div>",
      renderInfoCard(spot),
      "    </div>"
    ].join("\n");

    root.innerHTML = [
      '<article class="detail-page" data-spot-id="' + escapeHtml(spot.id || "") + '">',
      renderHero(spot),
      '  <section class="section detail-main" aria-label="景点详细信息">',
      contentMarkup,
      "  </section>",
      renderRelatedSection(related),
      "</article>"
    ].join("\n");

    bindImageFallbacks(root);
    if (typeof utils.initRevealOnScroll === "function") {
      utils.initRevealOnScroll();
    }
  }

  function renderNotFound(rawId) {
    var root = doc.getElementById("detail-root");
    if (!root) {
      return;
    }
    var idText = rawId ? String(rawId).trim() : "";
    var reason = idText
      ? "没有找到编号为“" + escapeHtml(shortenText(idText, 40)) + "”的景点档案，链接可能有误或该景点信息已调整。"
      : "当前链接未携带景点编号，无法定位对应的景点档案。";
    var spots = pickFallbackSpots(attractions);
    var cards = renderSpotCards(spots);
    var relatedMarkup = cards
      ? [
        '    <section class="detail-fallback__related" aria-labelledby="fallback-related-title">',
        '      <div class="section-header section-header--center reveal">',
        '        <p class="section-kicker">不妨一游</p>',
        '        <h2 class="section-title" id="fallback-related-title">衡东精选景点</h2>',
        '        <p class="section-subtitle">从下方三处精选景点中挑选一处，开启你的衡东山水人文之旅。</p>',
        "      </div>",
        '      <div class="detail-related__grid">',
        cards,
        "      </div>",
        "    </section>"
      ].join("\n")
      : "";

    setPageTitle("未找到景点");
    setMetaDescription("未找到对应的衡东景点档案，可浏览全部精选景点或返回首页，继续探索衡东山水人文。");

    root.innerHTML = [
      '<section class="detail-fallback" aria-labelledby="detail-fallback-title">',
      '  <div class="container">',
      renderBreadcrumbMarkup(false, "未找到景点"),
      '    <div class="empty-state detail-fallback__card reveal">',
      '      <span class="empty-state__icon" aria-hidden="true">' + createIconSvg("compass") + "</span>",
      '      <h1 class="empty-state__title" id="detail-fallback-title">未找到对应景点档案</h1>',
      '      <p class="empty-state__text">' + reason + "不妨从下方衡东精选景点中重新选择一处，继续你的山水人文之旅。</p>",
      '      <div class="empty-state__actions">',
      '        <a class="btn btn--primary" href="attractions.html">浏览全部精选景点' + createIconSvg("arrowRight") + "</a>",
      '        <a class="btn btn--outline" href="index.html">返回首页</a>',
      "      </div>",
      "    </div>",
      relatedMarkup,
      "  </div>",
      "</section>"
    ].join("\n");

    bindImageFallbacks(root);
    if (typeof utils.initRevealOnScroll === "function") {
      utils.initRevealOnScroll();
    }
  }

  function init() {
    if (initialized) {
      return;
    }
    initialized = true;
    var rawId = getQueryParam("id");
    var id = rawId ? String(rawId).trim() : "";
    var spot = id ? getSpotById(id) : null;
    if (spot) {
      renderDetail(spot);
    } else {
      renderNotFound(rawId);
    }
  }

  if (doc) {
    if (doc.readyState === "loading") {
      doc.addEventListener("DOMContentLoaded", init);
    } else {
      init();
    }
  }
})(window);
