import { h, icon } from '../dom.js'
import { ApiBinding, FormField } from '../schema.js'
import { request } from '../mock.js'
import { buildForm, toast } from '../ui.js'
import { saveSession } from '../session.js'
import { openThemePanel } from '../theme-panel.js'
import { CHAIN_SVG } from './portal-page.js'

export interface LoginBrand {
  name: string
  sub: string
  eyebrow: string
  slogan: string
  accent: string
  lead: string
  points: { icon: string; title: string; body: string }[]
}

export interface LoginOptions {
  title: string
  subtitle: string
  submitLabel: string
  rememberLabel: string
  demo?: { label: string; account: string; password: string; hint: string }
  footer: string
}

export interface LoginResult {
  token: string
  account: string
  name: string
  role: string
}

const LAST_ACCOUNT_KEY = 'chain-web.last-account'

function readLastAccount(): string {
  try {
    return localStorage.getItem(LAST_ACCOUNT_KEY) ?? ''
  } catch {
    return ''
  }
}

function writeLastAccount(v: string | null): void {
  try {
    if (v == null) localStorage.removeItem(LAST_ACCOUNT_KEY)
    else localStorage.setItem(LAST_ACCOUNT_KEY, v)
  } catch {
    // 持久化不可用时记住账号静默降级为不记住
  }
}

/**
 * 分类 6：登录页。基类封闭品牌展示区、表单校验、错误横幅、加载态、
 * 记住账号与成功跳转；子类只声明品牌、字段、接口绑定与文案配置。
 */
export abstract class LoginPage {
  protected abstract brand(): LoginBrand
  protected abstract loginApi(): ApiBinding
  protected abstract fields(): FormField[]
  protected abstract options(): LoginOptions
  protected abstract successRoute(): string

  mount(host: HTMLElement): void {
    host.replaceChildren(this.render())
  }

  private render(): HTMLElement {
    const b = this.brand()
    const o = this.options()
    const fields = this.fields()
    const identityField = fields[0].name

    const visual = h('div', { class: 'login__visual', 'aria-hidden': 'true' })
    visual.innerHTML = CHAIN_SVG
    const showcase = h(
      'aside',
      { class: 'login__showcase' },
      h('div', { class: 'login__mesh', 'aria-hidden': 'true' }),
      h('div', { class: 'login__grain', 'aria-hidden': 'true' }),
      h(
        'div',
        { class: 'login__brand' },
        h('span', { class: 'login__mark' }, icon('chain', 20)),
        h('span', { class: 'login__name' }, b.name),
        h('span', { class: 'login__sub' }, b.sub)
      ),
      h(
        'div',
        { class: 'login__pitch' },
        h('span', { class: 'login__eyebrow' }, b.eyebrow),
        h('h1', null, b.slogan, h('em', null, b.accent)),
        h('p', { class: 'login__lead' }, b.lead),
        h(
          'ul',
          { class: 'login__points' },
          ...b.points.map((p, i) =>
            h(
              'li',
              { style: { animationDelay: `${160 + i * 100}ms` } },
              h('span', { class: 'login__point-icon' }, icon(p.icon, 16)),
              h('div', null, h('strong', null, p.title), h('p', null, p.body))
            )
          )
        )
      ),
      visual
    )

    const errText = h('span', null)
    const errHost = h('div', { class: 'login__error', role: 'alert', hidden: true }, icon('x', 14), errText)
    const lastAccount = readLastAccount()
    const form = buildForm(fields, lastAccount ? { [identityField]: lastAccount } : {})
    form.el.addEventListener('input', () => {
      errHost.hidden = true
    })

    const setVal = (name: string, v: string): void => {
      const c = form.el.querySelector(`#ff-${name}`) as HTMLInputElement | null
      if (!c) return
      c.value = v
      c.dispatchEvent(new Event('input', { bubbles: true }))
    }

    const remember = h('input', { type: 'checkbox', class: 'chk', id: 'login-remember', checked: !!lastAccount }) as HTMLInputElement
    const submitLabel = h('span', { class: 'login__submit-label' }, o.submitLabel)
    const submit = h(
      'button',
      { class: 'btn btn--primary btn--lg login__submit', type: 'submit' },
      submitLabel,
      icon('arrow-right', 16)
    ) as HTMLButtonElement
    const card = h('div', { class: 'login__card' })

    const doSubmit = async (): Promise<void> => {
      if (!form.validate()) return
      errHost.hidden = true
      submit.disabled = true
      submit.classList.add('is-loading')
      submitLabel.textContent = '登录中…'
      try {
        const res = await request<LoginResult>(this.loginApi(), { body: form.values() })
        const d = new Date()
        const pad = (n: number): string => (n < 10 ? `0${n}` : String(n))
        saveSession({
          ...res,
          loginAt: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`,
        })
        writeLastAccount(remember.checked ? String(form.values()[identityField] ?? '') : null)
        toast(`欢迎回来，${res.name}`, 'success')
        location.hash = this.successRoute()
      } catch (err) {
        errText.textContent = (err as Error).message
        errHost.hidden = false
        submit.disabled = false
        submit.classList.remove('is-loading')
        submitLabel.textContent = o.submitLabel
        card.classList.remove('is-shake')
        void card.offsetWidth
        card.classList.add('is-shake')
        ;(form.el.querySelector(`#ff-${fields[fields.length - 1].name}`) as HTMLInputElement | null)?.focus()
      }
    }

    card.append(
      h('header', { class: 'login__head' }, h('h2', null, o.title), h('p', null, o.subtitle)),
      errHost,
      h(
        'form',
        {
          class: 'login__form',
          onSubmit: (e: Event) => {
            e.preventDefault()
            void doSubmit()
          },
        },
        form.el,
        h(
          'div',
          { class: 'login__row' },
          h('label', { class: 'login__remember', for: 'login-remember' }, remember, o.rememberLabel),
          o.demo
            ? h(
                'button',
                {
                  class: 'btn btn--ghost btn--sm',
                  type: 'button',
                  onClick: () => {
                    setVal(identityField, o.demo!.account)
                    setVal(fields[fields.length - 1].name, o.demo!.password)
                  },
                },
                icon('sparkle', 13),
                o.demo.label
              )
            : null
        ),
        submit
      ),
      ...(o.demo ? [h('p', { class: 'login__hint' }, icon('lock', 13), h('code', null, o.demo.hint))] : []),
      h('p', { class: 'login__foot' }, o.footer)
    )

    const panel = h(
      'section',
      { class: 'login__panel' },
      h(
        'div',
        { class: 'login__panel-top' },
        h('a', { class: 'login__back', href: '#/home' }, icon('chevron-left', 14), '返回门户'),
        h('button', { class: 'icon-btn', 'aria-label': '主题设置', title: '主题设置', onClick: () => openThemePanel() }, icon('palette', 17))
      ),
      card
    )
    return h('div', { class: 'login' }, showcase, panel)
  }
}