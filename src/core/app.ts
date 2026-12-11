import { h, icon } from './dom.js'
import { MenuNode } from './schema.js'
import { AdminPage } from './pages/admin-page.js'
import { PortalPage } from './pages/portal-page.js'
import { toast } from './ui.js'
import { OverviewDemo } from '../pages/overview.js'
import { UsersPage } from '../pages/users.js'
import { DictDemo } from '../pages/dict.js'
import { DeptMembersPage } from '../pages/depts.js'
import { HomePage } from '../pages/home.js'

const MENU: MenuNode[] = [
  { key: 'overview', label: '概览', icon: 'dashboard', route: '#/admin/overview' },
  { key: 'users', label: '用户管理', icon: 'users', route: '#/admin/users' },
  { key: 'dict', label: '字典管理', icon: 'book', route: '#/admin/dict' },
  { key: 'depts', label: '部门成员', icon: 'tree', route: '#/admin/depts' },
]

const ADMIN_ROUTES: Record<string, () => AdminPage> = {
  '#/admin/overview': () => new OverviewDemo(),
  '#/admin/users': () => new UsersPage(),
  '#/admin/dict': () => new DictDemo(),
  '#/admin/depts': () => new DeptMembersPage(),
}

interface Shell {
  root: HTMLElement
  content: HTMLElement
  crumb: HTMLElement
  menuBtns: Map<string, HTMLElement>
}

let shell: Shell | null = null
let portal: PortalPage | null = null

function buildShell(): Shell {
  const menuBtns = new Map<string, HTMLElement>()
  const menu = h('nav', { class: 'sidebar__menu', 'aria-label': '主菜单' }, h('span', { class: 'sidebar__group' }, '管理后台'))
  for (const m of MENU) {
    const btn = h(
      'button',
      { class: 'menu-item', onClick: () => { location.hash = m.route; root.classList.remove('sidebar-open') } },
      h('span', { class: 'menu-item__icon' }, icon(m.icon, 17)),
      h('span', null, m.label)
    )
    menuBtns.set(m.key, btn)
    menu.append(btn)
  }
  const crumb = h('div', { class: 'crumbs' })
  const content = h('div', { class: 'content', id: 'content' })
  const root = h(
    'div',
    { class: 'shell' },
    h(
      'aside',
      { class: 'sidebar' },
      h(
        'div',
        { class: 'sidebar__logo' },
        h('span', { class: 'sidebar__mark' }, icon('chain', 20)),
        h('span', { class: 'sidebar__name' }, 'Chain Web'),
        h('span', { class: 'sidebar__chip' }, '原型')
      ),
      menu,
      h(
        'div',
        { class: 'sidebar__foot' },
        h('button', { class: 'menu-item menu-item--portal', onClick: () => { location.hash = '#/home' } }, h('span', { class: 'menu-item__icon' }, icon('home', 17)), h('span', null, '门户首页')),
        h('span', { class: 'sidebar__ver' }, 'v0.1.0 · schema-driven')
      )
    ),
    h('div', { class: 'sidebar-scrim', onClick: () => root.classList.remove('sidebar-open') }),
    h(
      'div',
      { class: 'shell__main' },
      h(
        'header',
        { class: 'topbar' },
        h('button', { class: 'icon-btn sidebar-toggle', 'aria-label': '展开菜单', onClick: () => root.classList.toggle('sidebar-open') }, icon('menu', 18)),
        crumb,
        h(
          'div',
          { class: 'topbar__right' },
          h('button', { class: 'icon-btn', 'aria-label': '通知', onClick: () => toast('没有新通知', 'info') }, icon('bell', 17)),
          h('span', { class: 'avatar' }, '链'),
          h('span', { class: 'topbar__user' }, '管理员')
        )
      ),
      content
    )
  )
  return { root, content, crumb, menuBtns }
}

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
    for (const [key, btn] of shell.menuBtns) btn.classList.toggle('is-active', key === page.menuKey)
    shell.crumb.replaceChildren(h('span', null, '管理后台'), h('i', null, '/'), h('strong', null, page.title))
    document.title = `${page.title} · Chain Web`
    page.mount(shell.content)
  }
  document.getElementById('splash')?.remove()
}

window.addEventListener('hashchange', render)
render()