import { h, icon } from '../dom.js'
import { QueryField } from '../schema.js'

export class QueryForm {
  readonly el: HTMLElement
  private controls = new Map<string, HTMLInputElement | HTMLSelectElement>()

  constructor(private fields: QueryField[], private onSearch: () => void) {
    const grid = h('div', { class: 'query-form__grid' })
    for (const f of fields) grid.append(this.buildField(f))
    this.el = h(
      'section',
      { class: 'query-form', 'aria-label': '查询条件' },
      grid,
      h(
        'div',
        { class: 'query-form__actions' },
        h('button', { class: 'btn btn--ghost btn--sm', onClick: () => this.reset() }, icon('refresh', 14), '重置'),
        h('button', { class: 'btn btn--primary btn--sm', onClick: () => this.onSearch() }, icon('search', 14), '查询')
      )
    )
  }

  private buildField(f: QueryField): HTMLElement {
    const wrap = h('div', { class: 'qf' })
    wrap.append(h('label', { class: 'qf__label' }, f.label))
    if (f.widget === 'daterange') {
      const from = h('input', { class: 'input input--sm', type: 'date', 'aria-label': `${f.label}起` }) as HTMLInputElement
      const to = h('input', { class: 'input input--sm', type: 'date', 'aria-label': `${f.label}止` }) as HTMLInputElement
      this.controls.set(`${f.name}__from`, from)
      this.controls.set(`${f.name}__to`, to)
      from.addEventListener('keydown', (e) => e.key === 'Enter' && this.onSearch())
      to.addEventListener('keydown', (e) => e.key === 'Enter' && this.onSearch())
      wrap.append(h('div', { class: 'qf__range' }, from, h('span', null, '至'), to))
      return wrap
    }
    let control: HTMLInputElement | HTMLSelectElement
    if (f.widget === 'select') {
      const sel = h('select', { class: 'input input--sm', 'aria-label': f.label }) as HTMLSelectElement
      sel.append(h('option', { value: '' }, '全部'))
      for (const o of f.options ?? []) sel.append(h('option', { value: String(o.value) }, o.label))
      sel.addEventListener('change', () => this.onSearch())
      control = sel
    } else {
      control = h('input', {
        class: 'input input--sm',
        type: f.widget === 'number' ? 'number' : 'text',
        placeholder: f.placeholder ?? '',
        'aria-label': f.label,
      }) as HTMLInputElement
      control.addEventListener('keydown', (e) => e.key === 'Enter' && this.onSearch())
    }
    this.controls.set(f.name, control)
    wrap.append(control)
    return wrap
  }

  params(): Record<string, string> {
    const out: Record<string, string> = {}
    for (const f of this.fields) {
      if (f.widget === 'daterange') {
        const [pFrom, pTo] = Array.isArray(f.param) ? f.param : [`${f.name}From`, `${f.name}To`]
        const from = this.controls.get(`${f.name}__from`)!.value
        const to = this.controls.get(`${f.name}__to`)!.value
        if (from) out[pFrom] = from
        if (to) out[pTo] = to
        continue
      }
      const v = this.controls.get(f.name)!.value.trim()
      if (v !== '') out[typeof f.param === 'string' ? f.param : f.name] = v
    }
    return out
  }

  reset(): void {
    for (const c of this.controls.values()) c.value = ''
    this.onSearch()
  }
}