(function (global) {
  "use strict";

  var doc = global.document;
  var data = global.HengdongData || {};
  var home = data.home && typeof data.home === "object" ? data.home : {};
  var attractions = Array.isArray(data.attractions) ? data.attractions : [];
  var utils = global.HengdongUtils || {};

  var CATEGORY_BADGE_CLASS = {
    red: "badge badge--red",
    nature: "badge badge--nature",
    wetland: "badge badge--wetland",
    heritage: "badge badge--heritage"
  };

  var THEME_NUMERALS = ["壹", "贰", "叁", "肆"];
  var PILLAR_NUMERALS = ["壹", "贰", "叁"];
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
    return CATEGORY_BADGE_CLASS[category] || "badge";
  }

  function getThemeModifier(category) {
    return CATEGORY_BADGE_CLASS[category] ? " theme-card--" + category : "";
  }

  function padNumber(value) {
    return value < 10 ? "0" + value : String(value);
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

  function renderHero() {
    var hero = home.hero && typeof home.hero === "object" ? home.hero : null;
    if (!hero) {
      return;
    }
    var mediaMount = doc.getElementById("hero-media");
    var contentMount = doc.getElementById("hero-content");

    if (mediaMount && hero.image) {
      mediaMount.innerHTML = [
        '<img class="home-hero__image" src="' + escapeHtml(hero.image) + '" alt="' + escapeHtml(hero.imageAlt || "") + '" width="1600" height="900" decoding="async" fetchpriority="high">'
      ].join("\n");
    }

    if (contentMount) {
      contentMount.innerHTML = [
        '<p class="home-hero__kicker">' + escapeHtml(hero.kicker || "") + "</p>",
        '<h1 class="home-hero__title" id="hero-title">' + escapeHtml(hero.title || "") + "</h1>",
        '<p class="home-hero__subtitle">' + escapeHtml(hero.subtitle || "") + "</p>",
        '<div class="home-hero__actions">',
        '  <a class="btn btn--inverse home-hero__btn" href="attractions.html">探索精选景点' + createIconSvg("arrowRight") + "</a>",
        '  <a class="btn btn--hero-ghost home-hero__btn" href="#home-itinerary">查看两日行程' + createIconSvg("calendar") + "</a>",
        "</div>"
      ].join("\n");
    }
  }

  function renderThemes() {
    var mount = doc.getElementById("theme-grid");
    if (!mount) {
      return;
    }
    var themes = Array.isArray(home.themes) ? home.themes : [];
    if (!themes.length) {
      mount.innerHTML = "";
      return;
    }
    mount.innerHTML = themes.map(function (theme, index) {
      var category = theme && theme.category ? String(theme.category) : "";
      var title = escapeHtml(theme.title || "");
      var subtitle = escapeHtml(theme.subtitle || "");
      var href = escapeHtml(theme.href || ("attractions.html?category=" + encodeURIComponent(category)));
      var mark = escapeHtml((theme.title || "衡").charAt(0));
      var numeral = THEME_NUMERALS[index] || String(index + 1);
      return [
        '<a class="theme-card' + getThemeModifier(category) + ' reveal" href="' + href + '">',
        '  <span class="theme-card__mark" aria-hidden="true">' + mark + "</span>",
        '  <span class="' + getBadgeClass(category) + ' theme-card__badge">主题' + numeral + "</span>",
        '  <h3 class="theme-card__title">' + title + "</h3>",
        '  <p class="theme-card__subtitle">' + subtitle + "</p>",
        '  <span class="theme-card__cta">探索' + title + createIconSvg("arrowRight") + "</span>",
        "</a>"
      ].join("\n");
    }).join("\n");
  }

  function renderFeatured() {
    var mount = doc.getElementById("featured-grid");
    if (!mount) {
      return;
    }
    if (typeof utils.renderSpotCard !== "function") {
      mount.innerHTML = "";
      return;
    }
    var featured = attractions.filter(function (spot) {
      return spot && spot.featured === true;
    });
    mount.innerHTML = featured.map(function (spot) {
      return utils.renderSpotCard(spot);
    }).join("\n");
  }

  function renderCuisine() {
    var cuisine = home.cuisine && typeof home.cuisine === "object" ? home.cuisine : null;
    if (!cuisine) {
      return;
    }

    var figureMount = doc.getElementById("cuisine-figure");
    if (figureMount) {
      var imageMarkup = cuisine.image
        ? '<img class="home-cuisine__image" src="' + escapeHtml(cuisine.image) + '" alt="' + escapeHtml(cuisine.imageAlt || "") + '" width="960" height="720" loading="lazy" decoding="async">'
        : "";
      figureMount.innerHTML = [
        '<div class="home-cuisine__media">',
        imageMarkup ? "  " + imageMarkup : "",
        '  <span class="home-cuisine__stamp" aria-hidden="true">衡东土菜</span>',
        "</div>",
        '<figcaption class="home-cuisine__caption">茶油、米烧酒与三樟黄贡椒，衡东灶台的三味底香</figcaption>'
      ].join("\n");
      figureMount.classList.add("reveal");
    }

    var pillarsMount = doc.getElementById("cuisine-pillars");
    var pillars = Array.isArray(cuisine.pillars) ? cuisine.pillars : [];
    if (pillarsMount) {
      pillarsMount.innerHTML = pillars.map(function (pillar, index) {
        return [
          '<li class="cuisine-pillar reveal">',
          '  <span class="cuisine-pillar__mark" aria-hidden="true">' + (PILLAR_NUMERALS[index] || String(index + 1)) + "</span>",
          '  <h3 class="cuisine-pillar__name">' + escapeHtml(pillar.name || "") + "</h3>",
          '  <p class="cuisine-pillar__note">' + escapeHtml(pillar.note || "") + "</p>",
          "</li>"
        ].join("\n");
      }).join("\n");
    }

    var dishesMount = doc.getElementById("cuisine-dishes");
    var dishes = Array.isArray(cuisine.dishes) ? cuisine.dishes : [];
    if (dishesMount) {
      var dishItems = dishes.map(function (dish, index) {
        return [
          '<li class="cuisine-dish reveal">',
          '  <span class="cuisine-dish__num" aria-hidden="true">' + padNumber(index + 1) + "</span>",
          '  <div class="cuisine-dish__body">',
          '    <h4 class="cuisine-dish__name">' + escapeHtml(dish.name || "") + "</h4>",
          '    <p class="cuisine-dish__note">' + escapeHtml(dish.note || "") + "</p>",
          "  </div>",
          "</li>"
        ].join("\n");
      }).join("\n");
      dishesMount.innerHTML = [
        '<h3 class="cuisine-dishes__heading">四道必尝名菜</h3>',
        '<ul class="cuisine-dishes__list">' + dishItems + "</ul>"
      ].join("\n");
    }
  }

  function renderItinerary() {
    var tablist = doc.getElementById("itinerary-tablist");
    var panels = doc.getElementById("itinerary-panels");
    if (!tablist || !panels) {
      return;
    }
    var days = Array.isArray(home.itinerary) ? home.itinerary : [];
    if (!days.length) {
      tablist.innerHTML = "";
      panels.innerHTML = "";
      return;
    }

    tablist.innerHTML = days.map(function (day, index) {
      var selected = index === 0;
      var label = escapeHtml(day.label || ("Day " + (day.day || index + 1)));
      var dayNumber = escapeHtml(day.day || (index + 1));
      return [
        '<button type="button" class="itinerary-tab' + (selected ? " is-active" : "") + '"',
        '  id="itinerary-tab-' + index + '" role="tab" aria-selected="' + (selected ? "true" : "false") + '"',
        '  aria-controls="itinerary-panel-' + index + '" tabindex="' + (selected ? "0" : "-1") + '"',
        '  data-day-index="' + index + '">',
        '  <span class="itinerary-tab__label">' + label + "</span>",
        '  <span class="itinerary-tab__sub">第 ' + dayNumber + " 天</span>",
        "</button>"
      ].join("\n");
    }).join("\n");

    panels.innerHTML = days.map(function (day, index) {
      var selected = index === 0;
      var steps = Array.isArray(day.steps) ? day.steps : [];
      var stepMarkup = steps.map(function (step) {
        var spotId = step && step.spotId ? String(step.spotId) : "";
        var linkMarkup = spotId
          ? '<a class="itinerary-step__link" href="' + escapeHtml("attraction-detail.html?id=" + encodeURIComponent(spotId)) + '">查看景点详情' + createIconSvg("arrowRight") + "</a>"
          : "";
        return [
          '<li class="itinerary-step">',
          '  <div class="itinerary-step__time"><span class="itinerary-step__dot" aria-hidden="true"></span><span>' + escapeHtml(step.time || "") + "</span></div>",
          '  <div class="itinerary-step__body">',
          '    <h4 class="itinerary-step__title">' + escapeHtml(step.title || "") + "</h4>",
          '    <p class="itinerary-step__desc">' + escapeHtml(step.description || "") + "</p>",
          linkMarkup ? "    " + linkMarkup : "",
          "  </div>",
          "</li>"
        ].join("\n");
      }).join("\n");
      return [
        '<section class="itinerary-panel" id="itinerary-panel-' + index + '" role="tabpanel" aria-labelledby="itinerary-tab-' + index + '" tabindex="0"' + (selected ? "" : " hidden") + ">",
        '  <header class="itinerary-panel__head">',
        '    <p class="itinerary-panel__day">' + escapeHtml(day.label || ("Day " + (day.day || index + 1))) + "</p>",
        '    <h3 class="itinerary-panel__title">' + escapeHtml(day.title || "") + "</h3>",
        '    <p class="itinerary-panel__summary">' + escapeHtml(day.summary || "") + "</p>",
        "  </header>",
        '  <ol class="itinerary-steps">' + stepMarkup + "</ol>",
        "</section>"
      ].join("\n");
    }).join("\n");
  }

  function setupItineraryTabs() {
    var tablist = doc.getElementById("itinerary-tablist");
    if (!tablist) {
      return;
    }
    var tabs = tablist.querySelectorAll('[role="tab"]');
    if (!tabs.length) {
      return;
    }

    function activateTab(tab, shouldFocus) {
      for (var i = 0; i < tabs.length; i += 1) {
        var item = tabs[i];
        var selected = item === tab;
        item.setAttribute("aria-selected", selected ? "true" : "false");
        item.setAttribute("tabindex", selected ? "0" : "-1");
        item.classList.toggle("is-active", selected);
        var panelId = item.getAttribute("aria-controls");
        var panel = panelId ? doc.getElementById(panelId) : null;
        if (panel) {
          if (selected) {
            panel.removeAttribute("hidden");
          } else {
            panel.setAttribute("hidden", "");
          }
        }
      }
      if (shouldFocus && typeof tab.focus === "function") {
        tab.focus();
      }
    }

    tablist.addEventListener("click", function (event) {
      var target = event.target;
      var tab = target && typeof target.closest === "function" ? target.closest('[role="tab"]') : null;
      if (!tab || !tablist.contains(tab)) {
        return;
      }
      activateTab(tab, false);
    });

    tablist.addEventListener("keydown", function (event) {
      var target = event.target;
      var current = target && typeof target.closest === "function" ? target.closest('[role="tab"]') : null;
      if (!current || !tablist.contains(current)) {
        return;
      }
      var currentIndex = -1;
      for (var i = 0; i < tabs.length; i += 1) {
        if (tabs[i] === current) {
          currentIndex = i;
          break;
        }
      }
      if (currentIndex === -1) {
        return;
      }
      var nextIndex = currentIndex;
      var key = event.key;
      if (key === "ArrowRight" || key === "ArrowDown") {
        nextIndex = (currentIndex + 1) % tabs.length;
      } else if (key === "ArrowLeft" || key === "ArrowUp") {
        nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
      } else if (key === "Home") {
        nextIndex = 0;
      } else if (key === "End") {
        nextIndex = tabs.length - 1;
      } else {
        return;
      }
      event.preventDefault();
      activateTab(tabs[nextIndex], true);
    });
  }

  function init() {
    if (initialized) {
      return;
    }
    initialized = true;
    renderHero();
    renderThemes();
    renderFeatured();
    renderCuisine();
    renderItinerary();
    setupItineraryTabs();
    bindImageFallbacks(doc.getElementById("main-content"));
    if (typeof utils.initRevealOnScroll === "function") {
      utils.initRevealOnScroll();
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
