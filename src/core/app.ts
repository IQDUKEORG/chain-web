import { h } from './dom.js'
import { initThemes } from './theme.js'
import { AdminPage } from './pages/admin-page.js'
import { PortalPage } from './pages/portal-page.js'
import { HashRouter } from './router.js'
import { buildShell, setActiveMenu, Shell } from './shell.js'
import { OverviewDemo } from '../pages/overview.js'
import { UsersPage } from '../pages/users.js'
import { DictDemo } from '../pages/dict.js'
import { DeptMembersPage } from '../pages/depts.js'
import { HomePage } from '../pages/home.js'
import { LoginDemo } from '../pages/login.js'

let shell: Shell | null = null
let portal: PortalPage | null = null

function mountAdmin(factory: () => AdminPage): void {
  const app = document.getElementById('app')!
  portal?.unmount()
  portal = null
  const page = factory()
  if (!shell) {
    shell = buildShell()
    app.replaceChildren(shell.root)
  }
  setActiveMenu(shell, page.menuKey)
  shell.crumb.replaceChildren(h('span', null, '管理后台'), h('i', null, '/'), h('strong', null, page.title))
  document.title = `${page.title} · Chain Web`
  page.mount(shell.content)
  document.getElementById('splash')?.remove()
}

function mountPortal(): void {
  const app = document.getElementById('app')!
  portal?.unmount()
  shell = null
  document.title = 'Chain Web · 基类渲染的页面框架'
  portal = new HomePage()
  portal.mount(app)
  document.getElementById('splash')?.remove()
}

function mountLogin(): void {
  const app = document.getElementById('app')!
  portal?.unmount()
  portal = null
  shell = null
  document.title = '登录 · Chain Web'
  new LoginDemo().mount(app)
  document.getElementById('splash')?.remove()
}

initThemes()

const router = new HashRouter('#/home')
router
  .register('#/login', () => mountLogin())
  .register('#/admin/overview', () => mountAdmin(() => new OverviewDemo()))
  .register('#/admin/users', () => mountAdmin(() => new UsersPage()))
  .register('#/admin/dict', () => mountAdmin(() => new DictDemo()))
  .register('#/admin/depts', () => mountAdmin(() => new DeptMembersPage()))
  .otherwise(() => {
    // 未注册的 admin 路径回退用户管理，其余一律门户
    if (location.hash.startsWith('#/admin/')) mountAdmin(() => new UsersPage())
    else mountPortal()
  })
router.start()