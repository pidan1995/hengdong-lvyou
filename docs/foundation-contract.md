# 寻味衡东 · 公共底座接口契约（Foundation Contract）

> 适用范围：阶段 0 公共底座（`css/*`、`js/store.js`、`js/modal.js`、`js/layout.js`、`js/data/registry.js`）。
> 后续 6 个页面分支（主页、锦绣景点、衡东名人、衡东土菜、非遗人文、旅游攻略）**必须**遵循本文档的引入顺序、页面骨架与全局接口约定，保证各分支并行开发后可直接合并。

---

## 1. 技术红线

- 纯原生 HTML + CSS + JavaScript，**零外部依赖、零构建步骤**，所有页面必须能直接双击以 `file://` 打开。
- **禁止**使用 ES Module（`import` / `export`）与任何本地/远程 `fetch()` 请求；数据一律写在 JS 文件里，通过传统 `<script>` 挂载到全局对象。
- 所有新增 JS 文件提交前需通过 `node --check <file>` 语法校验。
- 页面文案与图片请使用本地相对路径（如 `images/attractions/xxx.jpg`），图片需提供有意义的 `alt`，并加 `loading="lazy"`（首屏主图除外）。
- 不引入第三方字体、图标库或 CDN 资源；图标使用内联 SVG 或纯 CSS 绘制。

---

## 2. 文件清单与引入顺序

公共底座文件：

| 文件 | 作用 |
| --- | --- |
| `css/tokens.css` | 湘南烟火气设计令牌（颜色 / 字体 / 间距 / 圆角 / 阴影 / z-index / 动效） |
| `css/base.css` | Reset、语义排版、`.container`、顶部导航、移动端导航抽屉、页脚、返回顶部、无障碍降级 |
| `css/components.css` | 内页横幅、板块标题、印章、按钮、筛选搜索、卡片网格、文旅卡片、辣度、弹窗、行程单抽屉、Toast、渐入动画 |
| `js/data/registry.js` | 初始化全局数据命名空间 `window.HENGDONG_DATA` |
| `js/store.js` | 挂载 `window.HengdongStore`（行程单本地存储，`localStorage` 异常自动降级内存） |
| `js/modal.js` | 挂载 `window.HengdongModal`（通用无障碍详情弹窗） |
| `js/layout.js` | 注入公共导航/页脚/抽屉/Toast/返回顶部，挂载 `window.HengdongUI` |

### 2.1 CSS 引入顺序（`<head>` 内，顺序固定）

```html
<link rel="stylesheet" href="css/tokens.css">
<link rel="stylesheet" href="css/base.css">
<link rel="stylesheet" href="css/components.css">
```

### 2.2 JS 引入顺序（`</body>` 前，顺序固定，全部普通 `<script>`，不要加 `type="module"` 或 `defer`）

```html
<!-- 1. 公共底座：必须最先加载 -->
<script src="js/data/registry.js"></script>
<script src="js/store.js"></script>
<script src="js/modal.js"></script>
<script src="js/layout.js"></script>

<!-- 2. 页面自身的数据文件（只往对应集合 push，见第 4 节） -->
<script src="js/data/attractions.js"></script>

<!-- 3. 页面自身的渲染/交互脚本（自行监听 DOMContentLoaded） -->
<script src="js/attractions.js"></script>
```

> 页面脚本若监听 `DOMContentLoaded`，由于脚本按上述顺序注册，`layout.js` 的初始化回调会先执行，页面回调中可放心调用 `HengdongUI`、`HengdongModal`、`HengdongStore`。

---

## 3. 页面骨架约定

### 3.1 `body[data-page]` 取值

| 页面文件 | `body[data-page]` | 导航高亮 |
| --- | --- | --- |
| `index.html` | `home` | 首页 |
| `attractions.html` | `attractions` | 锦绣景点 |
| `celebrities.html` | `celebrities` | 衡东名人 |
| `cuisine.html` | `cuisine` | 衡东土菜 |
| `heritage.html` | `heritage` | 非遗人文 |
| `guide.html` | `guide` | 旅游攻略 |

- 未声明 `data-page` 时 `layout.js` 会按当前文件名兜底推断，但页面**必须**显式声明。
- `layout.js` 会在 `<body>` 上追加 `page-<id>` 类名（如 `page-cuisine`），可用于页面级样式覆盖。

### 3.2 标准骨架

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>锦绣景点 · 寻味衡东</title>
  <meta name="description" content="衡东景点介绍……">
  <link rel="stylesheet" href="css/tokens.css">
  <link rel="stylesheet" href="css/base.css">
  <link rel="stylesheet" href="css/components.css">
</head>
<body data-page="attractions">
  <!-- 占位容器：可为空，由 layout.js 自动注入内容；缺少时会自动 prepend / append 到 body -->
  <header id="site-header"></header>

  <main id="main-content">
    <!-- 页面业务内容：.page-hero / 各内容板块 / .card-grid 等 -->
  </main>

  <footer id="site-footer"></footer>

  <script src="js/data/registry.js"></script>
  <script src="js/store.js"></script>
  <script src="js/modal.js"></script>
  <script src="js/layout.js"></script>
  <!-- 页面数据与页面脚本 -->
  <script src="js/data/attractions.js"></script>
  <script src="js/attractions.js"></script>
</body>
</html>
```

要点：

- `#site-header` 与 `#site-footer` 只需保留空占位（内部会被 `layout.js` 重写）；`<main>` 保持唯一；若未写 `id`，`layout.js` 会自动补 `main-content`。
- 移动端导航抽屉、返回顶部按钮、行程单抽屉及遮罩、Toast 容器，**全部由 `layout.js` 自动注入**，页面无需手写，也不要重复创建 `#trip-drawer` / `#toast-container`。
- 每个页面自行编写 `<main>` 内的业务内容；页面级专用样式放在页面内 `<style>` 或后续公共扩展文件中，避免修改 `tokens.css` 已有令牌值。

---

## 4. `window.HENGDONG_DATA` 数据挂法

`js/data/registry.js` 初始化：

```js
window.HENGDONG_DATA = window.HENGDONG_DATA || {
  attractions: [],
  celebrities: [],
  dishes: [],
  heritages: [],
  history: [],
  itineraries: [],
  transport: [],
  seasons: []
};
```

各页面分支新增自己的数据文件（如 `js/data/attractions.js`），**只向自己负责的集合 push**，不得整体覆盖 `window.HENGDONG_DATA` 或其他集合：

```js
// js/data/attractions.js —— 只在末尾追加，重复引入不会清空既有数据
(function (data) {
  'use strict';
  if (!Array.isArray(data.attractions)) data.attractions = [];

  data.attractions.push({
    id: 'ronghuan-former-residence',   // 全局唯一、稳定，用于行程单与详情弹窗
    name: '罗荣桓故居',
    category: '红色足迹',               // 用于筛选
    location: '荣桓镇',
    duration: '1.5 小时',
    tags: ['元帅故里', '红色旅游'],
    image: 'images/attractions/ronghuan.jpg',
    imageAlt: '罗荣桓故居正门',
    summary: '一句话简介，用于卡片描述（建议 40~70 字）。',
    detail: '详情弹窗正文，可含换行；展示时用 escapeHtml 转义后再拼入 HTML。'
  });
})(window.HENGDONG_DATA);
```

集合归属建议（各页面只写各自的集合）：

| 集合 | 建议负责页面 | 典型字段 |
| --- | --- | --- |
| `attractions` | attractions.html | `id, name, category, location, duration, tags, image, imageAlt, summary, detail` |
| `celebrities` | celebrities.html | `id, name, era, title, summary, detail` |
| `dishes` | cuisine.html | `id, name, town, spice(0~5), tags, image, imageAlt, summary, detail` |
| `heritages` | heritage.html | `id, name, category, level, summary, detail` |
| `history` | heritage.html / index.html | `id, era, title, summary` |
| `itineraries` | guide.html | `id, title, days, theme, stops, summary` |
| `transport` | guide.html | `id, mode, title, detail` |
| `seasons` | guide.html / index.html | `id, season, title, highlights` |

> 行程单 `HengdongStore.toggle()` 只持久化必要字段：景点 `id/name/category/location/duration`，土菜 `id/name/town/spice`。因此景点与土菜条目必须包含这些字段（`id` 必填且唯一）。

---

## 5. `window.HengdongStore` 行程单存储

- 存储键：`HengdongStore.KEY === 'hengdong_trip_v1'`；`localStorage` 不可用或写入失败时自动降级到内存存储（`HengdongStore.isPersistent()` 返回 `false`），接口行为不变。
- 内部数据结构：

```js
{
  attractions: [{ id, name, category, location, duration }],
  dishes:      [{ id, name, town, spice }]   // spice 为 0~5 的整数
}
```

### 5.1 API

| 方法 | 说明 |
| --- | --- |
| `getAll()` | 返回当前行程单的深拷贝 `{ attractions, dishes }` |
| `has(type, id)` | 是否已加入；`type` 为 `'attractions'` 或 `'dishes'` |
| `toggle(type, item)` | 未加入则加入、已加入则移除；**返回最新布尔状态 `added`**（`true` = 已加入） |
| `remove(type, id)` | 移除指定条目，返回是否确有移除 |
| `clear()` | 清空全部条目（有内容时触发订阅通知） |
| `count()` | 行程单总条目数（景点 + 土菜） |
| `countByType(type)` | 某一类型的条目数 |
| `exportText()` | 生成纯文本「衡东行程与寻味清单」 |
| `subscribe(listener)` | 订阅变更，回调收到最新快照；返回取消订阅函数 |

### 5.2 调用示例

```js
// 加入 / 移除景点
var spot = window.HENGDONG_DATA.attractions[0];
var added = window.HengdongStore.toggle('attractions', {
  id: spot.id,
  name: spot.name,
  category: spot.category,
  location: spot.location,
  duration: spot.duration
});
button.textContent = added ? '已加入行程单' : '加入行程单';

// 加入土菜（spice 传 0~5 的整数）
window.HengdongStore.toggle('dishes', {
  id: dish.id,
  name: dish.name,
  town: dish.town,
  spice: dish.spice
});

// 查询与移除
window.HengdongStore.has('dishes', dish.id);      // true / false
window.HengdongStore.remove('dishes', dish.id);   // true / false
window.HengdongStore.count();                     // 总条目数

// 订阅（布局层已用同一机制同步导航徽章与抽屉；页面可用于同步按钮态）
var unsubscribe = window.HengdongStore.subscribe(function (state) {
  // state.attractions / state.dishes 均为最新快照
});
// 不再需要时：unsubscribe();
```

> 导航栏行程计数、抽屉列表与删除/清空/复制按钮均由 `layout.js` 接管，页面只需在「加入行程单」按钮上调用 `HengdongStore.toggle()` 并自行同步按钮高亮（可用 `has()` 初始化，或在 `subscribe` 回调里刷新）。`toggle` 遇到未知 `type` 或缺少 `id` 的条目会抛出错误，调用前请保证数据带 `id`。

---

## 6. `window.HengdongModal` 通用详情弹窗

| 方法 | 说明 |
| --- | --- |
| `HengdongModal.open(options)` | 打开弹窗；已打开时替换为最新内容 |
| `HengdongModal.close()` | 关闭弹窗并恢复滚动与焦点 |
| `HengdongModal.escapeHtml(value)` | HTML 转义工具（`& < > " '`） |
| `HengdongModal.isOpen()` | 当前是否打开 |

`options` 字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `title` | string | 标题（纯文本，自动转义，必传） |
| `subtitle` | string | 副标题（纯文本，自动转义） |
| `badge` | string | 标题上方小角标（纯文本，自动转义） |
| `image` | string | 封面图地址；仅接受 `http(s)`、`blob:`、`data:image/` 或相对路径，其他协议会被丢弃 |
| `imageAlt` | string | 图片替代文本（纯文本，自动转义；缺省用 `title`） |
| `meta` | `Array<{label, value}>` | 信息栏（标签与值均自动转义） |
| `bodyHtml` | string | 正文 HTML 片段（可信 HTML；来自数据的文本须先 `escapeHtml`） |
| `footerHtml` | string | 底部操作区 HTML 片段（同上；其中元素可带 `data-modal-close` 点击关闭） |

交互内建：ESC 关闭、点击遮罩关闭、点击 `.modal-close` 关闭、焦点圈定在弹窗内、打开时锁定 `body` 滚动并在关闭后恢复。

### 调用示例

```js
var esc = window.HengdongModal.escapeHtml;

window.HengdongModal.open({
  title: spot.name,
  subtitle: spot.location + ' · ' + spot.duration,
  badge: spot.category,
  image: spot.image,
  imageAlt: spot.imageAlt || spot.name,
  meta: [
    { label: '位置', value: spot.location },
    { label: '建议游玩', value: spot.duration },
    { label: '类型', value: spot.category }
  ],
  bodyHtml:
    '<p>' + esc(spot.summary) + '</p>' +
    '<h3>游玩亮点</h3>' +
    '<p>' + esc(spot.detail) + '</p>',
  footerHtml:
    '<button type="button" class="btn btn-secondary" data-modal-close>关闭</button>' +
    '<button type="button" class="btn btn-primary" id="modal-add-spot">加入行程单</button>'
});
```

> 弹窗内的动态按钮请在 `open()` 之后通过 `document.getElementById(...)` 绑定事件（或使用事件委托）；`bodyHtml` / `footerHtml` 之外的字段全部经过转义，可安全传入数据原文。

---

## 7. `window.HengdongUI` 公共 UI 接口

由 `js/layout.js` 在 `DOMContentLoaded` 时挂载：

| 方法 | 说明 |
| --- | --- |
| `HengdongUI.showToast(message, type?)` | 轻量提示；`type` 可选 `'info'`（默认）、`'success'`、`'warn'` |
| `HengdongUI.openTripDrawer()` | 打开全局「我的衡东行程单」抽屉 |
| `HengdongUI.closeTripDrawer()` | 关闭行程单抽屉 |
| `HengdongUI.escapeHtml(value)` | HTML 转义工具，与弹窗内工具一致 |
| `HengdongUI.observeReveals(scope?)` | 为 `scope`（默认整个文档）内新增的 `.reveal` 元素注册进入视口渐入 |

补充说明：

- `layout.js` 已用 `MutationObserver` 自动观察后续插入的 `.reveal`，但页面在动态渲染卡片后**仍建议显式调用** `HengdongUI.observeReveals()`（可传入网格容器），保证不依赖观察时序。
- `prefers-reduced-motion: reduce` 下，渐入元素直接可见，不产生位移与缩放。

### 调用示例

```js
// 轻量提示
window.HengdongUI.showToast('已加入行程单', 'success');
window.HengdongUI.showToast('还有内容没填写完整', 'warn');

// 动态渲染卡片后触发渐入，并提供错峰延迟（可选 --reveal-delay）
grid.innerHTML = list.map(function (item, index) {
  return (
    '<article class="travel-card reveal" style="--reveal-delay:' + (index % 4) * 70 + 'ms">' +
      '<div class="travel-card__media">' +
        '<img src="' + esc(item.image) + '" alt="' + esc(item.imageAlt || item.name) + '" loading="lazy">' +
        '<span class="travel-card__badge">' + esc(item.category) + '</span>' +
      '</div>' +
      '<div class="travel-card__body">' +
        '<h3 class="travel-card__title">' + esc(item.name) + '</h3>' +
        '<p class="travel-card__desc">' + esc(item.summary) + '</p>' +
        '<div class="travel-card__tags">' +
          (item.tags || []).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') +
        '</div>' +
        '<div class="travel-card__footer">' +
          '<span class="travel-card__meta">' + esc(item.location) + '</span>' +
          '<div class="travel-card__actions">' +
            '<button type="button" class="btn btn-secondary btn-sm" data-detail="' + esc(item.id) + '">详情</button>' +
            '<button type="button" class="btn btn-primary btn-sm trip-toggle" data-trip-toggle="' + esc(item.id) + '">加入行程单</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</article>'
  );
}).join('');

window.HengdongUI.observeReveals(grid);
```

---

## 8. 公共 CSS 组件速查（`components.css`）

### 8.1 内页横幅 `.page-hero`

```html
<section class="page-hero">
  <img class="page-hero__bg" src="images/hero-attractions.jpg" alt="" aria-hidden="true">
  <div class="container page-hero__inner">
    <span class="page-hero__eyebrow">锦绣衡东</span>
    <h1 class="page-hero__title">山水入画，红色入心</h1>
    <p class="page-hero__subtitle">从洣水百里画廊到元帅故里，一路读懂湘南烟火小城。</p>
    <ol class="page-hero__breadcrumb">
      <li><a href="index.html">首页</a></li>
      <li aria-current="page">锦绣景点</li>
    </ol>
  </div>
</section>
```

- 可选修饰：`.page-hero--compact`（更矮的内页横幅）。
- 横幅自带暖暗渐变遮罩（`::after`），底图任意亮度下文字均保持高对比；不放 `.page-hero__bg` 时使用深褐渐变背景。

### 8.2 板块标题 `.section-header` + 印章 `.seal-badge`

```html
<header class="section-header">
  <span class="seal-badge" aria-hidden="true">锦绣</span>
  <div class="section-header__main">
    <span class="section-header__eyebrow">ATTRACTIONS</span>
    <h2 class="section-header__title">锦绣景点</h2>
    <p class="section-header__desc">山水、古镇与红色足迹，串起衡东的四季风景。</p>
  </div>
</header>
```

- 修饰：`.section-header--center`（居中）、`.section-header--compact`（更小下边距）。
- `.seal-badge` 为朱砂竖排小印章，可加 `.seal-badge--jade` / `.seal-badge--gold` / `.seal-badge--sm`；装饰性印章建议加 `aria-hidden="true"`。
- 标题内可用 `<mark>` 做琥珀色荧光强调。

### 8.3 按钮 `.btn`

```html
<button class="btn btn-primary" type="button">加入行程单</button>
<button class="btn btn-secondary" type="button">查看详情</button>
<button class="btn btn-ghost" type="button">重置筛选</button>
<a class="btn btn-jade" href="guide.html">前往旅游攻略</a>
```

- 变体：`.btn-primary`（朱红主按钮）、`.btn-secondary`（暖底描边）、`.btn-ghost`（无边框轻按钮）、`.btn-jade`（洣水青绿，用于次要主动作/攻略入口）、`.btn-on-dark`（深色底上使用）。
- 尺寸与布局：`.btn-sm`、`.btn-lg`、`.btn-block`；状态：`.is-active`、`.is-added`（配合 `.trip-toggle` 表示已加入行程单）、`[disabled]`。

### 8.4 筛选与搜索 `.filter-bar`

```html
<div class="filter-bar">
  <div class="filter-pills" role="group" aria-label="按类型筛选">
    <button type="button" class="filter-pill is-active" data-filter="all">全部</button>
    <button type="button" class="filter-pill" data-filter="山水">山水</button>
    <button type="button" class="filter-pill" data-filter="红色足迹">红色足迹</button>
  </div>
  <label class="search-box">
    <svg class="search-box__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg>
    <span class="sr-only">搜索景点</span>
    <input type="search" placeholder="搜索景点名称、位置…" data-search-input>
  </label>
</div>
<p class="filter-summary">共 <strong data-result-count>12</strong> 处景点</p>
```

- `.filter-pill.is-active` 为选中态；`.search-box` 内可放 `.search-box__clear` 清除按钮（默认 `hidden`，有输入时移除 `hidden`）。
- 无结果时在 `.card-grid` 内放一个 `.empty-state`（自带 `grid-column: 1 / -1` 横跨整行）。

### 8.5 网格与文旅卡片 `.card-grid` / `.travel-card`

- `.card-grid` 自适应列数；固定列数用 `.card-grid--2` / `--3` / `--4`（内置响应式断点）。
- `.travel-card` 结构见第 7 节示例；要点：
  - `.travel-card__media` 固定 16:10 裁剪，悬停微升 + 图片缩放；
  - `.travel-card__badge` 为封面角标（可加 `--gold` / `--jade` / `--dark`）；
  - 标签使用 `.tag`（琥珀）、`.tag-jade`（青绿）、`.tag-gold`（贡椒金强调）、`.tag-red`（朱红）；
  - 底部操作区 `.travel-card__footer` 放 `.travel-card__meta` 与 `.travel-card__actions`；
  - 横向卡片可加 `.travel-card--horizontal`（宽屏左图右文，窄屏自动堆叠）；
  - 卡片本身可同时加 `.reveal` 做渐入。
- `.travel-card__desc` 最多显示 3 行（超出省略），请把长文放进详情弹窗。

### 8.6 辣度指示器 `.spice-meter`

```html
<span class="spice-meter" data-level="3" role="img" aria-label="辣度 3 级，共 5 级">
  <span class="spice-meter__level"></span>
  <span class="spice-meter__level"></span>
  <span class="spice-meter__level"></span>
  <span class="spice-meter__level"></span>
  <span class="spice-meter__level"></span>
  <span class="spice-meter__text">中辣</span>
</span>
```

- 5 个 `.spice-meter__level` 必须排在最前（`data-level="1~5"` 通过 `:nth-child(-n + N)` 点亮），`.spice-meter__text` 放最后；也可直接给对应等级加 `.is-on`。
- 修饰：`.spice-meter--sm`（紧凑）、`.spice-meter--jade`（青绿版本）。`data-level="0"` 表示不辣。
- 建议辣度文案：1 微辣、2 小辣、3 中辣、4 特辣、5 衡东爆辣。

### 8.7 其他可复用类

- `.notice-bar` / `.notice-bar--jade`：暖色提示条。
- `.tag` 系列、`.text-link`、`.stat`、`.stat__value` / `.stat__label`。
- `.section`（上下大留白）、`.section--tight`、`.section--warm`；`.container--narrow`。
- `.prose`：正文排版容器（段落 / 列表 / 强调）。
- `.reveal`、`.reveal--left`、`.reveal--right`、`.reveal--zoom`，配合内联 `style="--reveal-delay: 80ms"` 做错峰出现。
- `.sr-only`：仅供读屏的文本；`.skip-link` 由 `layout.js` 自动注入。

---

## 9. 交互与无障碍约定

- 所有仅图标按钮必须提供 `aria-label`；动态图标按钮状态变化时同步更新 `aria-label` / `aria-pressed` / `aria-expanded`。
- 弹窗与抽屉已内建焦点圈定与 ESC 关闭；页面不要再全局监听 `Escape` 抢焦点。
- 卡片内若整卡可点，请使用真实 `<button>` / `<a>`，避免在 `div` 上挂点击。
- 页面级动画请遵守 `prefers-reduced-motion: reduce`（`base.css` 已对全局过渡与 `.reveal` 做降级）。
- 颜色对比：正文用 `--ink-primary` / `--ink-secondary`，不要用 `--ink-muted` 承载重要信息；深色底上用 `--ink-on-dark` 系列。

---

## 10. 合并前自检清单

1. 页面骨架的 CSS / JS 引入顺序与第 2 节一致，未引入任何第三方资源、`type="module"` 或 `fetch(`。
2. `body[data-page]` 已设置且属于约定 6 个值之一；`#site-header` / `#site-footer` / `<main>` 占位齐全。
3. 新增/修改的 JS 均通过 `node --check`。
4. 直接双击 HTML 以 `file://` 打开：导航高亮正确、移动端汉堡菜单可用、页脚完整、图片正常显示。
5. 点击「我的行程单」能打开抽屉；加入/移除后导航徽章实时变化；刷新后行程保留；「复制文本行程单」在 `file://` 下可用。
6. 卡片「查看详情」通过 `HengdongModal.open()` 打开，ESC / 遮罩 / 关闭按钮均可关闭，关闭后页面可正常滚动。
7. 动态渲染卡片后调用了 `HengdongUI.observeReveals()`，卡片能正常渐入且不长期停留在透明状态。
8. 窄屏（≤ 900px、≤ 560px）下无横向滚动条，筛选栏、卡片、弹窗、抽屉布局正常。
