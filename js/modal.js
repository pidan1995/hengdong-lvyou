/* ==========================================================================
 * 寻味衡东 · 通用无障碍详情弹窗 window.HengdongModal
 * --------------------------------------------------------------------------
 * 用法：
 *   HengdongModal.open({
 *     title: '罗荣桓故居',
 *     subtitle: '元帅故里 · 红色衡东',
 *     badge: '红色足迹',
 *     image: 'images/attractions/ronghuan.jpg',
 *     imageAlt: '罗荣桓故居正门',
 *     meta: [{ label: '位置', value: '荣桓镇' }, { label: '建议游玩', value: '1.5 小时' }],
 *     bodyHtml: '<p>……</p>',
 *     footerHtml: '<button class="btn btn-primary" data-modal-close>关闭</button>'
 *   });
 *   HengdongModal.close();
 *
 * 安全约定：
 *   - title / subtitle / badge / imageAlt / meta 的 label 与 value 全部转义后输出；
 *   - image 仅接受 http(s)、相对路径、blob 或 data:image；
 *   - bodyHtml / footerHtml 为调用方构造的可信 HTML，请先用 escapeHtml
 *     转义其中来自数据的纯文本，再拼接标签。
 *
 * 无障碍与交互：
 *   - role="dialog" aria-modal="true"，打开时焦点进入弹窗并锁定在弹窗内；
 *   - ESC 关闭、点击遮罩关闭、点击关闭按钮（或任意 [data-modal-close]）关闭；
 *   - 打开时锁定 body 滚动，关闭后恢复滚动与焦点。
 *
 * 兼容性：纯原生脚本，无模块语法、无网络请求。
 * ========================================================================== */
(function (global) {
  'use strict';

  var ESCAPE_MAP = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  };

  var FOCUSABLE_SELECTOR = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])'
  ].join(',');

  var overlay = null;
  var dialog = null;
  var bodyEl = null;
  var footerEl = null;
  var isOpen = false;
  var lastFocused = null;
  var closeTimer = null;
  var MODAL_TITLE_ID = 'hengdong-modal-title';

  /* ----------------------------- 转义工具 ----------------------------- */

  /**
   * 将任意值安全转义为可嵌入 HTML 文本或属性的字符串。
   * @param {*} value
   * @returns {string}
   */
  function escapeHtml(value) {
    if (value === undefined || value === null) return '';
    return String(value).replace(/[&<>"']/g, function (ch) {
      return ESCAPE_MAP[ch];
    });
  }

  /** 仅允许安全协议的图片地址，拦截 javascript: 等危险协议 */
  function sanitizeUrl(value) {
    if (value === undefined || value === null) return '';
    var url = String(value).trim();
    if (!url) return '';
    if (/^(https?:|blob:|data:image\/)/i.test(url)) return url;
    // 其他显式协议（例如 javascript:、vbscript:）一律丢弃
    if (/^[a-z][a-z0-9+.\-]*:/i.test(url)) return '';
    return url; // 相对路径（file:// 本地资源）
  }

  /* --------------------------- 滚动锁定（与抽屉共享） --------------------------- */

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

  /* ----------------------------- 焦点工具 ----------------------------- */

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

  function restoreFocus() {
    if (lastFocused && typeof lastFocused.focus === 'function' && document.contains(lastFocused)) {
      try {
        lastFocused.focus({ preventScroll: true });
      } catch (err) {
        lastFocused.focus();
      }
    }
    lastFocused = null;
  }

  /* ----------------------------- DOM 构建 ----------------------------- */

  function ensureDom() {
    if (overlay) return;

    overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'hengdong-modal';
    overlay.hidden = true;
    overlay.innerHTML =
      '<div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="' + MODAL_TITLE_ID + '" tabindex="-1">' +
        '<button type="button" class="modal-close" data-modal-close aria-label="关闭弹窗">&times;</button>' +
        '<div class="modal-body" data-modal-scroll></div>' +
        '<div class="modal-footer" data-modal-footer hidden></div>' +
      '</div>';

    document.body.appendChild(overlay);

    dialog = overlay.querySelector('.modal-dialog');
    bodyEl = overlay.querySelector('[data-modal-scroll]');
    footerEl = overlay.querySelector('[data-modal-footer]');

    // 点击遮罩或任意 [data-modal-close] 元素关闭
    overlay.addEventListener('click', function (event) {
      if (event.target === overlay) {
        close();
        return;
      }
      var closer = event.target && event.target.closest ? event.target.closest('[data-modal-close]') : null;
      if (closer && overlay.contains(closer)) {
        event.preventDefault();
        close();
      }
    });

    document.addEventListener('keydown', onKeydown);
  }

  function onKeydown(event) {
    if (!isOpen) return;
    var key = event.key;

    if (key === 'Escape' || key === 'Esc') {
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }

    if (key === 'Tab') {
      var focusable = getFocusable(dialog);
      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus({ preventScroll: true });
        return;
      }
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      var active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || !dialog.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !dialog.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  /* ----------------------------- 内容渲染 ----------------------------- */

  function buildBodyHtml(options, titleText) {
    var parts = [];

    var badge = options.badge === undefined || options.badge === null ? '' : String(options.badge).trim();
    var subtitle = options.subtitle === undefined || options.subtitle === null ? '' : String(options.subtitle).trim();
    var image = sanitizeUrl(options.image);
    var imageAlt = options.imageAlt === undefined || options.imageAlt === null ? titleText : String(options.imageAlt);

    parts.push('<div class="modal-header">');
    if (badge) {
      parts.push('<span class="modal-badge">' + escapeHtml(badge) + '</span>');
    }
    parts.push('<h2 class="modal-title" id="' + MODAL_TITLE_ID + '">' + escapeHtml(titleText) + '</h2>');
    if (subtitle) {
      parts.push('<p class="modal-subtitle">' + escapeHtml(subtitle) + '</p>');
    }
    parts.push('</div>');

    if (image) {
      parts.push(
        '<figure class="modal-figure">' +
          '<img src="' + escapeHtml(image) + '" alt="' + escapeHtml(imageAlt) + '" loading="lazy">' +
        '</figure>'
      );
    }

    if (Array.isArray(options.meta) && options.meta.length) {
      var metaHtml = [];
      for (var i = 0; i < options.meta.length; i++) {
        var entry = options.meta[i];
        if (!entry || typeof entry !== 'object') continue;
        var label = entry.label === undefined || entry.label === null ? '' : String(entry.label);
        var value = entry.value === undefined || entry.value === null ? '' : String(entry.value);
        if (!label && !value) continue;
        metaHtml.push(
          '<div class="modal-meta__item">' +
            '<dt>' + escapeHtml(label) + '</dt>' +
            '<dd>' + escapeHtml(value) + '</dd>' +
          '</div>'
        );
      }
      if (metaHtml.length) {
        parts.push('<dl class="modal-meta">' + metaHtml.join('') + '</dl>');
      }
    }

    if (options.bodyHtml !== undefined && options.bodyHtml !== null && String(options.bodyHtml).trim() !== '') {
      // bodyHtml 为调用方提供的可信 HTML 片段，纯文本数据请先经 escapeHtml 处理
      parts.push('<div class="modal-content">' + String(options.bodyHtml) + '</div>');
    }

    return parts.join('');
  }

  /* ----------------------------- 公开方法 ----------------------------- */

  /**
   * 打开详情弹窗（已打开时替换为最新内容）。
   * @param {Object} options
   */
  function open(options) {
    if (!document.body) return;
    ensureDom();

    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }

    var opts = options && typeof options === 'object' ? options : {};
    var titleText = opts.title === undefined || opts.title === null ? '' : String(opts.title);

    var wasOpen = isOpen;
    if (!wasOpen) {
      lastFocused = document.activeElement;
    }

    bodyEl.innerHTML = buildBodyHtml(opts, titleText);

    var footerHtml = opts.footerHtml === undefined || opts.footerHtml === null ? '' : String(opts.footerHtml);
    if (footerHtml.trim()) {
      footerEl.innerHTML = footerHtml;
      footerEl.hidden = false;
    } else {
      footerEl.innerHTML = '';
      footerEl.hidden = true;
    }

    bodyEl.scrollTop = 0;
    overlay.hidden = false;

    // 强制重排，让入场过渡生效
    void overlay.offsetWidth;
    overlay.classList.add('is-open');

    if (!wasOpen) {
      lockScroll();
      isOpen = true;
    }

    // 焦点进入对话框，读屏会播报标题
    try {
      dialog.focus({ preventScroll: true });
    } catch (err) {
      dialog.focus();
    }
  }

  /** 关闭弹窗并恢复页面滚动与焦点 */
  function close() {
    if (!overlay || !isOpen) return;
    isOpen = false;
    overlay.classList.remove('is-open');
    unlockScroll();
    restoreFocus();

    closeTimer = setTimeout(function () {
      closeTimer = null;
      if (!isOpen && overlay) {
        overlay.hidden = true;
        bodyEl.innerHTML = '';
        footerEl.innerHTML = '';
        footerEl.hidden = true;
      }
    }, 240);
  }

  global.HengdongModal = {
    open: open,
    close: close,
    escapeHtml: escapeHtml,
    isOpen: function () {
      return isOpen;
    }
  };
})(window);
