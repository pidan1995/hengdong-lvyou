/* ==========================================================================
 * 寻味衡东 · 全局数据注册表（Foundation）
 * --------------------------------------------------------------------------
 * 初始化全站共享的数据命名空间 window.HENGDONG_DATA。
 * 后续 6 个页面各自的独立数据脚本只需向对应数组 push 数据即可，
 * 彼此不覆盖、不冲突（例如 js/data/attractions.js 只操作 attractions）。
 *
 * 约定字段：
 *   attractions  — 锦绣景点
 *   celebrities  — 衡东名人
 *   dishes       — 衡东土菜
 *   heritages    — 非遗人文
 *   history      — 人文历史
 *   itineraries  — 精品行程路线
 *   transport    — 交通出行
 *   seasons      — 四季时节 / 游玩时令
 *
 * 兼容性：纯原生脚本，无模块语法、无网络请求，可直接以 file:// 打开。
 * ========================================================================== */
(function (global) {
  'use strict';

  var DATA_KEYS = [
    'attractions',
    'celebrities',
    'dishes',
    'heritages',
    'history',
    'itineraries',
    'transport',
    'seasons'
  ];

  var data = global.HENGDONG_DATA = global.HENGDONG_DATA || {
    attractions: [],
    celebrities: [],
    dishes: [],
    heritages: [],
    history: [],
    itineraries: [],
    transport: [],
    seasons: []
  };

  // 若页面先于本文件创建了 HENGDONG_DATA，补齐缺失的集合，保留已有内容。
  for (var i = 0; i < DATA_KEYS.length; i++) {
    var key = DATA_KEYS[i];
    if (!Object.prototype.hasOwnProperty.call(data, key)) {
      data[key] = [];
    }
  }

  // 提供集合列表，方便页面模块批量遍历（只读约定，请勿修改该数组）。
  if (!Object.prototype.hasOwnProperty.call(data, 'collections')) {
    Object.defineProperty(data, 'collections', {
      value: DATA_KEYS.slice(),
      enumerable: false,
      writable: false,
      configurable: false
    });
  }
})(window);
