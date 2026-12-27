# 衡东旅游网站（hengdong-lvyou）项目开发规范

本文档定义本仓库的固定技术栈、架构铁律、视觉规范与协作底线。所有参与本项目的开发者与 AI 助手在新增页面、修改样式或编写脚本前，必须严格遵守以下规则。

---

## 一、 核心架构铁律（严格 MPA，严禁 SPA）

1. **必须采用多页面应用（MPA）架构**：
   - 每个核心业务模块必须拆分为独立的根级 `.html` 文件（当前包含 `index.html`、`attractions.html`、`attraction-detail.html`）。
   - 页面之间必须通过原生 `<a href="目标页面.html">` 进行真实的浏览器整页跳转。
2. **严禁一切 SPA（单页应用）实现方式**：
   - 严禁使用 Hash 路由（如 `#/attractions`）、History API 无刷新切页（`history.pushState` 模拟多页切换）或通过隐藏/显示多个 `<section>` 容器来伪造独立页面。
   - 如需新增功能栏目（例如土菜美食专页、游玩路线专页、交通出行专页等），必须创建对应的新 `.html` 文件，严禁塞入已有页面假装子页面。
3. **详情页参数传递规范**：
   - 同一模板类的详情页（如 `attraction-detail.html`）允许通过 URL 查询参数（如 `?id=luo-ronghuan`）读取本地静态数据渲染对应详情。
   - 详情页必须处理“无参数”或“无效 ID”的边界情况，展示友好的回退引导界面，禁止白屏或抛出未捕获异常。

---

## 二、 技术栈与零构建硬性约束

1. **纯原生前端三件套**：
   - 仅允许使用原生 **HTML5 + CSS3 + Vanilla JavaScript**。
   - **严禁**引入任何前端框架或运行时库（包括但不限于 React、Vue、Angular、Svelte、jQuery、Bootstrap、Tailwind CSS 等）。
   - **严禁**引入构建工具、CSS 预处理器或 Node 运行时依赖（如 Vite、Webpack、Rollup、Sass、Less、`package.json`、`node_modules`）。
2. **严禁外部 CDN 依赖**：
   - 严禁在 HTML/CSS/JS 中加载任何第三方 CDN 的脚本、样式表、字体文件或网络图床链接。
   - 所有字体使用本地优雅的系统衬线/无衬线字体栈，所有图片必须本地化存储在 `assets/images/` 中并使用相对路径引用。
3. **双模式开箱即用兼容（`file://` 与 HTTP 静态服务器）**：
   - 网站必须保证在“**本地直接双击 `.html` 文件（`file://` 协议）**”以及“**任意 HTTP 静态服务器托管**”两种模式下均零报错、功能完全一致。
   - **严禁使用 `<script type="module">`**（在 `file://` 协议下会触发浏览器 CORS 拦截导致脚本失效）。
   - **严禁使用 `fetch()` / `XMLHttpRequest` 读取本地 JSON 或 HTML 片段**。
   - 所有 JS 文件必须通过 `<script defer src="...">` 按“数据层 -> 公共层 -> 页面层”顺序引入；每个脚本内部必须使用 IIFE 闭包封装，仅通过有限的全局命名空间（`window.HengdongData`、`window.HengdongUtils`、`window.HengdongLayout`）交换数据与能力，避免全局作用域污染。

---

## 三、 严禁一切 Emoji 规则

1. **全局零 Emoji 铁律**：
   - 在本项目的 **HTML、CSS、JavaScript、Markdown 文档（含本文件与 README）、代码注释、页面文案及按钮标签**中，**严禁出现任何 Emoji 表情符号**（包括彩色表情、符号型 Emoji、国旗/天气/地标/食物等 Unicode Emoji 字符）。
2. **视觉图标替代规范**：
   - 页面需要小图标（如定位、时间、门票、搜索、箭头、关闭、菜单等）时，一律使用克制、统一线宽（`stroke-width="1.6"` 或 `1.75"`）的**原生内联线性 SVG**，并正确标注 `aria-hidden="true"`。
   - 强调性装饰可使用东方印章式边框文字、细线分隔符或色点，保持湖湘人文网站的沉静质感。

---

## 四、 目录结构与关注点分离规范

```text
hengdong-lvyou/
├── AGENTS.md                   # 项目固定开发规范（本文件）
├── README.md                   # 项目简介与本地预览说明
├── index.html                  # 首页
├── attractions.html            # 精选景点列表页
├── attraction-detail.html      # 景点详情页
├── css/
│   ├── tokens.css              # 设计令牌（颜色、字体、间距、圆角、阴影）
│   ├── base.css                # 样式重置、排版基底、通用容器与无障碍类
│   ├── components.css          # 跨页共享组件（页眉、页脚、按钮、卡片、面包屑等）
│   └── pages/
│       ├── home.css            # 首页专属样式
│       ├── attractions.css     # 景点列表页专属样式
│       └── detail.css          # 景点详情页专属样式
├── js/
│   ├── data/                   # 纯静态结构化数据（挂载至 window.HengdongData）
│   ├── common/                 # 跨页共享工具与公共布局渲染（utils.js, layout.js）
│   └── pages/                  # 各独立页面专属交互脚本（与页面一一对应）
└── assets/
    └── images/                 # 本地离线配图，统一使用小写连字符命名
```

### 关注点分离约束
- **CSS 四层加载顺序**：每个 HTML 页面必须按 `tokens.css` -> `base.css` -> `components.css` -> `pages/<page>.css` 的顺序引入样式，严禁在 HTML 中写 `<style>` 块或滥用行内 `style=""`。
- **JS 分层加载顺序**：每个 HTML 页面按需引入 `js/data/*.js` -> `js/common/utils.js` -> `js/common/layout.js` -> `js/pages/<page>.js`，严禁在 HTML 标签上写 `onclick=""` 等内联事件处理器。
- **XSS 安全防线**：使用模板字符串拼接 HTML 注入 DOM 时，所有数据文本字段必须经过 `window.HengdongUtils.escapeHtml()` 转义，或优先采用 `textContent` 与 DOM 节点 API。

---

## 五、 视觉设计系统（湖湘山水人文风）

所有页面必须复用 `css/tokens.css` 中定义的设计令牌，不得随意发明脱离体系的刺眼配色：

| 令牌变量 | 色值 | 语义与用途 |
| --- | --- | --- |
| `--color-bg-paper` | `#F7F4EE` | 宣纸暖白，全站主背景色 |
| `--color-surface` | `#FFFDF9` | 素白纸面，卡片与浮层背景 |
| `--color-surface-muted` | `#EFEAE0` | 素笺浅米，次级区块与标签底色 |
| `--color-ink` | `#1E2623` | 墨韵深炭，标题与正文主色 |
| `--color-ink-muted` | `#56635E` | 远山灰墨，说明文字与次要信息 |
| `--color-primary` | `#2B5B53` | 洣水黛青，品牌主色、主按钮与交互高亮 |
| `--color-primary-dark` | `#1F443E` | 深黛青，主按钮悬停态与深色页脚底色 |
| `--color-accent-gold` | `#C97A2B` | 贡椒琥珀，风物亮点与微调强调色 |
| `--color-accent-seal` | `#B83B2A` | 朱砂印红，东方印章徽标与红色景点标签 |

### 响应式与无障碍要求
- 断点规范：移动端 `< 768px`、平板 `768px - 1024px`、桌面端 `> 1024px`。
- 必须支持键盘焦点可见态（`:focus-visible`）及系统“减少动态效果”偏好（`@media (prefers-reduced-motion: reduce)`）。
- 所有 `<img>` 必须声明有意义的 `alt` 属性并明确宽高比容器，避免页面加载时发生明显布局抖动。

---

## 六、 内容真实性与素材规范

- 所有景点名称、所在乡镇、历史背景、土菜名录与交通指引必须真实对应湖南省衡阳市衡东县，严禁虚构不存在的景点或地名。
- 所有本地图片统一放置在 `assets/images/`，命名采用全小写英文与连字符（如 `spot-xiyan-cave.png`），严禁出现中文或空格文件名。

---

## 七、 新增独立页面标准流程（Checklist）

未来扩展新栏目（如 `cuisine.html`、`routes.html`、`guide.html`）时，必须依次完成以下步骤：

1. 在仓库根目录创建独立的 `<page-name>.html`，配置完整的语义化 `<title>`、`<meta name="description">` 及 `<body data-page="<page-key>">`。
2. 在 `css/pages/<page-name>.css` 编写该页专属样式，复用 `tokens.css` 与 `components.css`。
3. 如需页面数据或交互，分别在 `js/data/` 与 `js/pages/<page-name>.js` 中以 IIFE 方式实现，并按规范顺序通过 `<script defer>` 引入。
4. 在 `js/common/layout.js` 的导航配置数组 `NAV_ITEMS` 中注册新页面链接，使全站页眉与页脚自动同步。
5. 验收检查：
   - 确认零 Emoji、零外部 CDN、零 `type="module"`。
   - 在 `file://` 直接打开与本地 HTTP 服务器两种方式下验证页面渲染、跳转、响应式布局与控制台零报错。
