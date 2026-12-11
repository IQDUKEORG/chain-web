import { h, icon } from './dom.js'
import { FormField, Row, Tone } from './schema.js'

let toastHost: HTMLElement | null = null

export function toast(
  message: string,
  tone: Tone = 'success',
  action?: { label: string; onClick: () => void }
): void {
  if (!toastHost) {
    toastHost = h('div', { class: 'toast-host', role: 'status', 'aria-live': 'polite' })
    document.body.append(toastHost)
  }
  const iconName = tone === 'success' ? 'check' : tone === 'danger' ? 'x' : tone === 'warning' ? 'bell' : 'sparkle'
  let timer = 0
  const el = h(
    'div',
    { class: `toast toast--${tone}` },
    h('span', { class: 'toast__icon' }, icon(iconName, 15)),
    h('span', { class: 'toast__msg' }, message),
    action
      ? h(
          'button',
          {
            class: 'toast__action',
            onClick: () => {
              action.onClick()
              dismiss()
            },
          },
          action.label
        )
      : null,
    h('button', { class: 'toast__close', 'aria-label': '关闭', onClick: () => dismiss() }, icon('x', 12))
  )
  function dismiss(): void {
    window.clearTimeout(timer)
    el.classList.add('toast--out')
    window.setTimeout(() => el.remove(), 260)
  }
  toastHost.append(el)
  timer = window.setTimeout(dismiss, action ? 7000 : 3800)
}

export function confirmDialog(opts: {
  title: string
  message: string
  confirmLabel?: string
  tone?: Tone
}): Promise<boolean> {
  return new Promise((resolve) => {
    const tone = opts.tone ?? 'danger'
    const scrim = h('div', { class: 'scrim' })
    const dialog = h(
      'div',
      { class: 'confirm', role: 'alertdialog', 'aria-modal': 'true', 'aria-label': opts.title },
      h('div', { class: `confirm__icon confirm__icon--${tone}` }, icon(tone === 'danger' ? 'trash' : 'bell', 20)),
      h('div', { class: 'confirm__body' }, h('h3', null, opts.title), h('p', null, opts.message)),
      h(
        'div',
        { class: 'confirm__footer' },
        h('button', { class: 'btn btn--ghost', onClick: () => close(false) }, '取消'),
        h('button', { class: `btn btn--${tone === 'danger' ? 'danger' : 'primary'}`, onClick: () => close(true) }, opts.confirmLabel ?? '确认')
      )
    )
    function close(v: boolean): void {
      document.removeEventListener('keydown', onKey)
      scrim.classList.add('scrim--out')
      dialog.classList.add('confirm--out')
      window.setTimeout(() => {
        scrim.remove()
        dialog.remove()
      }, 200)
      resolve(v)
    }
    function onKey(e: KeyboardEvent): void {
      if (e.key === 'Escape') close(false)
    }
    scrim.addEventListener('click', () => close(false))
    document.addEventListener('keydown', onKey)
    document.body.append(scrim, dialog)
    requestAnimationFrame(() => {
      scrim.classList.add('scrim--in')
      dialog.classList.add('confirm--in')
    })
    ;(dialog.querySelector('.btn--danger, .btn--primary') as HTMLButtonElement | null)?.focus()
  })
}

export interface DrawerHandle {
  close(): void
  el: HTMLElement
}

export function openDrawer(opts: {
  title: string
  subtitle?: string
  body: HTMLElement
  footer?: HTMLElement
  width?: number
}): DrawerHandle {
  const scrim = h('div', { class: 'scrim' })
  const drawer = h(
    'aside',
    { class: 'drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': opts.title, style: { width: `${opts.width ?? 460}px` } },
    h(
      'header',
      { class: 'drawer__head' },
      h('div', null, h('h3', null, opts.title), opts.subtitle ? h('p', null, opts.subtitle) : null),
      h('button', { class: 'icon-btn', 'aria-label': '关闭', onClick: () => handle.close() }, icon('x', 16))
    ),
    h('div', { class: 'drawer__body' }, opts.body),
    opts.footer ? h('footer', { class: 'drawer__foot' }, opts.footer) : null
  )
  function onKey(e: KeyboardEvent): void {
    if (e.key === 'Escape') handle.close()
  }
  const handle: DrawerHandle = {
    el: drawer,
    close() {
      document.removeEventListener('keydown', onKey)
      scrim.classList.add('scrim--out')
      drawer.classList.add('drawer--out')
      window.setTimeout(() => {
        scrim.remove()
        drawer.remove()
      }, 240)
    },
  }
  scrim.addEventListener('click', () => handle.close())
  document.addEventListener('keydown', onKey)
  document.body.append(scrim, drawer)
  requestAnimationFrame(() => {
    scrim.classList.add('scrim--in')
    drawer.classList.add('drawer--in')
  })
  return handle
}

export interface FormHandle {
  el: HTMLElement
  values(): Row
  validate(): boolean
}

export function buildForm(fields: FormField[], initial: Row = {}, readonly = false): FormHandle {
  const controls = new Map<string, HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>()
  const errors = new Map<string, HTMLElement>()
  const grid = h('div', { class: `form-grid${readonly ? ' form-grid--readonly' : ''}` })

  for (const f of fields) {
    const init = initial[f.name]
    let control: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    if (f.widget === 'select') {
      const sel = h('select', { class: 'input', disabled: readonly }) as HTMLSelectElement
      sel.append(h('option', { value: '' }, f.placeholder ?? '请选择'))
      for (const o of f.options ?? []) {
        sel.append(h('option', { value: String(o.value), selected: String(init ?? '') === String(o.value) }, o.label))
      }
      control = sel
    } else if (f.widget === 'textarea') {
      control = h('textarea', { class: 'input', rows: 3, placeholder: f.placeholder ?? '', disabled: readonly }, String(init ?? '')) as HTMLTextAreaElement
    } else {
      const type = f.widget === 'number' ? 'number' : f.widget === 'date' ? 'date' : f.widget === 'password' ? 'password' : 'text'
      control = h('input', {
        class: 'input',
        type,
        value: init == null ? '' : String(init),
        placeholder: f.placeholder ?? '',
        disabled: readonly,
      }) as HTMLInputElement
    }
    control.id = `ff-${f.name}`
    controls.set(f.name, control)
    let fieldControl: HTMLElement = control
    if (f.widget === 'password' && !readonly) {
      const input = control as HTMLInputElement
      const toggle = h(
        'button',
        {
          class: 'input-affix__btn',
          type: 'button',
          'aria-label': '显示密码',
          onClick: () => {
            const show = input.type === 'password'
            input.type = show ? 'text' : 'password'
            toggle.setAttribute('aria-label', show ? '隐藏密码' : '显示密码')
            toggle.replaceChildren(icon(show ? 'eye-off' : 'eye', 15))
          },
        },
        icon('eye', 15)
      )
      fieldControl = h('span', { class: 'input-affix' }, control, toggle)
    }
    const err = h('span', { class: 'form-field__err' })
    errors.set(f.name, err)
    control.addEventListener('input', () => {
      err.textContent = ''
      control.classList.remove('input--invalid')
    })
    grid.append(
      h(
        'div',
        { class: `form-field${f.span === 2 ? ' form-field--wide' : ''}` },
        h('label', { for: `ff-${f.name}` }, f.label, f.required ? h('i', { class: 'req' }, '*') : null),
        fieldControl,
        err
      )
    )
  }

  return {
    el: grid,
    values() {
      const out: Row = {}
      for (const f of fields) {
        const raw = controls.get(f.name)!.value
        if (f.widget === 'number') out[f.name] = raw === '' ? null : Number(raw)
        else if (f.widget === 'select' && f.options?.some((o) => typeof o.value === 'number'))
          out[f.name] = raw === '' ? null : Number(raw)
        else out[f.name] = raw
      }
      return out
    },
    validate() {
      let first: HTMLElement | null = null
      for (const f of fields) {
        if (!f.required) continue
        const c = controls.get(f.name)!
        if (c.value.trim() === '') {
          errors.get(f.name)!.textContent = `请填写${f.label}`
          c.classList.add('input--invalid')
          if (!first) first = c
        }
      }
      first?.focus()
      return !first
    },
  }
}

export function tag(text: string, tone: Tone): HTMLElement {
  return h('span', { class: `tag tag--${tone}` }, text)
}

export function emptyState(text: string, hint?: string): HTMLElement {
  return h(
    'div',
    { class: 'empty' },
    h('div', { class: 'empty__icon' }, icon('box', 26)),
    h('p', null, text),
    hint ? h('span', null, hint) : null
  )
}