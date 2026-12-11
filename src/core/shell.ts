import { clear, h, icon } from './dom.js'
import { ApiBinding, MenuNode } from './schema.js'
import { request } from './mock.js'
import { confirmDialog, toast } from './ui.js'
import { openThemePanel } from './theme-panel.js'
import { clearSession, currentSession } from './session.js'

export interface Shell {
  root: HTMLElement
  content: HTMLElement
  crumb: HTMLElement
  menuBtns: Map<string, HTMLElement>
  activeKey: string | null
}

export function setActiveMenu(shell: Shell, key: string): void {
  shell.activeKey = key
  for (const [k, btn] of shell.menuBtns) btn.classList.toggle('is-active', k === key)
}

/**
 * 管理后台外壳：侧栏 + 顶栏 + 内容区。菜单来自接口（本地为 mock），
 * 加载期间显示骨架屏，失败显示错误块并可重试；路由切换先于菜单到达时，激活态在菜单渲染后补同步。
 */
export function buildShell(menuApi: ApiBinding = { url: '/api/menus' }): Shell {
  const menuBtns = new Map<string, HTMLElement>()
  const menu = h('nav', { class: 'sidebar__menu', 'aria-label': '主菜单' })
  const crumb = h('div', { class: 'crumbs' })
  const content = h('div', { class: 'content', id: 'content' })
  const session = currentSession()
  const userArea = session
    ? [
        h('span', { class: 'avatar' }, session.name.slice(0, 1)),
        h('span', { class: 'topbar__user' }, session.name),
        h(
          'button',
          {
            class: 'icon-btn',
            'aria-label': '退出登录',
            title: '退出登录',
            onClick: async () => {
              const ok = await confirmDialog({ title: '退出登录', message: `确定退出「${session.name}」？`, confirmLabel: '退出', tone: 'warning' })
              if (!ok) return
              clearSession()
              toast('已退出登录', 'info')
              location.hash = '#/login'
            },
          },
          icon('logout', 17)
        ),
      ]
    : [h('button', { class: 'btn btn--ghost btn--sm', onClick: () => { location.hash = '#/login' } }, '登录')]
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
          h('button', { class: 'icon-btn', 'aria-label': '主题设置', title: '主题设置', onClick: () => openThemePanel() }, icon('palette', 17)),
          h('button', { class: 'icon-btn', 'aria-label': '通知', onClick: () => toast('没有新通知', 'info') }, icon('bell', 17)),
          ...userArea
        )
      ),
      content
    )
  )

  const shell: Shell = { root, content, crumb, menuBtns, activeKey: null }
  const menuHead = () => h('span', { class: 'sidebar__group' }, '管理后台')

  const loadMenus = (): void => {
    clear(menu)
    menu.append(menuHead())
    for (let i = 0; i < 4; i++) {
      menu.append(h('div', { class: 'menu-skeleton', style: { animationDelay: `${i * 90}ms` } }))
    }
    request<MenuNode[]>(menuApi)
      .then((nodes) => {
        clear(menu)
        menu.append(menuHead())
        nodes.forEach((m, i) => {
          const btn = h(
            'button',
            {
              class: 'menu-item menu-item--enter',
              style: { animationDelay: `${i * 55}ms` },
              onClick: () => { location.hash = m.route; root.classList.remove('sidebar-open') },
            },
            h('span', { class: 'menu-item__icon' }, icon(m.icon, 17)),
            h('span', null, m.label)
          )
          menuBtns.set(m.key, btn)
          menu.append(btn)
        })
        if (shell.activeKey) setActiveMenu(shell, shell.activeKey)
      })
      .catch((err: Error) => {
        clear(menu)
        menu.append(
          menuHead(),
          h(
            'div',
            { class: 'menu-error', role: 'alert' },
            h('strong', null, '菜单加载失败'),
            h('span', { class: 'menu-error__msg' }, err.message),
            h('button', { class: 'btn btn--ghost btn--sm', onClick: loadMenus }, icon('refresh', 13), '重试')
          )
        )
      })
  }

  loadMenus()
  return shell
}