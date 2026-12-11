# Chain Web（原型 v0.1）

与 `chain-executor` 四语言框架同构的前端约束实验：**基类封闭渲染，AI 生成的子类只声明配置**。
本目录是 web 部分的可运行原型，用于讨论页面分类与生成契约，尚未接入真实后端。

## 页面分类 → 基类

| 分类 | 基类 | 子类需要声明 |
|------|------|--------------|
| 1. 管理后台 layout（+ 概览） | `AdminPage` / `OverviewPage` | title、menuKey、概览接口、快捷入口 |
| 2. layout + 查询项 + 列表 + 分页 | `QueryTablePage` | 列表接口、查询字段、列、表单字段、rowKey |
| 3. layout + 字典 | `DictPage` | 类型/字典项接口、字典项列与表单 |
| 4. layout + treelist | `TreeListPage` | 树接口、列表接口、过滤参数名、列 |
| 5. 前端展示主页面 | `PortalPage` | 品牌、导航、用区块目录（hero/卡片/代码/数字/规则/CTA）拼装 |

layout（左菜单 + 顶栏）由 `src/core/shell.ts` 提供，菜单从 `/api/menus` 接口加载（本地为 mock 种子）；
hash 路由独立在 `src/core/router.ts`（精确匹配 + otherwise 回退），`src/core/app.ts` 只做装配。

## 生成契约

- AI 生成层位于 `src/pages/`，每个页面一个类，**只实现配置方法，不写 DOM、不写样式**。
- 契约由 `tools/contract-test.mjs` 强制：子类原型链只允许配置方法（覆写 `mount`/`content` 即红）、
  import 只允许基类与 schema、配置 JSON 往返守恒、widget/render/tone/图标全部查目录。
- 控件（`widget`）、单元格渲染（`render`）、语义色（`tone`）是受控枚举，渲染器查表映射到组件库实现。
- 查询字段 → API 参数 → 分页字段的映射必须显式声明（`param` / `pageParam` 语义由基类固定）。
- 配置全部是可序列化字面量，同一份契约未来可直接下发 JSON 或喂给可视化搭建器。
- SCSS 只存在于 `styles/`（组件库内部），通过 CSS 变量主题 token 换肤。

## 目录

```
src/core/        框架层：schema 类型、dom 助手、mock 接口、UI 基件、组件、页面基类、外壳（shell.ts）、路由（router.ts）、装配（app.ts）
src/pages/       AI 生成层示例：overview / users / dict / depts / home
styles/          SCSS：tokens / base / components / admin / portal
tools/           serve.mjs 静态服务；smoke.mjs 数据层测试；dom-test.mjs 渲染器测试；contract-test.mjs 生成契约测试
```

## 构建与验证

```bash
npm install
npm run build     # tsc + sass → dist/
npm test          # 数据层 14 例 + jsdom 渲染器 16 例 + 生成契约 6 例
npm run serve     # http://localhost:5173/
```

测试钉住的语义（对应 agents.md 的 executable spec 文化）：

- 查询参数映射、日期范围闭区间、部门过滤含子部门递归
- 分页切片与 total 守恒、排序 asc/desc/off 循环
- 新增必填校验、编辑合并、删除确认、**撤销恢复必须还原同一 id**
- 字典主从切换与计数联动、树选过滤、只读查看、批量选择
- 菜单接口加载：骨架屏 → 接口数据渲染、路由先到时激活态补同步、失败错误块与重试恢复
- hash 路由：start 即派发当前 hash、注册表精确匹配、otherwise 回退、stop 后不再响应
- 响应对象是快照，外部篡改不回写数据源（对齐框架「结果不可变」红线）
- 生成契约：子类不得覆写封闭渲染方法、管理页配置可序列化、受控枚举与图标目录、AI 层 import 白名单
  （含反向用例：故意覆写 mount / 越界 import 必须被守卫拒绝）

## 注意事项 / 限制

- **mock 数据**：接口为内置种子数据 + 模拟延迟，刷新页面即复位；未接真实后端、无鉴权。
- **渲染方法封闭在测试期强制，而非编译期**：TypeScript 没有 `final`，`tools/contract-test.mjs`
  通过原型链检查 + 源码扫描拦截覆写与越界 import，随 `npm test` / CI 运行；编译期仍无法阻止子类声明 `mount`。
- 仅同步渲染，无异步页面基类；无 SSR；路由为 hash 原型级实现。
- 浏览器兼容目标为现代浏览器（使用了 `color-mix`、`backdrop-filter`），旧浏览器未做降级。
- 门户页区块目录是封闭集合，目录外的交互需求需要先扩展基类助手，不允许子类直接写 DOM。

## 与讨论稿的差异

- 讨论中的「schema 对象」与「基类」在本原型中合一：配置方法返回的就是可序列化 schema 字面量，
  基类是 schema 的生产者 + 渲染器，两种形态不冲突。
- 字典页按两级主从实现（左类型右字典项）；treelist 按左树右表联动实现，树形表格未做。