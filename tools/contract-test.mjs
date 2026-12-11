// 生成契约 executable spec：封闭渲染、配置可序列化、受控枚举、AI 层 import 白名单。
// 不依赖 jsdom：原型链检查与配置方法调用不触碰 DOM。
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = (p) => pathToFileURL(path.join(ROOT, 'dist/js', p)).href

const { QueryTablePage } = await import(dist('core/pages/query-table-page.js'))
const { DictPage } = await import(dist('core/pages/dict-page.js'))
const { TreeListPage } = await import(dist('core/pages/tree-list-page.js'))
const { AdminPage, OverviewPage } = await import(dist('core/pages/admin-page.js'))
const { PortalPage } = await import(dist('core/pages/portal-page.js'))
const { LoginPage } = await import(dist('core/pages/login-page.js'))
const { ErrorPage } = await import(dist('core/pages/error-page.js'))
const { ICON_NAMES } = await import(dist('core/dom.js'))

// 每个基类暴露给 AI 层的配置方法白名单：子类原型链上只允许出现这些方法。
const BASES = [
  {
    cls: QueryTablePage,
    config: ['listApi', 'queryFields', 'columns', 'formFields', 'rowKey', 'rowActions', 'createLabel', 'saveApi', 'removeApi'],
    calls: [
      ['listApi', []], ['queryFields', []], ['columns', []], ['formFields', []], ['rowKey', []],
      ['rowActions', []], ['createLabel', []], ['saveApi', []], ['saveApi', [7]], ['removeApi', [7]],
    ],
  },
  {
    cls: DictPage,
    config: ['typesApi', 'itemsApi', 'itemColumns', 'itemFormFields'],
    calls: [['typesApi', []], ['itemsApi', []], ['itemColumns', []], ['itemFormFields', []]],
  },
  {
    cls: TreeListPage,
    config: ['treeApi', 'listApi', 'filterParam', 'columns', 'treeTitle', 'queryFields'],
    calls: [['treeApi', []], ['listApi', []], ['filterParam', []], ['columns', []], ['treeTitle', []], ['queryFields', []]],
  },
  {
    cls: OverviewPage,
    config: ['overviewApi', 'links'],
    calls: [['overviewApi', []], ['links', []]],
  },
  {
    cls: PortalPage,
    config: ['sections', 'repos'],
    calls: [['repos', []]], // sections() 返回 DOM（区块助手产物），序列化断言只覆盖配置方法
  },
  {
    cls: LoginPage,
    config: ['brand', 'loginApi', 'fields', 'options', 'successRoute'],
    calls: [['brand', []], ['loginApi', []], ['fields', []], ['options', []], ['successRoute', []]],
  },
  {
    cls: ErrorPage,
    config: ['status', 'actions', 'links', 'details'],
    calls: [['status', []], ['actions', []], ['links', []], ['details', []]],
  },
]

const ENUMS = {
  queryWidget: ['input', 'select', 'daterange', 'number'],
  formWidget: ['input', 'number', 'select', 'textarea', 'date', 'password'],
  render: ['text', 'tag', 'datetime', 'date', 'money'],
  tone: ['success', 'danger', 'warning', 'info', 'neutral', 'accent'],
  align: ['left', 'center', 'right'],
  action: ['view', 'edit', 'delete'],
  method: ['GET', 'POST', 'PUT', 'DELETE'],
  errKind: ['notfound', 'forbidden', 'server', 'network', 'maintenance'],
  errAction: ['retry', 'back', 'home', 'route'],
  repoTone: ['info', 'amber', 'teal', 'ember', 'gold'],
}

function nearestBase(cls) {
  for (const b of BASES) if (b.cls.prototype.isPrototypeOf(cls.prototype)) return b
  return null
}

// 返回子类相对基类新增/覆写的方法中不在白名单里的部分。
function sealedViolations(cls, base) {
  const bad = []
  let p = cls.prototype
  while (p && p !== base.cls.prototype && p !== Object.prototype) {
    for (const k of Object.getOwnPropertyNames(p)) {
      if (k !== 'constructor' && !base.config.includes(k)) bad.push(k)
    }
    p = Object.getPrototypeOf(p)
  }
  return bad
}

const IMPORT_ALLOW = /^\.\.\/core\/(pages\/[a-z-]+|schema)\.js$/
const FORBIDDEN = [
  [/\bdocument\s*\./, 'document.'],
  [/\bwindow\s*\./, 'window.'],
  [/\blocation\s*\./, 'location.'],
  [/createElement|innerHTML|querySelector|classList|localStorage/, 'DOM API'],
  [/\.style\b/, '.style'],
  [/\bh\s*\(/, 'h() 渲染助手'],
  [/\bicon\s*\(/, 'icon() 渲染助手'],
  [/\brequest\s*\(/, 'request() 数据层'],
  [/\bfetch\s*\(/, 'fetch()'],
]

function sourceViolations(src) {
  const bad = []
  for (const m of src.matchAll(/from\s+'([^']+)'/g)) {
    if (!IMPORT_ALLOW.test(m[1])) bad.push(`import ${m[1]}`)
  }
  for (const [re, label] of FORBIDDEN) if (re.test(src)) bad.push(label)
  return bad
}

// 自动发现 AI 生成层：src/pages 下每个导出类都必须挂在某个基类上。
const pageFiles = readdirSync(path.join(ROOT, 'src/pages')).filter((f) => f.endsWith('.ts'))
const pages = []
for (const f of pageFiles) {
  const mod = await import(dist(`pages/${f.replace(/\.ts$/, '.js')}`))
  for (const [name, v] of Object.entries(mod)) {
    if (typeof v === 'function' && v.prototype && Object.getPrototypeOf(v) !== Function.prototype) {
      pages.push({ file: f, name, cls: v })
    }
  }
}

let passed = 0
function test(name, fn) {
  fn()
  passed++
  console.log(`ok - ${name}`)
}

test('everyAiPageExtendsABaseAndSealsRendering', () => {
  assert.ok(pages.length >= 5, `expected >=5 pages, got ${pages.length}`)
  for (const { file, name, cls } of pages) {
    const base = nearestBase(cls)
    assert.ok(base, `${file}:${name} 未继承任何页面基类`)
    assert.deepEqual(sealedViolations(cls, base), [], `${file}:${name} 覆写/新增了封闭方法`)
  }
  assert.equal(typeof AdminPage.prototype.mount, 'function')
  assert.equal(typeof PortalPage.prototype.unmount, 'function')
})

test('guardRejectsRogueOverridesAndExtraMethods', () => {
  const base = BASES[0]
  class RogueMount extends QueryTablePage {
    mount() {}
  }
  class RogueContent extends QueryTablePage {
    content() {}
    hack() {}
  }
  assert.deepEqual(sealedViolations(RogueMount, base), ['mount'])
  assert.deepEqual(sealedViolations(RogueContent, base).sort(), ['content', 'hack'])
  assert.deepEqual(sourceViolations("import { h } from '../core/dom.js'\nel.innerHTML = x"), [
    'import ../core/dom.js',
    'DOM API',
  ])
})

test('adminConfigIsJsonSerializable', () => {
  for (const { name, cls } of pages) {
    const base = nearestBase(cls)
    if (!base.calls.length) continue
    const inst = new cls()
    for (const [m, args] of base.calls) {
      const v = inst[m](...args)
      assert.deepStrictEqual(JSON.parse(JSON.stringify(v)), v, `${name}.${m}() 含不可序列化值`)
    }
  }
})

test('configUsesOnlyControlledEnums', () => {
  const inEnum = (set, v, where) => assert.ok(ENUMS[set].includes(v), `${where}: ${v} 不在 ${set} 目录内`)
  for (const { name, cls } of pages) {
    const base = nearestBase(cls)
    if (!base.calls.length) continue
    const inst = new cls()
    const cfg = Object.fromEntries(base.calls.map(([m, args]) => [m, inst[m](...args)]))
    for (const q of cfg.queryFields ?? []) {
      inEnum('queryWidget', q.widget, `${name}.queryFields.${q.name}`)
      if (q.param != null) {
        assert.ok(typeof q.param === 'string' || (Array.isArray(q.param) && q.param.length === 2), `${name}.${q.name}.param 形态非法`)
      }
      if (q.widget === 'select') assert.ok(q.options?.length, `${name}.${q.name} select 缺 options`)
    }
    for (const c of cfg.columns ?? cfg.itemColumns ?? []) {
      if (c.render) inEnum('render', c.render, `${name}.columns.${c.field}`)
      if (c.align) inEnum('align', c.align, `${name}.columns.${c.field}`)
      for (const [k, v] of Object.entries(c.map ?? {})) inEnum('tone', v.tone, `${name}.columns.${c.field}.map.${k}`)
    }
    for (const f of cfg.formFields ?? cfg.itemFormFields ?? cfg.fields ?? []) {
      inEnum('formWidget', f.widget, `${name}.formFields.${f.name}`)
      if (f.span != null) assert.ok(f.span === 1 || f.span === 2, `${name}.${f.name}.span 非法`)
      if (f.widget === 'select') assert.ok(f.options?.length, `${name}.${f.name} select 缺 options`)
    }
    for (const a of cfg.rowActions ?? []) {
      inEnum('action', a.action, `${name}.rowActions`)
      if (a.tone) inEnum('tone', a.tone, `${name}.rowActions`)
    }
    for (const key of ['listApi', 'typesApi', 'itemsApi', 'treeApi', 'overviewApi', 'loginApi']) {
      const api = cfg[key]
      if (!api) continue
      assert.ok(api.url.startsWith('/'), `${name}.${key}.url 必须是站内路径`)
      if (api.method) inEnum('method', api.method, `${name}.${key}`)
    }
    for (const l of cfg.links ?? []) assert.ok(l.route.startsWith('#/'), `${name}.links.${l.label}.route 必须是 hash 路由`)
    for (const r of cfg.repos ?? []) {
      assert.ok(r.url.startsWith('https://github.com/'), `${name}.repos.${r.name}.url 必须是 GitHub 地址`)
      inEnum('repoTone', r.tone, `${name}.repos.${r.name}.tone`)
      for (const k of ['name', 'lang', 'path', 'desc']) {
        assert.ok(typeof r[k] === 'string' && r[k].length > 0, `${name}.repos.${r.name}.${k} 缺失`)
      }
    }
    if (cfg.successRoute != null) assert.ok(cfg.successRoute.startsWith('#/'), `${name}.successRoute 必须是 hash 路由`)
    if (cfg.status) {
      inEnum('errKind', cfg.status.kind, `${name}.status.kind`)
      assert.ok(typeof cfg.status.title === 'string' && cfg.status.title.length > 0, `${name}.status.title 缺失`)
    }
    for (const a of cfg.actions ?? []) {
      inEnum('errAction', a.action, `${name}.actions.${a.label}`)
      if (a.kind) assert.ok(['primary', 'ghost'].includes(a.kind), `${name}.actions.${a.label}.kind 非法`)
      if (a.action === 'route') assert.ok(a.route?.startsWith('#/'), `${name}.actions.${a.label} route 动作缺 hash 路由`)
    }
  }
})

test('aiLayerSourceStaysWithinContract', () => {
  for (const f of pageFiles) {
    const src = readFileSync(path.join(ROOT, 'src/pages', f), 'utf8')
    assert.deepEqual(sourceViolations(src), [], `${f} 越出契约面`)
    for (const m of src.matchAll(/\bicon:\s*'([^']+)'/g)) {
      assert.ok(ICON_NAMES.includes(m[1]), `${f}: 图标 ${m[1]} 不在目录内`)
    }
  }
})

test('guardRejectsUnknownIconAndForbiddenImport', () => {
  assert.ok(!ICON_NAMES.includes('rocket'))
  assert.deepEqual(sourceViolations("import { toast } from '../core/ui.js'"), ['import ../core/ui.js'])
})

// ── 主题契约：调色板唯一来源是 themes.ts，样式只准引用 token ──
const { BUILTIN_THEMES, TOKEN_KEYS } = await import(dist('core/themes.js'))

test('themesAreSerializableTokenCompleteAndUnique', () => {
  const keys = BUILTIN_THEMES.map((t) => t.key)
  assert.equal(new Set(keys).size, keys.length, '主题 key 重复')
  assert.ok(BUILTIN_THEMES.length >= 1 && BUILTIN_THEMES.length <= 2, '内置主题数量应为 1-2 个')
  for (const t of BUILTIN_THEMES) {
    assert.deepStrictEqual(JSON.parse(JSON.stringify(t)), t, `${t.key} 含不可序列化值`)
    assert.deepEqual(Object.keys(t.tokens).sort(), [...TOKEN_KEYS].sort(), `${t.key} token 集合与契约不一致`)
    assert.ok(['light', 'dark'].includes(t.scheme), `${t.key}.scheme 非法`)
    for (const [k, v] of Object.entries(t.tokens)) assert.ok(typeof v === 'string' && v.length > 0, `${t.key}.${k} 空值`)
  }
})

test('stylesContainNoRawColorsOnlyThemeTokens', () => {
  for (const f of readdirSync(path.join(ROOT, 'styles')).filter((f) => f.endsWith('.scss'))) {
    const src = readFileSync(path.join(ROOT, 'styles', f), 'utf8')
    const literals = [...(src.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []), ...(src.match(/rgba?\(/g) ?? [])]
    assert.deepEqual(literals, [], `${f} 含未主题化的颜色字面量：${literals.slice(0, 5).join(', ')}`)
  }
})

test('themesCssCoversEveryBuiltinAndRootFallback', () => {
  const css = readFileSync(path.join(ROOT, 'dist/css/themes.css'), 'utf8')
  assert.ok(css.includes(':root {'), '缺 :root 兜底（JS 启动前首屏需要完整 token）')
  for (const t of BUILTIN_THEMES) {
    assert.ok(css.includes(`[data-theme="${t.key}"]`), `themes.css 缺主题 ${t.key}`)
  }
  for (const k of TOKEN_KEYS) assert.ok(css.includes(`${k}:`), `themes.css 缺 token ${k}`)
})

console.log(`\n${passed} contract tests passed`)