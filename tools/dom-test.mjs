// 渲染器 executable spec：在 jsdom 中钉住基类的查询映射、CRUD、撤销、联动与门户组装。
import assert from 'node:assert/strict'
import jsdomPkg from 'jsdom'

const { JSDOM } = jsdomPkg
const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
  pretendToBeVisual: true,
  url: 'http://localhost/',
})

globalThis.window = dom.window
globalThis.document = dom.window.document
globalThis.location = dom.window.location
globalThis.HTMLElement = dom.window.HTMLElement
globalThis.Event = dom.window.Event
globalThis.localStorage = dom.window.localStorage
globalThis.requestAnimationFrame = dom.window.requestAnimationFrame.bind(dom.window)
globalThis.IntersectionObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
}
dom.window.scrollTo = () => {}
dom.window.Element.prototype.scrollIntoView = () => {}

const { UsersPage } = await import('../dist/js/pages/users.js')
const { DictDemo } = await import('../dist/js/pages/dict.js')
const { DeptMembersPage } = await import('../dist/js/pages/depts.js')
const { OverviewDemo } = await import('../dist/js/pages/overview.js')
const { HomePage } = await import('../dist/js/pages/home.js')
const { request } = await import('../dist/js/core/mock.js')

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const $ = (s) => document.querySelector(s)
const $$ = (s) => Array.from(document.querySelectorAll(s))

async function until(fn, what, timeout = 5000) {
  const t0 = Date.now()
  while (Date.now() - t0 < timeout) {
    if (fn()) return
    await sleep(40)
  }
  throw new Error(`timeout: ${what}`)
}

function clickText(sel, text) {
  const el = $$(sel).find((e) => e.textContent.includes(text))
  assert.ok(el, `element not found: ${sel} ~ ${text}`)
  el.click()
  return el
}

function mount(page) {
  const host = document.createElement('div')
  document.body.append(host)
  page.mount(host)
  return host
}

const total = () => $('.pager__total')?.textContent
const rowCount = () => $$('.data-table tbody tr').length

let passed = 0
async function test(name, fn) {
  await fn()
  passed++
  console.log(`ok - ${name}`)
}

// ── 查询列表页 ───────────────────────────────────────
const usersHost = mount(new UsersPage())

await test('queryTableRendersSeededRows', async () => {
  await until(() => rowCount() === 20 && total() === '共 46 条', 'seeded rows')
  assert.ok($('.data-table tbody tr').textContent.includes('staff1001'))
  assert.ok($('.tag--success'))
})

await test('queryKeywordMapsToParamAndFilters', async () => {
  $('.qf input').value = '林'
  clickText('.query-form__actions button', '查询')
  await until(() => total() === '共 3 条', 'keyword filter')
  assert.ok($$('.data-table tbody tr').every((tr) => tr.textContent.includes('林')))
})

await test('resetClearsQuery', async () => {
  clickText('.query-form__actions button', '重置')
  await until(() => total() === '共 46 条', 'reset')
  assert.equal($('.qf input').value, '')
})

await test('createValidatesRequiredThenSaves', async () => {
  clickText('.data-table__toolbar-right button', '新增用户')
  await until(() => $('.drawer'), 'drawer open')
  clickText('.drawer__foot button', '保存')
  await sleep(60)
  assert.ok($('.form-field__err').textContent.includes('请填写'))
  assert.ok($('.drawer'), 'drawer stays on validation failure')

  $('#ff-name').value = '测试新用户'
  $('#ff-account').value = 'qa8888'
  $('#ff-deptId').value = '23'
  $('#ff-role').value = '测试工程师'
  $('#ff-status').value = '1'
  $('#ff-salary').value = '15000'
  clickText('.drawer__foot button', '保存')
  await until(() => total() === '共 47 条', 'create lands')
  assert.ok($('.toast__msg').textContent.includes('已新增'))
})

await test('deleteConfirmAndUndoRestore', async () => {
  $('.qf input').value = 'qa8888'
  clickText('.query-form__actions button', '查询')
  await until(() => $('.data-table tbody tr')?.textContent.includes('qa8888'), 'locate created row')

  $('.row-action--danger').click()
  await until(() => $('.confirm'), 'confirm dialog')
  clickText('.confirm__footer button', '删除')
  await until(() => total() === '共 0 条', 'delete lands')

  clickText('.toast__action', '撤销')
  await until(() => total() === '共 1 条', 'undo restores')
  assert.ok($('.data-table tbody tr').textContent.includes('qa8888'))
})

await test('editMergesFieldsAndRefreshesCell', async () => {
  $('.qf input').value = 'staff1001'
  clickText('.query-form__actions button', '查询')
  await until(() => $('.data-table tbody tr')?.textContent.includes('staff1001'), 'locate staff1001')
  clickText('.td-actions button', '编辑')
  await until(() => $('.drawer #ff-salary'), 'edit drawer')
  assert.equal($('#ff-name').value, '林之远')
  $('#ff-salary').value = '28000'
  clickText('.drawer__foot button', '保存')
  await until(() => $('.data-table tbody tr').textContent.includes('¥28,000.00'), 'edited cell')
})

await test('viewDrawerIsReadonly', async () => {
  await until(() => !$('.drawer'), 'edit drawer gone')
  clickText('.td-actions button', '查看')
  await until(() => $('.drawer'), 'view drawer')
  assert.ok($('.form-grid--readonly'))
  assert.ok($('#ff-name').disabled)
  clickText('.drawer__foot button', '关闭')
  await until(() => !$('.drawer'), 'drawer closed')
})

await test('sortHeaderCyclesAscDescOff', async () => {
  $('.qf input').value = ''
  clickText('.query-form__actions button', '查询')
  await until(() => total() === '共 47 条', 'full list')
  const salaryBtn = () => $$('.th-sort').find((b) => b.textContent.includes('月薪'))
  const cells = () => $$('.data-table tbody tr td:nth-last-child(2)').map((td) => Number(td.textContent.replace(/[¥,]/g, '')))
  salaryBtn().click()
  await until(() => salaryBtn().textContent.includes('↑'), 'asc active')
  await until(() => cells().length === 20 && cells()[0] <= cells()[1], 'asc rows')
  const asc = cells()
  for (let i = 1; i < asc.length; i++) assert.ok(asc[i - 1] <= asc[i])
  salaryBtn().click()
  await until(() => salaryBtn().textContent.includes('↓'), 'desc active')
  await until(() => cells()[0] >= cells()[1], 'desc rows')
  const desc = cells()
  for (let i = 1; i < desc.length; i++) assert.ok(desc[i - 1] >= desc[i])
  salaryBtn().click()
  await until(() => !$('.th-sort--active'), 'sort cleared')
})

await test('bulkSelectionShowsCountAndCancelKeepsRows', async () => {
  $('.th-chk .chk').click()
  await until(() => $('.data-table__selinfo'), 'selection info')
  assert.ok($('.data-table__selinfo').textContent.includes('已选 20 项'))
  clickText('.data-table__toolbar-left button', '批量删除')
  await until(() => $('.confirm'), 'bulk confirm')
  clickText('.confirm__footer button', '取消')
  await sleep(250)
  assert.equal(total(), '共 47 条')
})

// ── 字典页 ───────────────────────────────────────────
await test('dictMasterDetailSwitchesAndCounts', async () => {
  $$('.toast').forEach((t) => t.remove())
  const host = mount(new DictDemo())
  await until(() => host.querySelectorAll('.dict-type').length === 4, 'dict types')
  await until(() => host.querySelector('.data-table__title')?.textContent.includes('用户状态'), 'dict title')
  await until(() => host.querySelector('.pager__total')?.textContent === '共 2 条', 'first type items')

  host.querySelectorAll('.dict-type')[1].click()
  await until(() => host.querySelector('.data-table__title').textContent.includes('岗位角色'), 'switch type')
  await until(() => host.querySelector('.pager__total').textContent === '共 7 条', 'role items')

  clickText('.data-table__toolbar-right button', '新增字典项')
  await until(() => $('.drawer #ff-label'), 'item drawer')
  $('#ff-label').value = '架构师'
  $('#ff-code').value = 'architect'
  clickText('.drawer__foot button', '保存')
  await until(() => host.querySelector('.pager__total').textContent === '共 8 条', 'item created')
  await until(() => host.querySelectorAll('.dict-type')[1].querySelector('.dict-type__count').textContent === '8', 'count synced')
})

// ── 树表联动页 ───────────────────────────────────────
await test('treeSelectionFiltersListWithDescendants', async () => {
  const host = mount(new DeptMembersPage())
  await until(() => host.querySelectorAll('.tree__row').length > 0 && host.querySelector('.pager__total')?.textContent === '共 47 条', 'tree page ready')
  const expected = (await request({ url: '/api/users' }, { params: { deptId: '2', pageSize: '1' } })).total
  const rd = Array.from(host.querySelectorAll('.tree__row')).find((r) => r.textContent.includes('研发中心'))
  rd.click()
  await until(() => host.querySelector('.pager__total').textContent === `共 ${expected} 条`, 'dept filter')
  clickText('.tree__all', '全部')
  await until(() => host.querySelector('.pager__total').textContent === '共 47 条', 'clear filter')
})

// ── hash 路由 ────────────────────────────────────────
const { HashRouter } = await import('../dist/js/core/router.js')

await test('routerMatchesRegistersFallbackAndStops', async () => {
  const calls = []
  const r = new HashRouter('#/home')
  r.register('#/x', () => calls.push('x'))
    .register('#/y', () => calls.push('y'))
    .otherwise(() => calls.push(`fallback:${location.hash || '#/home'}`))
  location.hash = '#/x'
  await sleep(60) // 先 flush 设 hash 触发的 hashchange，避免与 start 的即时派发重复
  r.start()
  assert.deepEqual(calls, ['x'], 'start dispatches current hash')
  location.hash = '#/y'
  await until(() => calls.length === 2, 'hashchange routed')
  assert.equal(calls[1], 'y')
  r.navigate('#/unknown')
  await until(() => calls.length === 3, 'navigate + fallback')
  assert.equal(calls[2], 'fallback:#/unknown')
  r.stop()
  location.hash = '#/x'
  await sleep(150)
  assert.equal(calls.length, 3, 'stopped router ignores hashchange')
})

// ── 外壳菜单（接口驱动） ─────────────────────────────
const { buildShell, setActiveMenu } = await import('../dist/js/core/shell.js')

await test('shellMenuLoadsFromApiWithSkeletonAndActiveSync', async () => {
  const shell = buildShell()
  const host = document.createElement('div')
  document.body.append(host)
  host.append(shell.root)
  assert.ok(host.querySelector('.menu-skeleton'), 'skeleton while menu in flight')
  setActiveMenu(shell, 'users')
  await until(() => host.querySelectorAll('.sidebar__menu .menu-item').length === 4, 'menu from api')
  const labels = Array.from(host.querySelectorAll('.sidebar__menu .menu-item')).map((b) => b.textContent)
  assert.deepEqual(labels, ['概览', '用户管理', '字典管理', '部门成员'])
  assert.ok(host.querySelector('.menu-item.is-active').textContent.includes('用户管理'), 'active synced after async load')
  assert.equal(host.querySelectorAll('.menu-skeleton').length, 0)
  host.querySelectorAll('.sidebar__menu .menu-item')[2].click()
  assert.equal(location.hash, '#/admin/dict')
  shell.root.remove()
  host.remove()
})

await test('shellMenuErrorShowsRetryAndRecovers', async () => {
  const api = { url: '/api/menus-unavailable' }
  const shell = buildShell(api)
  const host = document.createElement('div')
  document.body.append(host)
  host.append(shell.root)
  await until(() => host.querySelector('.menu-error'), 'menu error state')
  assert.ok(host.querySelector('.menu-error').textContent.includes('菜单加载失败'))
  assert.ok(host.querySelector('.menu-error').textContent.includes('接口不存在'))
  api.url = '/api/menus'
  host.querySelector('.menu-error button').click()
  await until(() => host.querySelectorAll('.sidebar__menu .menu-item').length === 4, 'retry recovers')
  assert.equal(host.querySelector('.menu-error'), null)
  shell.root.remove()
  host.remove()
})

// ── 概览页 ───────────────────────────────────────────
await test('overviewRendersStatsLinksActivity', async () => {
  const host = mount(new OverviewDemo())
  await until(() => host.querySelectorAll('.stat-card').length === 4, 'stat cards')
  assert.equal(host.querySelectorAll('.link-card').length, 4)
  await until(() => host.querySelectorAll('.activity li').length === 5, 'activity')
})

// ── 门户页 ───────────────────────────────────────────
await test('portalAssemblesSectionsFromCatalog', async () => {
  const page = new HomePage()
  const host = document.createElement('div')
  document.body.append(host)
  page.mount(host)
  assert.equal(host.querySelectorAll('.pnav__link').length, 4)
  assert.equal(host.querySelectorAll('.p-section').length, 7)
  assert.ok(host.querySelector('.hero h1').textContent.includes('页面由基类渲染'))
  assert.equal(host.querySelectorAll('.pcard').length, 7)
  assert.ok(host.querySelector('.codewin__pre').textContent.includes('QueryTablePage'))
  assert.equal(host.querySelectorAll('.stats-band__item').length, 4)
  assert.equal(host.querySelectorAll('.rule').length, 4)
  assert.ok(host.querySelector('.pfooter'))
  page.unmount()
})

await test('portalRepoSectionLinksToGitHubWithCloneCopy', async () => {
  $$('.toast').forEach((t) => t.remove())
  const page = new HomePage()
  const host = document.createElement('div')
  document.body.append(host)
  page.mount(host)

  const expected = [
    ['chain-web', 'https://github.com/IQDUKEORG/chain-web', 'TypeScript'],
    ['chain-executor-java', 'https://github.com/iqduke/chain-executor-java', 'Java'],
    ['chain-executor-python', 'https://github.com/iqduke/chain-executor-python', 'Python'],
    ['chain-executor-go', 'https://github.com/iqduke/chain-executor-go', 'Go'],
    ['ChainExecutor.Solution', 'https://github.com/iqduke/ChainExecutor.Solution', 'C#'],
  ]
  const cards = host.querySelectorAll('.repo-card')
  assert.equal(cards.length, expected.length)
  expected.forEach(([name, url, lang], i) => {
    const card = cards[i]
    assert.equal(card.querySelector('h3 a').textContent, name)
    assert.equal(card.querySelector('h3 a').getAttribute('href'), url)
    assert.equal(card.querySelector('.repo-card__lang').textContent, lang)
    assert.ok(card.querySelector('.repo-card__clone code').textContent.startsWith(`git clone ${url}.git`))
    const go = card.querySelector('.repo-card__go')
    assert.equal(go.getAttribute('href'), url)
    assert.equal(go.getAttribute('target'), '_blank')
    assert.equal(go.getAttribute('rel'), 'noopener noreferrer')
  })

  const footerHeads = Array.from(host.querySelectorAll('.pfooter__cols h4')).map((x) => x.textContent)
  assert.ok(footerHeads.includes('源码仓库'))
  const footerLinks = host.querySelectorAll('.pfooter__cols a')
  assert.equal(footerLinks.length, expected.length)
  assert.equal(footerLinks[0].getAttribute('href'), expected[0][1])

  // jsdom 无 clipboard：复制降级为选中 clone 命令 + 提示
  cards[0].querySelector('.repo-card__copy').click()
  await sleep(30)
  assert.ok($$('.toast').some((t) => t.textContent.includes('clone 命令')))
  assert.ok(String(window.getSelection()).includes('git clone'))

  page.unmount()
  host.remove()
})

// ── 登录页 ───────────────────────────────────────────
const { LoginDemo } = await import('../dist/js/pages/login.js')
const sessionMod = await import('../dist/js/core/session.js')

let loginHost = null
function mountLogin() {
  loginHost?.remove()
  loginHost = mount(new LoginDemo())
  return loginHost
}
const loginFill = (host, account, password) => {
  host.querySelector('#ff-account').value = account
  host.querySelector('#ff-password').value = password
}

await test('loginRendersBrandFormAndDemoFill', async () => {
  localStorage.removeItem('chain-web.session')
  localStorage.removeItem('chain-web.last-account')
  $$('.toast').forEach((t) => t.remove())
  const host = mountLogin()
  assert.ok(host.querySelector('.login__showcase h1').textContent.includes('页面由基类渲染'))
  assert.equal(host.querySelectorAll('.login__points li').length, 3)
  assert.equal(host.querySelector('#ff-password').type, 'password')

  host.querySelector('.input-affix__btn').click()
  assert.equal(host.querySelector('#ff-password').type, 'text')
  host.querySelector('.input-affix__btn').click()
  assert.equal(host.querySelector('#ff-password').type, 'password')

  const demoBtn = Array.from(host.querySelectorAll('.login__row button')).find((b) => b.textContent.includes('填入演示账号'))
  demoBtn.click()
  assert.equal(host.querySelector('#ff-account').value, 'admin')
  assert.equal(host.querySelector('#ff-password').value, 'admin123')
})

await test('loginValidatesRequiredBeforeRequest', async () => {
  const host = mountLogin()
  host.querySelector('.login__submit').click()
  await sleep(80)
  assert.ok(host.querySelector('.form-field__err').textContent.includes('请填写'))
  assert.equal(host.querySelector('.login__submit').disabled, false)
  assert.equal(sessionMod.currentSession(), null)
})

await test('loginWrongPasswordShowsBannerAndKeepsForm', async () => {
  const host = mountLogin()
  loginFill(host, 'admin', 'wrong-pass')
  host.querySelector('.login__submit').click()
  await until(() => !host.querySelector('.login__error').hidden, 'error banner')
  assert.ok(host.querySelector('.login__error').textContent.includes('账号或密码错误'))
  assert.equal(host.querySelector('.login__submit').disabled, false)
  assert.equal(sessionMod.currentSession(), null)
  host.querySelector('#ff-password').value = 'x'
  host.querySelector('#ff-password').dispatchEvent(new Event('input', { bubbles: true }))
  assert.equal(host.querySelector('.login__error').hidden, true, 'typing clears banner')
})

await test('loginDisabledAccountRejected', async () => {
  const host = mountLogin()
  loginFill(host, 'staff1007', '123456')
  host.querySelector('.login__submit').click()
  await until(() => !host.querySelector('.login__error').hidden, 'disabled error')
  assert.ok(host.querySelector('.login__error').textContent.includes('账号已停用'))
  assert.equal(sessionMod.currentSession(), null)
})

await test('loginSuccessPersistsSessionRememberAndRedirects', async () => {
  const host = mountLogin()
  loginFill(host, 'admin', 'admin123')
  host.querySelector('#login-remember').checked = true
  host.querySelector('.login__submit').click()
  await until(() => location.hash === '#/admin/overview', 'redirect to successRoute')
  const s = sessionMod.currentSession()
  assert.equal(s.account, 'admin')
  assert.equal(s.name, '管理员')
  assert.ok(s.token)
  assert.ok(s.loginAt)
  assert.equal(localStorage.getItem('chain-web.last-account'), 'admin')
  assert.ok($('.toast__msg').textContent.includes('欢迎回来'))

  const host2 = mountLogin()
  assert.equal(host2.querySelector('#ff-account').value, 'admin', 'remembered account prefilled')
  assert.equal(host2.querySelector('#login-remember').checked, true)
})

await test('shellShowsSessionUserAndLogoutReturnsToLogin', async () => {
  const shell = buildShell()
  const host = document.createElement('div')
  document.body.append(host)
  host.append(shell.root)
  assert.ok(host.querySelector('.topbar__user').textContent.includes('管理员'))
  assert.equal(host.querySelector('.avatar').textContent, '管')
  host.querySelector('[aria-label="退出登录"]').click()
  await until(() => $('.confirm'), 'logout confirm')
  clickText('.confirm__footer button', '退出')
  await until(() => sessionMod.currentSession() === null, 'session cleared')
  await until(() => location.hash === '#/login', 'back to login route')
  shell.root.remove()
  host.remove()

  const shell2 = buildShell()
  const host2 = document.createElement('div')
  document.body.append(host2)
  host2.append(shell2.root)
  const loginBtn = Array.from(host2.querySelectorAll('.topbar__right button')).find((b) => b.textContent === '登录')
  assert.ok(loginBtn, 'anonymous shell offers login entry')
  assert.equal(host2.querySelector('.topbar__user'), null)
  shell2.root.remove()
  host2.remove()
  loginHost?.remove()
  localStorage.removeItem('chain-web.last-account')
})

// ── 错误页 ───────────────────────────────────────────
const { NotFoundPage, ForbiddenPage, ServerErrorPage } = await import('../dist/js/pages/errors.js')

let errHost = null
function mountError(page) {
  errHost?.remove()
  errHost = mount(page)
  return errHost
}

await test('errorRendersCodeKindActionsLinksAndDiag', async () => {
  $$('.toast').forEach((t) => t.remove())
  const host = mountError(new NotFoundPage())
  assert.equal(host.querySelector('.err__code').textContent, '404')
  assert.ok(host.querySelector('.err__kind').textContent.includes('资源不存在'))
  assert.ok(host.querySelector('.err__title').textContent.includes('页面走丢了'))
  assert.equal(host.querySelectorAll('.err__actions button').length, 2)
  assert.equal(host.querySelectorAll('.err__links .link-card').length, 3)
  assert.ok(host.querySelector('.err__visual svg'), 'broken chain visual')
  const diag = host.querySelector('.err__diag')
  assert.ok(diag.querySelector('summary').textContent.includes('诊断信息'))
  assert.ok(diag.textContent.includes('请求路径'))
  assert.ok(diag.textContent.includes(location.hash || '#/home'))
  assert.ok(/req-[a-z0-9]+-[a-z0-9]+/.test(diag.textContent), 'request id generated')
})

await test('errorHomeActionNavigatesToPortal', async () => {
  const host = mountError(new NotFoundPage())
  const homeBtn = Array.from(host.querySelectorAll('.err__actions button')).find((b) => b.textContent.includes('返回门户'))
  homeBtn.click()
  await until(() => location.hash === '#/home', 'home action routes')
})

await test('errorVariantsCarryOwnKindAndDiagnostics', async () => {
  const forbidden = mountError(new ForbiddenPage())
  assert.equal(forbidden.querySelector('.err__code').textContent, '403')
  assert.ok(forbidden.querySelector('.err__kind').textContent.includes('访问受限'))
  assert.ok(forbidden.querySelector('.err__diag').textContent.includes('/api/admin/audit'))

  const server = mountError(new ServerErrorPage())
  assert.equal(server.querySelector('.err__code').textContent, '500')
  assert.ok(server.querySelector('.err__kind').textContent.includes('服务异常'))
  assert.ok(server.querySelector('.err__diag').textContent.includes('/api/reports/quarterly'))
  assert.ok(server.querySelector('.err__trace').textContent.includes('验证异常：'), 'first-error message kept verbatim')
  assert.ok(server.querySelector('.err__trace').textContent.includes('ChainExecutor.execute'))
})

await test('errorCopyRequestIdFallsBackToSelection', async () => {
  const host = mountError(new ServerErrorPage())
  host.querySelector('.err__copy').click()
  await until(() => $$('.toast__msg').some((t) => t.textContent.includes('请求 ID')), 'copy feedback toast')
  errHost?.remove()
  errHost = null
})

// ── 主题系统 ─────────────────────────────────────────
const themeMod = await import('../dist/js/core/theme.js')
const { BUILTIN_THEMES, TOKEN_KEYS } = await import('../dist/js/core/themes.js')
const { openThemePanel } = await import('../dist/js/core/theme-panel.js')

await test('themeInitAppliesDefaultAndPersistsChoice', async () => {
  themeMod.initThemes()
  assert.equal(document.documentElement.getAttribute('data-theme'), 'forge')
  themeMod.applyTheme('celadon')
  assert.equal(document.documentElement.getAttribute('data-theme'), 'celadon')
  assert.equal(localStorage.getItem('chain-web.theme'), 'celadon')
  themeMod.initThemes()
  assert.equal(themeMod.currentThemeKey(), 'celadon', 'reload restores saved choice')
})

await test('registerThemeValidatesTokensAndInjectsStyle', async () => {
  const base = BUILTIN_THEMES[0]
  assert.throws(() => themeMod.registerTheme({ ...base, key: 'broken', tokens: { '--paper': '#fff' } }), /缺少 token/)
  const custom = { ...base, key: 'qa-custom', name: 'QA 主题', tokens: { ...base.tokens, '--amber': '#123456' } }
  themeMod.registerTheme(custom)
  const style = document.querySelector('style[data-chain-theme="qa-custom"]')
  assert.ok(style.textContent.includes('--amber: #123456'))
  assert.equal(themeMod.removeTheme('forge'), false, 'builtin cannot be removed')
  themeMod.applyTheme('qa-custom')
  assert.equal(themeMod.removeTheme('qa-custom'), true)
  assert.equal(themeMod.currentThemeKey(), 'forge', 'removing active falls back to default')
  assert.equal(document.querySelector('style[data-chain-theme="qa-custom"]'), null)
})

await test('themePanelAppliesBuiltinsAndEditsLiveWithSaveCancel', async () => {
  $$('.toast').forEach((t) => t.remove())
  openThemePanel()
  await until(() => $('.drawer .theme-card'), 'theme panel open')
  assert.equal($$('.theme-card').length, 2)
  $$('.theme-card')[1].click()
  await until(() => document.documentElement.getAttribute('data-theme') === 'celadon', 'card applies theme')
  assert.ok($('.theme-card.is-active').textContent.includes('青瓷'))

  clickText('.theme-card__actions button', '定制')
  await until(() => $('.theme-editor input[type="color"]'), 'editor open')
  const color = $('.theme-editor input[type="color"]')
  color.value = '#225588'
  color.dispatchEvent(new Event('input', { bubbles: true }))
  await until(() => document.documentElement.getAttribute('data-theme') === 'draft-preview', 'live draft preview')
  assert.ok(document.querySelector('style[data-chain-theme="draft-preview"]').textContent.includes('#225588'))

  clickText('.drawer__foot button', '取消')
  await until(() => document.documentElement.getAttribute('data-theme') === 'celadon', 'cancel reverts')
  assert.equal(document.querySelector('style[data-chain-theme="draft-preview"]'), null)

  clickText('.theme-card__actions button', '定制')
  await until(() => $('.theme-editor input[type="color"]'), 'editor again')
  $('.theme-editor__name input').value = 'QA 定制主题'
  clickText('.drawer__foot button', '保存主题')
  await until(() => themeMod.currentThemeKey().startsWith('custom-'), 'saved custom active')
  assert.ok(JSON.parse(localStorage.getItem('chain-web.custom-themes')).some((t) => t.name === 'QA 定制主题'))
  assert.equal(document.querySelector('style[data-chain-theme="draft-preview"]'), null)

  $('.theme-card.is-active .btn--danger-ghost').click()
  await until(() => $('.confirm'), 'delete confirm')
  clickText('.confirm__footer button', '删除')
  await until(() => !themeMod.currentThemeKey().startsWith('custom-'), 'deleted falls back')
  clickText('.toast__action', '撤销')
  await until(() => JSON.parse(localStorage.getItem('chain-web.custom-themes')).some((t) => t.name === 'QA 定制主题'), 'undo restores theme')

  clickText('.drawer__foot button', '关闭')
  await until(() => !$('.drawer'), 'panel closed')
})

await test('themeJsonExportImportRoundTrip', async () => {
  const json = themeMod.exportTheme('forge')
  const parsed = JSON.parse(json)
  assert.deepEqual(Object.keys(parsed.tokens).sort(), [...TOKEN_KEYS].sort())
  const imported = themeMod.importTheme(JSON.stringify({ ...parsed, key: 'qa-import', name: '导入主题' }))
  assert.equal(imported.key, 'qa-import')
  assert.throws(() => themeMod.importTheme(json), /已存在/)
  assert.throws(() => themeMod.importTheme('{bad'), /JSON/)
  themeMod.removeTheme('qa-import')
})

console.log(`\n${passed} DOM tests passed`)
process.exit(0)