# Chain Web（原型 v0.1）

与 `chain-executor` 四语言框架同构的前端约束实验：**基类封闭渲染，AI 生成的子类只声明配置**。
本目录是 web 部分的可运行原型，用于讨论页面分类与生成契约，尚未接入真实后端。
线上预览：https://chain-web.iqduke.workers.dev （Cloudflare Workers Static Assets 静态托管）。

## 页面分类 → 基类

| 分类 | 基类 | 子类需要声明 |
|------|------|--------------|
| 1. 管理后台 layout（+ 概览） | `AdminPage` / `OverviewPage` | title、menuKey、概览接口、快捷入口 |
| 2. layout + 查询项 + 列表 + 分页 | `QueryTablePage` | 列表接口、查询字段、列、表单字段、rowKey |
| 3. layout + 字典 | `DictPage` | 类型/字典项接口、字典项列与表单 |
| 4. layout + treelist | `TreeListPage` | 树接口、列表接口、过滤参数名、列 |
| 5. 前端展示主页面 | `PortalPage` | 品牌、导航、源码仓库链接、用区块目录（hero/卡片/代码/数字/规则/源码仓库/CTA）拼装 |
| 6. 登录页 | `LoginPage` | 品牌展示区文案、登录接口、表单字段、文案选项、成功跳转路由 |
| 7. 错误页 | `ErrorPage` | code、状态（kind/标题/说明）、动作按钮、去处卡片、诊断信息 |

layout（左菜单 + 顶栏）由 `src/core/shell.ts` 提供，菜单从 `/api/menus` 接口加载（本地为 mock 种子）；
hash 路由独立在 `src/core/router.ts`（精确匹配 + otherwise 回退），`src/core/app.ts` 只做装配。
登录走 `#/login`：`POST /api/login` mock 校验种子账号（admin / admin123，或任意 staff 账号 + 123456，
停用账号拒绝），成功后会话写入 `src/core/session.ts`（localStorage），顶栏显示当前用户并提供退出；
匿名时顶栏显示「登录」入口。
错误页走 `#/404` / `#/403` / `#/500`（同一 `ErrorPage` 基类的三个配置子类）；
**所有未注册的 hash 一律回退 404 错误页**（含未注册的 admin 路径），诊断区展示请求路径、
生成的请求 ID（可复制）与发生时间，子类可追加接口与错误堆栈。

## 生成契约

- AI 生成层位于 `src/pages/`，每个页面一个类，**只实现配置方法，不写 DOM、不写样式**。
- 契约由 `tools/contract-test.mjs` 强制：子类原型链只允许配置方法（覆写 `mount`/`content` 即红）、
  import 只允许基类与 schema、配置 JSON 往返守恒、widget/render/tone/图标全部查目录。
- 控件（`widget`）、单元格渲染（`render`）、语义色（`tone`）是受控枚举，渲染器查表映射到组件库实现。
- 查询字段 → API 参数 → 分页字段的映射必须显式声明（`param` / `pageParam` 语义由基类固定）。
- 配置全部是可序列化字面量，同一份契约未来可直接下发 JSON 或喂给可视化搭建器。
- SCSS 只存在于 `styles/`（组件库内部），**不允许出现任何颜色字面量**，全部引用主题 token
  （契约测试扫描 `#hex` / `rgb(` / `rgba(`，出现即红）。

## 主题系统

调色板唯一来源是 `src/core/themes.ts`：每个主题是一份可序列化的 token 表（164 个 CSS 变量，
含语义色、渐变、氛围背景、滚动条、代码高亮等），键集合由契约测试钉住。

- **内置主题 2 个**：`forge` 熔链（深色侧栏 + 暖纸底 + 琥珀/烬橙强调）、
  `celadon` 青瓷（浅色侧栏 + 瓷白底 + 靛蓝/黛青强调）。
- **用户自定义**：管理顶栏与门户导航的「主题设置」打开主题面板——主题库即点即换；
  「定制」进入编辑器，11 个核心色改动即时预览（渐变/氛围背景随主色自动派生），
  保存后写入 localStorage；删除自定义主题可在提示中撤销。
- **JSON 导入导出**：导出当前主题全量 token JSON，粘贴导入即注册并启用；
  key 冲突、token 缺漏/多余、非法 JSON 均显式报错。
- 构建期 `tools/build-themes.mjs` 生成 `dist/css/themes.css`（`:root` 兜底 = 首屏 JS 启动前
  就有完整 token + 每个内置主题一个 `[data-theme]` 块）；自定义主题运行时注入
  `<style data-chain-theme>`。当前选择持久化在 `chain-web.theme`，刷新恢复。

## 目录

```
src/core/        框架层：schema 类型、dom 助手、mock 接口、UI 基件、组件、页面基类（含 login-page.ts / error-page.ts）、外壳（shell.ts）、路由（router.ts）、
                 会话（session.ts）、主题（themes.ts 调色板 / theme.ts 注册表 / theme-panel.ts 面板）、装配（app.ts）
src/pages/       AI 生成层示例：overview / users / dict / depts / home / login / errors（404、403、500）
styles/          SCSS：tokens（仅字体/圆角）/ base / components / admin / portal / login / error，颜色全部走主题 token
tools/           serve.mjs 静态服务；build-themes.mjs 主题 CSS 生成；smoke.mjs 数据层测试；dom-test.mjs 渲染器测试；contract-test.mjs 生成契约测试
```

## 构建与验证

```bash
npm install
npm run build     # tsc → build-themes（生成 themes.css）→ sass → dist/
npm test          # 数据层 17 例 + jsdom 渲染器 31 例 + 生成契约 9 例
npm run serve     # http://localhost:5173/
```

发布到 Cloudflare（纯静态，无需服务端；需先 `wrangler login`）：

```bash
npm run build
rm -rf .publish && mkdir .publish && cp index.html .publish/ && cp -r dist .publish/dist
wrangler deploy --assets .publish --name chain-web --compatibility-date 2026-12-11
```

`index.html` 在仓库根、资源引用 `dist/` 路径，故发布目录须同时含两者；`.publish/` 为临时产物不入库。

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
- 门户源码仓库区：五仓库（chain-web + chain-executor 四语言）GitHub 外链新窗口打开（noopener）、
  clone 命令可复制（无剪贴板时降级为选中 + 提示）、页脚源码列与区块同源配置
- 主题：默认 forge、选择持久化且刷新恢复；token 缺漏拒绝注册；内置主题不可删除；
  删除使用中的自定义主题回退默认；面板即点即换、编辑即时预览、取消还原、保存落盘、删除可撤销；
  JSON 导出 token 全量、导入 key 冲突/坏 JSON 显式报错
- 主题契约：内置主题 1–2 个、key 唯一、可序列化、token 集合与契约一致；
  `styles/` 零颜色字面量；`themes.css` 覆盖 `:root` 兜底与每个内置主题
- 登录：种子凭据校验（错误密码/未知账号/停用账号分别拒绝）、必填校验先于请求、
  失败横幅如实显示接口错误且输入即清除、成功后会话落盘 + 记住账号回填 + 跳转 successRoute、
  密码可见性切换、顶栏会话用户展示与退出确认回登录页、匿名顶栏提供登录入口
- 错误页：状态码/kind 标签/标题如实渲染、动作按钮按配置导航（home 回门户）、
  404/403/500 变体各带自己的 kind 与诊断（500 堆栈首行保留「验证异常：」原样口径）、
  请求 ID 生成且复制有反馈（无剪贴板时降级为选中 + 提示）

## 注意事项 / 限制

- **mock 数据**：接口为内置种子数据 + 模拟延迟，刷新页面即复位；未接真实后端、无鉴权。
- **登录是演示级 mock**：凭据为明文种子（admin/admin123、staff 账号统一 123456），token 不做任何校验，
  无路由守卫（未登录也可直接访问管理页 hash），无过期/刷新/加密；记住账号与会话仅存本机 localStorage。
- **渲染方法封闭在测试期强制，而非编译期**：TypeScript 没有 `final`，`tools/contract-test.mjs`
  通过原型链检查 + 源码扫描拦截覆写与越界 import，随 `npm test` / CI 运行；编译期仍无法阻止子类声明 `mount`。
- 仅同步渲染，无异步页面基类；无 SSR；路由为 hash 原型级实现。
- 错误页的「重试」是整页刷新（`location.reload`），不是局部重新取数；「返回上一页」依赖浏览器历史，
  直接打开错误页时可能无处可退；诊断中的请求 ID / 时间为渲染时生成，仅用于演示排查口径。
- 浏览器兼容目标为现代浏览器（使用了 `color-mix`、`backdrop-filter`），旧浏览器未做降级。
- 门户页区块目录是封闭集合，目录外的交互需求需要先扩展基类助手，不允许子类直接写 DOM。
- **自定义主题只存本机浏览器（localStorage）**：无后端同步、不跨设备/浏览器共享，清缓存即丢失；
  跨设备迁移请用 JSON 导出/导入。
- 主题编辑器只暴露 11 个核心色，渐变与氛围背景随主色派生；其余 token（语义色、代码高亮等）
  需通过导出 JSON 全量编辑后再导入，编辑器内不可逐项调整。

## 与讨论稿的差异

- 讨论中的「schema 对象」与「基类」在本原型中合一：配置方法返回的就是可序列化 schema 字面量，
  基类是 schema 的生产者 + 渲染器，两种形态不冲突。
- 字典页按两级主从实现（左类型右字典项）；treelist 按左树右表联动实现，树形表格未做。