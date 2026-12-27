(function (global) {
  "use strict";

  var doc = global.document;
  var data = global.HengdongData || {};
  var utils = global.HengdongUtils || {};
  var categories = Array.isArray(data.categories) ? data.categories : [];
  var attractions = Array.isArray(data.attractions) ? data.attractions : [];

  var DEFAULT_CATEGORY = "all";
  var state = {
    category: DEFAULT_CATEGORY,
    keyword: ""
  };
  var elements = {};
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

  function getCategoryById(id) {
    var target = String(id || "");
    for (var i = 0; i < categories.length; i += 1) {
      if (categories[i] && String(categories[i].id) === target) {
        return categories[i];
      }
    }
    return null;
  }

  function resolveInitialCategory() {
    var raw = "";
    if (typeof utils.getQueryParam === "function") {
      raw = utils.getQueryParam("category");
    }
    raw = String(raw || "").trim();
    if (raw && getCategoryById(raw)) {
      return raw;
    }
    return DEFAULT_CATEGORY;
  }

  function normalizeText(value) {
    return String(value === null || value === undefined ? "" : value).toLowerCase().replace(/\s+/g, "");
  }

  function getKeywordTokens() {
    var keyword = String(state.keyword || "").toLowerCase();
    var rawTokens = keyword.split(/\s+/);
    var tokens = [];
    for (var i = 0; i < rawTokens.length; i += 1) {
      if (rawTokens[i]) {
        tokens.push(rawTokens[i]);
      }
    }
    return tokens;
  }

  function buildSearchText(spot) {
    if (!spot || typeof spot !== "object") {
      return "";
    }
    var parts = [
      spot.name || "",
      spot.subtitle || "",
      spot.location || "",
      spot.summary || ""
    ];
    if (Array.isArray(spot.highlights)) {
      parts.push(spot.highlights.join(" "));
    }
    if (Array.isArray(spot.nearbyCuisine)) {
      for (var i = 0; i < spot.nearbyCuisine.length; i += 1) {
        var cuisine = spot.nearbyCuisine[i];
        if (cuisine && typeof cuisine === "object") {
          parts.push(cuisine.name || "");
          parts.push(cuisine.note || "");
        }
      }
    }
    return normalizeText(parts.join(" "));
  }

  function matchesKeyword(spot, tokens) {
    if (!tokens.length) {
      return true;
    }
    var haystack = buildSearchText(spot);
    for (var i = 0; i < tokens.length; i += 1) {
      if (haystack.indexOf(tokens[i]) === -1) {
        return false;
      }
    }
    return true;
  }

  function getFilteredAttractions() {
    var tokens = getKeywordTokens();
    var activeCategory = state.category;
    var results = [];
    for (var i = 0; i < attractions.length; i += 1) {
      var spot = attractions[i];
      if (!spot || typeof spot !== "object") {
        continue;
      }
      if (activeCategory !== DEFAULT_CATEGORY && String(spot.category || "") !== activeCategory) {
        continue;
      }
      if (!matchesKeyword(spot, tokens)) {
        continue;
      }
      results.push(spot);
    }
    return results;
  }

  function renderCategoryButtons() {
    var mount = elements.categoryFilters;
    if (!mount) {
      return;
    }
    if (!categories.length) {
      mount.innerHTML = "";
      return;
    }
    mount.innerHTML = categories.map(function (category) {
      if (!category || typeof category !== "object") {
        return "";
      }
      var id = String(category.id || "");
      var label = escapeHtml(category.label || id);
      return '<button type="button" class="attractions-filter" data-category="' + escapeHtml(id) + '" aria-pressed="false">' + label + "</button>";
    }).join("");
  }

  function syncCategoryUI() {
    var activeCategory = getCategoryById(state.category) || getCategoryById(DEFAULT_CATEGORY);
    if (elements.categoryFilters) {
      var buttons = elements.categoryFilters.querySelectorAll("[data-category]");
      for (var i = 0; i < buttons.length; i += 1) {
        var button = buttons[i];
        var isActive = button.getAttribute("data-category") === state.category;
        button.setAttribute("aria-pressed", isActive ? "true" : "false");
        button.classList.toggle("is-active", isActive);
      }
    }
    if (elements.categoryDescription) {
      elements.categoryDescription.textContent = activeCategory && activeCategory.description ? String(activeCategory.description) : "";
    }
  }

  function syncClearButton() {
    if (!elements.clearButton) {
      return;
    }
    var hasValue = Boolean(elements.searchInput && elements.searchInput.value);
    elements.clearButton.hidden = !hasValue;
  }

  function updateEmptyStateText(rendererReady) {
    if (!elements.emptyText) {
      return;
    }
    if (!rendererReady) {
      elements.emptyText.textContent = "景点卡片暂时无法展示，请刷新页面重试。";
      return;
    }
    var keyword = String(state.keyword || "").trim();
    var category = getCategoryById(state.category);
    var categoryLabel = category && category.label ? String(category.label) : "当前分类";
    if (keyword) {
      var scopeText = state.category === DEFAULT_CATEGORY ? "衡东景点" : categoryLabel + "景点";
      elements.emptyText.textContent = "没有找到与“" + keyword + "”匹配的" + scopeText + "。换个关键词，或重置筛选条件重新浏览衡东六处精选景点。";
      return;
    }
    elements.emptyText.textContent = "当前筛选条件下暂无衡东景点。重置筛选条件，即可重新浏览全部六处精选景点。";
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

  function renderResults() {
    if (!elements.grid) {
      return;
    }
    var results = getFilteredAttractions();
    var rendererReady = typeof utils.renderSpotCard === "function";
    var showCards = results.length > 0 && rendererReady;

    if (showCards) {
      elements.grid.innerHTML = results.map(function (spot) {
        return utils.renderSpotCard(spot);
      }).join("\n");
      elements.grid.hidden = false;
      if (elements.empty) {
        elements.empty.hidden = true;
      }
      bindImageFallbacks(elements.grid);
    } else {
      elements.grid.innerHTML = "";
      elements.grid.hidden = true;
      if (elements.empty) {
        elements.empty.hidden = false;
      }
      updateEmptyStateText(rendererReady);
    }

    if (elements.count) {
      elements.count.textContent = "共找到 " + results.length + " 处衡东景点";
    }

    if (typeof utils.initRevealOnScroll === "function") {
      utils.initRevealOnScroll();
    }
  }

  function handleCategoryClick(event) {
    var target = event.target;
    var button = target && typeof target.closest === "function" ? target.closest("[data-category]") : null;
    if (!button || !elements.categoryFilters || !elements.categoryFilters.contains(button)) {
      return;
    }
    var nextCategory = button.getAttribute("data-category") || "";
    if (!getCategoryById(nextCategory)) {
      return;
    }
    state.category = nextCategory;
    syncCategoryUI();
    renderResults();
  }

  function handleSearchInput() {
    state.keyword = elements.searchInput ? elements.searchInput.value : "";
    syncClearButton();
    renderResults();
  }

  function handleClearSearch() {
    if (!elements.searchInput) {
      return;
    }
    elements.searchInput.value = "";
    state.keyword = "";
    syncClearButton();
    renderResults();
    elements.searchInput.focus();
  }

  function resetFilters() {
    state.category = DEFAULT_CATEGORY;
    state.keyword = "";
    if (elements.searchInput) {
      elements.searchInput.value = "";
    }
    syncClearButton();
    syncCategoryUI();
    renderResults();
    var allButton = elements.categoryFilters ? elements.categoryFilters.querySelector('[data-category="' + DEFAULT_CATEGORY + '"]') : null;
    if (allButton && typeof allButton.focus === "function") {
      allButton.focus();
    } else if (elements.searchInput) {
      elements.searchInput.focus();
    }
  }

  function bindEvents() {
    if (elements.categoryFilters) {
      elements.categoryFilters.addEventListener("click", handleCategoryClick);
    }
    if (elements.searchInput) {
      elements.searchInput.addEventListener("input", handleSearchInput);
      elements.searchInput.addEventListener("search", handleSearchInput);
    }
    if (elements.clearButton) {
      elements.clearButton.addEventListener("click", handleClearSearch);
    }
    if (elements.resetButton) {
      elements.resetButton.addEventListener("click", resetFilters);
    }
  }

  function init() {
    if (initialized || !doc) {
      return;
    }
    elements.categoryFilters = doc.getElementById("category-filters");
    elements.categoryDescription = doc.getElementById("category-description");
    elements.searchInput = doc.getElementById("spot-search");
    elements.clearButton = doc.getElementById("spot-search-clear");
    elements.grid = doc.getElementById("attractions-grid");
    elements.empty = doc.getElementById("attractions-empty");
    elements.emptyText = doc.getElementById("empty-state-text");
    elements.count = doc.getElementById("result-count");
    elements.resetButton = doc.getElementById("reset-filters");

    if (!elements.categoryFilters || !elements.grid) {
      return;
    }
    initialized = true;
    state.category = resolveInitialCategory();
    renderCategoryButtons();
    syncCategoryUI();
    syncClearButton();
    bindEvents();
    renderResults();
  }

  if (doc) {
    if (doc.readyState === "loading") {
      doc.addEventListener("DOMContentLoaded", init);
    } else {
      init();
    }
  }
})(window);
