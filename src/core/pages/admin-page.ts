import { h, icon } from '../dom.js'
import { ApiBinding, LinkCard, OverviewData } from '../schema.js'
import { request } from '../mock.js'
import { emptyState } from '../ui.js'

/**
 * 管理后台页面基类（分类 1：layout 由应用外壳提供，此处只负责内容区）。
 * 契约：子类只声明配置（title / menuKey / 各抽象配置方法），禁止覆写 mount 与渲染细节。
 */
export abstract class AdminPage {
  abstract readonly title: string
  abstract readonly menuKey: string
  readonly breadcrumb: string[] = []

  mount(host: HTMLElement): void {
    host.replaceChildren(this.content())
    host.scrollTop = 0
  }

  protected content(): HTMLElement {
    return h('div', { class: 'page-blank' }, emptyState('空白内容区', '该页面仅使用 layout，未配置内容块'))
  }
}

/** 分类 1 的常用形态：layout + 概览块（统计卡 / 快捷入口 / 动态）。 */
export abstract class OverviewPage extends AdminPage {
  protected abstract overviewApi(): ApiBinding
  protected abstract links(): LinkCard[]

  protected override content(): HTMLElement {
    const wrap = h('div', { class: 'page overview' })
    const noticeHost = h('div', { class: 'overview__notice' })
    const statsHost = h('div', { class: 'overview__stats' })
    const activityHost = h('div', { class: 'card overview__activity' })
    wrap.append(noticeHost, statsHost, this.linkGrid(), activityHost)

    request<OverviewData>(this.overviewApi()).then((data) => {
      noticeHost.append(h('span', { class: 'overview__notice-icon' }, '◈'), h('p', null, data.notice))
      for (const c of data.cards) {
        statsHost.append(
          h(
            'div',
            { class: `stat-card stat-card--${c.tone}` },
            h('div', { class: 'stat-card__icon' }, icon(c.icon, 18)),
            h('div', null, h('span', { class: 'stat-card__label' }, c.label), h('strong', { class: 'stat-card__value' }, c.value)),
            c.delta ? h('span', { class: 'stat-card__delta' }, c.delta) : null
          )
        )
      }
      activityHost.append(
        h('h3', { class: 'card__title' }, '最近动态'),
        h(
          'ul',
          { class: 'activity' },
          ...data.activity.map((a) =>
            h('li', null, h('span', { class: `activity__dot activity__dot--${a.tone}` }), h('time', null, a.time), h('span', null, a.text))
          )
        )
      )
    })
    return wrap
  }

  private linkGrid(): HTMLElement {
    return h(
      'div',
      { class: 'overview__links' },
      ...this.links().map((l) =>
        h(
          'a',
          { class: 'link-card', href: l.route },
          h('span', { class: 'link-card__icon' }, icon(l.icon, 17)),
          h('span', { class: 'link-card__body' }, h('strong', null, l.label), h('span', null, l.desc)),
          h('span', { class: 'link-card__arrow' }, '→')
        )
      )
    )
  }
}