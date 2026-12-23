/* ==========================================================================
 * 寻味衡东 · 行程单本地存储 window.HengdongStore
 * --------------------------------------------------------------------------
 * 基于 localStorage（key: hengdong_trip_v1）保存用户挑选的景点与土菜，
 * 当 localStorage 不可用（file:// 隐私模式、配额不足、被禁用等）时
 * 自动安全降级为内存存储，页面功能保持可用。
 *
 * 数据结构：
 *   {
 *     attractions: [{ id, name, category, location, duration }],
 *     dishes:      [{ id, name, town, spice }]
 *   }
 *
 * 对外方法：
 *   getAll()                    → 当前行程单深拷贝
 *   has(type, id)               → 布尔值
 *   toggle(type, item)          → 最新布尔状态（true = 已加入，false = 已移除）
 *   remove(type, id)            → 布尔值（是否确有移除）
 *   clear()                     → 清空全部
 *   count()                     → 总条目数
 *   countByType(type)           → 某一类型条目数
 *   exportText()                → 纯文本行程与寻味清单
 *   subscribe(listener)         → 订阅变更，返回取消订阅函数
 *   KEY                         → 存储键名常量
 *
 * 兼容性：纯原生脚本，无模块语法、无网络请求。
 * ========================================================================== */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'hengdong_trip_v1';
  var TYPES = ['attractions', 'dishes'];
  var TYPE_LABELS = {
    attractions: '锦绣景点',
    dishes: '衡东土菜'
  };

  /* ----------------------------- 工具函数 ----------------------------- */

  function cleanString(value) {
    if (value === undefined || value === null) return '';
    return String(value).trim();
  }

  function normalizeSpice(value) {
    var num = Number(value);
    if (!isFinite(num)) return 0;
    num = Math.round(num);
    if (num < 0) return 0;
    if (num > 5) return 5;
    return num;
  }

  function assertType(type) {
    if (TYPES.indexOf(type) === -1) {
      throw new Error('[HengdongStore] 未知的行程单类型："' + String(type) + '"，应为 attractions 或 dishes');
    }
  }

  function emptyState() {
    return { attractions: [], dishes: [] };
  }

  /** 按类型清洗并补全单条数据，缺少 id 视为无效条目 */
  function normalizeItem(type, item) {
    if (!item || typeof item !== 'object') return null;
    var id = cleanString(item.id);
    if (!id) return null;

    if (type === 'attractions') {
      return {
        id: id,
        name: cleanString(item.name) || '未命名景点',
        category: cleanString(item.category) || '锦绣景点',
        location: cleanString(item.location) || '衡东县',
        duration: cleanString(item.duration) || ''
      };
    }

    return {
      id: id,
      name: cleanString(item.name) || '未命名土菜',
      town: cleanString(item.town) || '衡东',
      spice: normalizeSpice(item.spice)
    };
  }

  function normalizeState(raw) {
    var next = emptyState();
    if (!raw || typeof raw !== 'object') return next;

    for (var t = 0; t < TYPES.length; t++) {
      var type = TYPES[t];
      var list = Array.isArray(raw[type]) ? raw[type] : [];
      var seen = {};
      for (var i = 0; i < list.length; i++) {
        var normalized = normalizeItem(type, list[i]);
        if (normalized && !seen[normalized.id]) {
          seen[normalized.id] = true;
          next[type].push(normalized);
        }
      }
    }
    return next;
  }

  function safeParse(text) {
    if (typeof text !== 'string' || !text) return null;
    try {
      return JSON.parse(text);
    } catch (err) {
      return null;
    }
  }

  function cloneItem(item) {
    var copy = {};
    for (var key in item) {
      if (Object.prototype.hasOwnProperty.call(item, key)) {
        copy[key] = item[key];
      }
    }
    return copy;
  }

  /* ------------------------- 存储层（含降级） ------------------------- */

  // 内存镜像：localStorage 不可用或写入失败时作为唯一数据源/兜底备份
  var memoryFallback = null;
  var storage = null;

  function detectStorage() {
    try {
      var candidate = global.localStorage;
      if (!candidate) return null;
      var probeKey = '__hengdong_probe__';
      candidate.setItem(probeKey, '1');
      candidate.removeItem(probeKey);
      return candidate;
    } catch (err) {
      return null;
    }
  }

  storage = detectStorage();

  function readRaw() {
    if (storage) {
      try {
        var raw = storage.getItem(STORAGE_KEY);
        if (typeof raw === 'string' && raw) return raw;
      } catch (err) {
        // 读取异常：降级内存存储
        storage = null;
      }
    }
    return memoryFallback;
  }

  function writeRaw(serialized) {
    memoryFallback = serialized;
    if (!storage) return;
    try {
      storage.setItem(STORAGE_KEY, serialized);
    } catch (err) {
      // 写入失败（配额、隐私模式等）：静默降级到内存存储
      storage = null;
    }
  }

  /* ----------------------------- 内部状态 ----------------------------- */

  var state = normalizeState(safeParse(readRaw()));
  var listeners = [];
  var lastSerialized = JSON.stringify(state);

  /* ----------------------------- 通知机制 ----------------------------- */

  function notify() {
    var snapshot = getAll();
    var current = listeners.slice();
    for (var i = 0; i < current.length; i++) {
      try {
        current[i](snapshot);
      } catch (err) {
        if (global.console && typeof global.console.error === 'function') {
          global.console.error('[HengdongStore] 订阅回调执行异常：', err);
        }
      }
    }
  }

  function commit() {
    var serialized = JSON.stringify(state);
    if (serialized === lastSerialized) return false;
    lastSerialized = serialized;
    writeRaw(serialized);
    notify();
    return true;
  }

  function indexOf(type, id) {
    var target = cleanString(id);
    if (!target) return -1;
    var list = state[type];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === target) return i;
    }
    return -1;
  }

  /* ----------------------------- 对外方法 ----------------------------- */

  function getAll() {
    var out = emptyState();
    for (var t = 0; t < TYPES.length; t++) {
      var type = TYPES[t];
      var list = state[type];
      var copy = [];
      for (var i = 0; i < list.length; i++) {
        copy.push(cloneItem(list[i]));
      }
      out[type] = copy;
    }
    return out;
  }

  function has(type, id) {
    assertType(type);
    return indexOf(type, id) !== -1;
  }

  function toggle(type, item) {
    assertType(type);
    var normalized = normalizeItem(type, item);
    if (!normalized) {
      throw new Error('[HengdongStore] toggle 需要包含非空 id 的条目对象');
    }

    var index = indexOf(type, normalized.id);
    var added;

    if (index === -1) {
      state[type].push(normalized);
      added = true;
    } else {
      state[type].splice(index, 1);
      added = false;
    }

    commit();
    return added;
  }

  function remove(type, id) {
    assertType(type);
    var index = indexOf(type, id);
    if (index === -1) return false;
    state[type].splice(index, 1);
    commit();
    return true;
  }

  function clear() {
    var hadItems = state.attractions.length > 0 || state.dishes.length > 0;
    state = emptyState();
    if (hadItems) {
      commit();
    } else if (lastSerialized !== JSON.stringify(state)) {
      commit();
    }
    return hadItems;
  }

  function count() {
    return state.attractions.length + state.dishes.length;
  }

  function countByType(type) {
    assertType(type);
    return state[type].length;
  }

  function pad2(num) {
    return num < 10 ? '0' + num : String(num);
  }

  function formatDateTime(date) {
    return (
      date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate()) +
      ' ' + pad2(date.getHours()) + ':' + pad2(date.getMinutes())
    );
  }

  /** 生成清晰的纯文本衡东行程与寻味清单，便于复制、分享或粘贴到攻略页 */
  function exportText() {
    var lines = [];
    var attractions = state.attractions;
    var dishes = state.dishes;

    lines.push('寻味衡东 · 我的衡东行程单');
    lines.push('生成时间：' + formatDateTime(new Date()));
    lines.push('========================================');
    lines.push('');

    lines.push('【锦绣景点】共 ' + attractions.length + ' 处');
    if (attractions.length === 0) {
      lines.push('  （暂未添加景点）');
    } else {
      for (var i = 0; i < attractions.length; i++) {
        var spot = attractions[i];
        var spotParts = [];
        if (spot.category) spotParts.push('类型：' + spot.category);
        if (spot.location) spotParts.push('位置：' + spot.location);
        if (spot.duration) spotParts.push('建议游玩：' + spot.duration);
        lines.push('  ' + (i + 1) + '. ' + spot.name + (spotParts.length ? '（' + spotParts.join(' · ') + '）' : ''));
      }
    }

    lines.push('');

    lines.push('【衡东土菜 · 寻味清单】共 ' + dishes.length + ' 道');
    if (dishes.length === 0) {
      lines.push('  （暂未添加土菜）');
    } else {
      for (var j = 0; j < dishes.length; j++) {
        var dish = dishes[j];
        var dishParts = [];
        if (dish.town) dishParts.push('产地：' + dish.town);
        if (dish.spice > 0) dishParts.push('辣度：' + dish.spice + '/5 级');
        lines.push('  ' + (j + 1) + '. ' + dish.name + (dishParts.length ? '（' + dishParts.join(' · ') + '）' : ''));
      }
    }

    lines.push('');
    lines.push('----------------------------------------');
    lines.push('中国土菜名县 · 元帅故里 · 洣水百里画廊');
    lines.push('—— 来自「寻味衡东」衡东旅游网站');

    return lines.join('\n');
  }

  /**
   * 订阅行程单变化。
   * @param {Function} listener 收到最新快照 (snapshot)
   * @returns {Function} 取消订阅函数
   */
  function subscribe(listener) {
    if (typeof listener !== 'function') {
      throw new TypeError('[HengdongStore] subscribe 需要传入函数');
    }
    listeners.push(listener);
    return function unsubscribe() {
      var idx = listeners.indexOf(listener);
      if (idx !== -1) listeners.splice(idx, 1);
    };
  }

  /* --------------------------- 跨标签页同步 --------------------------- */
  if (global.addEventListener) {
    global.addEventListener('storage', function (event) {
      if (!event || event.key !== STORAGE_KEY) return;
      if (typeof event.newValue === 'string' && event.newValue === lastSerialized) return;
      var nextRaw = typeof event.newValue === 'string' ? event.newValue : null;
      state = normalizeState(safeParse(nextRaw));
      memoryFallback = nextRaw;
      lastSerialized = nextRaw || JSON.stringify(state);
      notify();
    });
  }

  /* ----------------------------- 挂载全局 ----------------------------- */
  global.HengdongStore = {
    KEY: STORAGE_KEY,
    TYPES: TYPES.slice(),
    getAll: getAll,
    has: has,
    toggle: toggle,
    remove: remove,
    clear: clear,
    count: count,
    countByType: countByType,
    exportText: exportText,
    subscribe: subscribe,
    // 是否仍在使用持久化存储（便于调试与降级提示）
    isPersistent: function () {
      return !!storage;
    },
    labelOf: function (type) {
      return TYPE_LABELS[type] || '';
    }
  };
})(window);
