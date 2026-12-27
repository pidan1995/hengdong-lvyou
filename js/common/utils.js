(function (global) {
  "use strict";

  var utils = global.HengdongUtils || (global.HengdongUtils = {});

  var HTML_ESCAPE_MAP = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  };

  var BADGE_CLASS_MAP = {
    red: "badge badge--red",
    nature: "badge badge--nature",
    wetland: "badge badge--wetland",
    heritage: "badge badge--heritage"
  };

  var ICON_PATHS = {
    location: '<path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    arrowRight: '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>',
    arrowLeft: '<path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/>',
    menu: '<path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/>',
    close: '<path d="M6 6l12 12"/><path d="M18 6L6 18"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    ticket: '<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4V7z"/><path d="M15 7v10" stroke-dasharray="2 2.5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4"/><path d="M8 3v4"/><path d="M3 11h18"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2.2 4.8-4.8 2.2 2.2-4.8 4.8-2.2z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 7.5h.01"/>'
  };

  var revealObserver = null;
  var revealMutationObserver = null;

  function escapeHtml(value) {
    if (value === null || value === undefined) {
      return "";
    }
    return String(value).replace(/[&<>"']/g, function (character) {
      return HTML_ESCAPE_MAP[character];
    });
  }

  function decodeQueryPart(value) {
    try {
      return decodeURIComponent(value);
    } catch (error) {
      return value;
    }
  }

  function getQueryParam(key) {
    if (!key) {
      return "";
    }
    var search = "";
    try {
      search = global.location && global.location.search ? String(global.location.search) : "";
    } catch (error) {
      return "";
    }
    if (search.charAt(0) === "?") {
      search = search.slice(1);
    }
    if (!search) {
      return "";
    }
    var pairs = search.split("&");
    for (var i = 0; i < pairs.length; i += 1) {
      var pair = pairs[i];
      if (!pair) {
        continue;
      }
      var separatorIndex = pair.indexOf("=");
      var rawKey = separatorIndex === -1 ? pair : pair.slice(0, separatorIndex);
      var decodedKey = decodeQueryPart(rawKey.replace(/\+/g, " "));
      if (decodedKey !== key) {
        continue;
      }
      var rawValue = separatorIndex === -1 ? "" : pair.slice(separatorIndex + 1);
      return decodeQueryPart(rawValue.replace(/\+/g, " "));
    }
    return "";
  }

  function getCategoryBadgeClass(category) {
    return BADGE_CLASS_MAP[category] || "badge";
  }

  function createIconSvg(name) {
    var paths = ICON_PATHS[name];
    if (!paths) {
      return "";
    }
    return '<svg class="icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + paths + "</svg>";
  }

  function renderSpotCard(spot) {
    if (!spot || typeof spot !== "object") {
      return "";
    }
    var practical = spot.practicalInfo && typeof spot.practicalInfo === "object" ? spot.practicalInfo : {};
    var spotId = spot.id ? String(spot.id) : "";
    var href = "attraction-detail.html?id=" + encodeURIComponent(spotId);
    var title = escapeHtml(spot.name || "未命名景点");
    var location = escapeHtml(spot.location || "衡东县");
    var badgeText = escapeHtml(spot.badge || spot.categoryLabel || "衡东景点");
    var badgeClass = getCategoryBadgeClass(spot.category);
    var summary = escapeHtml(spot.summary || "");
    var ticketText = practical.ticket ? "门票参考：" + String(practical.ticket) : "门票参考以景区公示为准";
    var ticketEscaped = escapeHtml(ticketText);
    var image = spot.image ? String(spot.image) : "";
    var imageAlt = escapeHtml(spot.imageAlt || spot.name || "衡东景点");
    var imageMarkup = image
      ? '<img class="spot-card__image" src="' + escapeHtml(image) + '" alt="' + imageAlt + '" width="800" height="500" loading="lazy" decoding="async">'
      : "";

    return [
      '<article class="spot-card reveal" data-category="' + escapeHtml(spot.category || "") + '" data-spot-id="' + escapeHtml(spotId) + '">',
      '  <a class="spot-card__link" href="' + escapeHtml(href) + '" aria-label="查看' + title + '详情">',
      '    <div class="spot-card__media">',
      imageMarkup ? "      " + imageMarkup : "",
      '      <span class="' + badgeClass + ' spot-card__badge">' + badgeText + "</span>",
      "    </div>",
      '    <div class="spot-card__body">',
      '      <p class="spot-card__location">' + createIconSvg("location") + "<span>" + location + "</span></p>",
      '      <h3 class="spot-card__title">' + title + "</h3>",
      '      <p class="spot-card__summary">' + summary + "</p>",
      '      <div class="spot-card__meta">',
      '        <span class="spot-card__ticket">' + createIconSvg("ticket") + '<span class="spot-card__ticket-text" title="' + ticketEscaped + '">' + ticketEscaped + "</span></span>",
      "      </div>",
      '      <span class="spot-card__cta">探索详情' + createIconSvg("arrowRight") + "</span>",
      "    </div>",
      "  </a>",
      "</article>"
    ].join("\n");
  }

  function shouldReduceMotion() {
    if (!global.matchMedia) {
      return false;
    }
    try {
      return global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch (error) {
      return false;
    }
  }

  function markRevealNodesVisible(nodes) {
    for (var i = 0; i < nodes.length; i += 1) {
      nodes[i].classList.add("is-visible");
    }
  }

  function observeRevealTree(node, observer) {
    if (!node || node.nodeType !== 1) {
      return;
    }
    if (node.classList && node.classList.contains("reveal") && !node.classList.contains("is-visible")) {
      observer.observe(node);
    }
    if (node.querySelectorAll) {
      var descendants = node.querySelectorAll(".reveal");
      for (var i = 0; i < descendants.length; i += 1) {
        if (!descendants[i].classList.contains("is-visible")) {
          observer.observe(descendants[i]);
        }
      }
    }
  }

  function initRevealOnScroll() {
    if (typeof document === "undefined") {
      return null;
    }
    var nodes = document.querySelectorAll(".reveal");
    if (shouldReduceMotion() || typeof global.IntersectionObserver !== "function") {
      markRevealNodesVisible(nodes);
      return null;
    }
    if (revealObserver) {
      for (var i = 0; i < nodes.length; i += 1) {
        observeRevealTree(nodes[i], revealObserver);
      }
      return revealObserver;
    }
    document.documentElement.classList.add("js-reveal");
    revealObserver = new global.IntersectionObserver(function (entries) {
      for (var j = 0; j < entries.length; j += 1) {
        if (entries[j].isIntersecting) {
          entries[j].target.classList.add("is-visible");
          revealObserver.unobserve(entries[j].target);
        }
      }
    }, {
      root: null,
      rootMargin: "0px 0px -8% 0px",
      threshold: 0.08
    });
    for (var k = 0; k < nodes.length; k += 1) {
      observeRevealTree(nodes[k], revealObserver);
    }
    if (typeof global.MutationObserver === "function" && document.body && !revealMutationObserver) {
      revealMutationObserver = new global.MutationObserver(function (mutations) {
        for (var m = 0; m < mutations.length; m += 1) {
          var addedNodes = mutations[m].addedNodes;
          for (var n = 0; n < addedNodes.length; n += 1) {
            observeRevealTree(addedNodes[n], revealObserver);
          }
        }
      });
      revealMutationObserver.observe(document.body, { childList: true, subtree: true });
    }
    return revealObserver;
  }

  utils.escapeHtml = escapeHtml;
  utils.getQueryParam = getQueryParam;
  utils.getCategoryBadgeClass = getCategoryBadgeClass;
  utils.createIconSvg = createIconSvg;
  utils.renderSpotCard = renderSpotCard;
  utils.initRevealOnScroll = initRevealOnScroll;
})(window);
