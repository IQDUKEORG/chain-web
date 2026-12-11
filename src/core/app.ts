import { h } from './dom.js'
import { AdminPage } from './pages/admin-page.js'
import { PortalPage } from './pages/portal-page.js'
import { buildShell, setActiveMenu, Shell } from './shell.js'
import { OverviewDemo } from '../pages/overview.js'
import { UsersPage } from '../pages/users.js'
import { DictDemo } from '../pages/dict.js'
import { DeptMembersPage } from '../pages/depts.js'
import { HomePage } from '../pages/home.js'

const ADMIN_ROUTES: Record<string, () => AdminPage> = {
  '#/admin/overview': () => new OverviewDemo(),
  '#/admin/users': () => new UsersPage(),
  '#/admin/dict': () => new DictDemo(),
  '#/admin/depts': () => new DeptMembersPage(),
}

let shell: Shell | null = null
let portal: PortalPage | null = null

function render(): void {
  const app = document.getElementById('app')!
  const hash = location.hash || '#/home'
  portal?.unmount()
  portal = null

  if (!hash.startsWith('#/admin/')) {
    shell = null
    document.title = 'Chain Web · 基类渲染的页面框架'
    portal = new HomePage()
    portal.mount(app)
  } else {
    const page = (ADMIN_ROUTES[hash] ?? ADMIN_ROUTES['#/admin/users'])()
    if (!shell) {
      shell = buildShell()
      app.replaceChildren(shell.root)
    }
    setActiveMenu(shell, page.menuKey)
    shell.crumb.replaceChildren(h('span', null, '管理后台'), h('i', null, '/'), h('strong', null, page.title))
    document.title = `${page.title} · Chain Web`
    page.mount(shell.content)
  }
  document.getElementById('splash')?.remove()
}

window.addEventListener('hashchange', render)
render()