import { h, icon } from '../dom.js'
import { Tone } from '../schema.js'
import { toast } from '../ui.js'
import { openThemePanel } from '../theme-panel.js'

export type ErrorKind = 'notfound' | 'forbidden' | 'server' | 'network' | 'maintenance'

export interface ErrorStatus {
  kind: ErrorKind
  title: string
  message: string
}

export interface ErrorAction {
  label: string
  action: 'retry' | 'back' | 'home' | 'route'
  kind?: 'primary' | 'ghost'
  route?: string
}

export interface ErrorLink {
  label: string
  desc: string
  route: string
  icon: string
}

export interface ErrorDetails {
  endpoint?: string
  trace?: string[]
}

const KIND_META: Record<ErrorKind, { label: string; tone: Tone }> = {
  notfound: { label: '资源不存在', tone: 'info' },
  forbidden: { label: '访问受限', tone: 'warning' },
  server: { label: '服务异常', tone: 'danger' },
  network: { label: '网络中断', tone: 'warning' },
  maintenance: { label: '系统维护', tone: 'neutral' },
}

const BROKEN_CHAIN_SVG = `
<svg viewBox="0 0 260 150" fill="none" aria-hidden="true">
  <defs>
    <linearGradient id="errGT" x1="0" y1="1" x2="1" y2="0">
      <stop offset="0" stop-color="var(--teal)"/><stop offset="1" stop-color="var(--info)"/>
    </linearGradient>
    <linearGradient id="errGA" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="var(--amber)"/><stop offset="1" stop-color="var(--ember)"/>
    </linearGradient>
  </defs>
  <g class="err-link-l">
    <rect x="24" y="48" width="104" height="58" rx="29" transform="rotate(-24 76 77)" stroke="url(#errGT)" stroke-width="11"/>
  </g>
  <g class="err-link-r">
    <rect x="132" y="48" width="104" height="58" rx="29" transform="rotate(-24 184 77)" stroke="url(#errGA)" stroke-width="11"/>
  </g>
  <path class="err-crack" d="M124 34 L134 58 L122 72 L136 96 L126 116" stroke="var(--ember)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  <circle class="err-spark" cx="140" cy="46" r="3" fill="var(--amber)"/>
  <circle class="err-spark err-spark--b" cx="118" cy="102" r="2.5" fill="var(--teal)"/>
  <circle class="err-spark err-spark--c" cx="146" cy="88" r="2" fill="var(--ember)"/>
</svg>`

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n)
}

/**
 * 分类 7：错误页。基类封闭状态视觉（断链 + 巨型状态码）、动作按钮、
 * 去处卡片与诊断信息；子类只声明 code、状态、动作、去处与诊断配置。
 */
export abstract class ErrorPage {
  abstract readonly code: string
  protected abstract status(): ErrorStatus
  protected abstract actions(): ErrorAction[]
  protected abstract links(): ErrorLink[]
  protected abstract details(): ErrorDetails | null

  mount(host: HTMLElement): void {
    host.replaceChildren(this.render())
  }

  private runAction(a: ErrorAction): void {
    if (a.action === 'retry') location.reload()
    else if (a.action === 'back') history.back()
    else if (a.action === 'home') location.hash = '#/home'
    else if (a.route) location.hash = a.route
  }

  private render(): HTMLElement {
    const s = this.status()
    const meta = KIND_META[s.kind]
    const d = this.details()
    const visual = h('div', { class: 'err__visual', 'aria-hidden': 'true' })
    visual.innerHTML = BROKEN_CHAIN_SVG

    const now = new Date()
    const time = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
    const reqId = `req-${now.getTime().toString(36)}-${Math.floor(Math.random() * 46656).toString(36)}`
    const reqCode = h('code', null, reqId)
    const copyBtn = h(
      'button',
      {
        class: 'btn btn--ghost btn--sm err__copy',
        onClick: () => {
          if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(reqId).then(
              () => toast('请求 ID 已复制到剪贴板', 'success'),
              () => toast('复制失败，请手动选择复制', 'danger')
            )
          } else {
            const range = document.createRange()
            range.selectNodeContents(reqCode)
            const sel = window.getSelection()
            sel?.removeAllRanges()
            sel?.addRange(range)
            toast('已选中请求 ID，请手动复制', 'info')
          }
        },
      },
      icon('code', 13),
      '复制请求 ID'
    )

    const diagRow = (label: string, value: HTMLElement | string): HTMLElement =>
      h('div', { class: 'err__diag-row' }, h('span', null, label), typeof value === 'string' ? h('code', null, value) : value)

    const diag = h(
      'details',
      { class: 'err__diag' },
      h('summary', null, icon('code', 14), '诊断信息', h('span', { class: 'err__diag-hint' }, '排查问题时提供给维护者')),
      h(
        'div',
        { class: 'err__diag-body' },
        diagRow('请求路径', location.hash || '#/home'),
        diagRow('请求 ID', h('span', { class: 'err__reqid' }, reqCode, copyBtn)),
        diagRow('发生时间', time),
        d?.endpoint ? diagRow('接口', d.endpoint) : null,
        d?.trace?.length ? h('pre', { class: 'err__trace' }, d.trace.join('\n')) : null
      )
    )

    return h(
      'div',
      { class: 'err-page' },
      h('div', { class: 'err__mesh', 'aria-hidden': 'true' }),
      h('div', { class: 'err__grain', 'aria-hidden': 'true' }),
      h(
        'div',
        { class: 'err__top' },
        h('a', { class: 'err__back', href: '#/home' }, icon('chevron-left', 14), '返回门户'),
        h('button', { class: 'icon-btn', 'aria-label': '主题设置', title: '主题设置', onClick: () => openThemePanel() }, icon('palette', 17))
      ),
      h(
        'main',
        { class: 'err__inner' },
        visual,
        h('div', { class: 'err__code', 'aria-label': `状态码 ${this.code}` }, this.code),
        h('span', { class: `tag tag--${meta.tone} err__kind` }, meta.label),
        h('h1', { class: 'err__title' }, s.title),
        h('p', { class: 'err__msg' }, s.message),
        h(
          'div',
          { class: 'err__actions' },
          ...this.actions().map((a) =>
            h(
              'button',
              { class: `btn ${a.kind === 'ghost' ? 'btn--ghost' : 'btn--primary'} btn--lg`, onClick: () => this.runAction(a) },
              a.label,
              a.action === 'retry' ? icon('refresh', 15) : a.action === 'back' ? icon('chevron-left', 15) : icon('arrow-right', 15)
            )
          )
        ),
        h(
          'div',
          { class: 'err__links' },
          ...this.links().map((l) =>
            h(
              'a',
              { class: 'link-card', href: l.route },
              h('span', { class: 'link-card__icon' }, icon(l.icon, 17)),
              h('span', { class: 'link-card__body' }, h('strong', null, l.label), h('span', null, l.desc)),
              h('span', { class: 'link-card__arrow' }, '→')
            )
          )
        ),
        diag,
        h('p', { class: 'err__foot' }, 'Chain Web 原型 · 错误页同样由基类渲染：子类只声明状态、动作、去处与诊断配置。')
      )
    )
  }
}