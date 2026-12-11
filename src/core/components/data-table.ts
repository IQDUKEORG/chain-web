import { clear, h, icon } from '../dom.js'
import { request } from '../mock.js'
import { ApiBinding, Column, PageResult, Row, RowAction } from '../schema.js'
import { emptyState, tag } from '../ui.js'

export interface DataTableOpts {
  columns: Column[]
  rowKey: string
  api: ApiBinding
  params?: () => Record<string, string>
  actions?: RowAction[]
  onAction?: (action: RowAction['action'], row: Row) => void
  selectable?: boolean
  onBulkDelete?: (rows: Row[]) => void
  createLabel?: string
  onCreate?: () => void
  toolbarTitle?: () => string
  pageSize?: number
}

export class DataTable {
  readonly el: HTMLElement
  private page = 1
  private size: number
  private sort: string | null = null
  private rows: Row[] = []
  private total = 0
  private selected = new Set<string | number>()
  private seq = 0
  private loading = false
  private tbody: HTMLElement
  private thead: HTMLElement
  private pager: HTMLElement
  private toolbar: HTMLElement
  private progress: HTMLElement

  constructor(private opts: DataTableOpts) {
    this.size = opts.pageSize ?? 20
    this.progress = h('div', { class: 'data-table__progress' })
    this.toolbar = h('div', { class: 'data-table__toolbar' })
    this.thead = h('thead')
    this.tbody = h('tbody')
    this.pager = h('div', { class: 'pager' })
    this.el = h(
      'section',
      { class: 'data-table', 'aria-label': opts.toolbarTitle?.() ?? '数据列表' },
      this.progress,
      this.toolbar,
      h('div', { class: 'data-table__scroll' }, h('table', null, this.thead, this.tbody)),
      this.pager
    )
    this.renderHead()
    this.reload()
  }

  reload(resetPage = false): void {
    if (resetPage) this.page = 1
    this.selected.clear()
    const mySeq = ++this.seq
    this.loading = true
    this.el.classList.add('data-table--loading')
    const params: Record<string, string> = {
      ...(this.opts.params?.() ?? {}),
      page: String(this.page),
      pageSize: String(this.size),
    }
    if (this.sort) params.sort = this.sort
    request<PageResult<Row>>(this.opts.api, { params })
      .then((res) => {
        if (mySeq !== this.seq) return
        this.rows = res.rows
        this.total = res.total
        const maxPage = Math.max(1, Math.ceil(this.total / this.size))
        if (this.page > maxPage) {
          this.page = maxPage
          this.reload()
          return
        }
        this.renderRows()
        this.renderPager()
        this.renderToolbar()
      })
      .catch((e: Error) => {
        if (mySeq !== this.seq) return
        clear(this.tbody)
        this.tbody.append(
          h('tr', null, h('td', { colspan: this.colSpan(), class: 'data-table__empty' }, emptyState('加载失败', e.message)))
        )
      })
      .finally(() => {
        if (mySeq !== this.seq) return
        this.loading = false
        this.el.classList.remove('data-table--loading')
      })
  }

  selectedRows(): Row[] {
    return this.rows.filter((r) => this.selected.has(r[this.opts.rowKey]))
  }

  private colSpan(): number {
    return this.opts.columns.length + (this.opts.selectable ? 1 : 0) + (this.opts.actions?.length ? 1 : 0)
  }

  private renderHead(): void {
    clear(this.thead)
    const tr = h('tr')
    if (this.opts.selectable) {
      const all = h('input', { type: 'checkbox', class: 'chk', 'aria-label': '全选本页' }) as HTMLInputElement
      all.addEventListener('change', () => {
        for (const r of this.rows) {
          const k = r[this.opts.rowKey]
          if (all.checked) this.selected.add(k)
          else this.selected.delete(k)
        }
        this.renderRows()
        this.renderToolbar()
      })
      tr.append(h('th', { class: 'th-chk' }, all))
    }
    for (const c of this.opts.columns) {
      const th = h('th', { style: c.width ? { width: c.width } : null, class: c.align ? `ta-${c.align}` : null })
      if (c.sortable) {
        const [field, dir] = (this.sort ?? '').split(':')
        const active = field === c.field
        const btn = h(
          'button',
          {
            class: `th-sort${active ? ' th-sort--active' : ''}`,
            onClick: () => {
              this.sort = !active ? `${c.field}:asc` : dir === 'asc' ? `${c.field}:desc` : null
              this.renderHead()
              this.reload(true)
            },
          },
          c.title,
          h('span', { class: 'th-sort__arrow' }, active ? (dir === 'asc' ? '↑' : '↓') : '↕')
        )
        th.append(btn)
      } else {
        th.append(c.title)
      }
      tr.append(th)
    }
    if (this.opts.actions?.length) tr.append(h('th', { class: 'th-actions' }, '操作'))
    this.thead.append(tr)
  }

  private renderRows(): void {
    clear(this.tbody)
    if (!this.rows.length) {
      this.tbody.append(
        h('tr', null, h('td', { colspan: this.colSpan(), class: 'data-table__empty' }, emptyState('暂无数据', '调整查询条件，或新增一条记录')))
      )
      this.syncHeadCheckbox()
      return
    }
    for (const row of this.rows) {
      const key = row[this.opts.rowKey]
      const tr = h('tr', { class: this.selected.has(key) ? 'is-selected' : null })
      if (this.opts.selectable) {
        const chk = h('input', { type: 'checkbox', class: 'chk', checked: this.selected.has(key), 'aria-label': `选择 ${key}` }) as HTMLInputElement
        chk.addEventListener('change', () => {
          if (chk.checked) this.selected.add(key)
          else this.selected.delete(key)
          tr.classList.toggle('is-selected', chk.checked)
          this.syncHeadCheckbox()
          this.renderToolbar()
        })
        tr.append(h('td', { class: 'td-chk' }, chk))
      }
      for (const c of this.opts.columns) tr.append(h('td', { class: c.align ? `ta-${c.align}` : null }, this.cell(c, row)))
      if (this.opts.actions?.length) {
        const cell = h('td', { class: 'td-actions' })
        for (const a of this.opts.actions) {
          cell.append(
            h(
              'button',
              { class: `row-action row-action--${a.tone ?? (a.action === 'delete' ? 'danger' : 'info')}`, onClick: () => this.opts.onAction?.(a.action, row) },
              a.label
            )
          )
        }
        tr.append(cell)
      }
      this.tbody.append(tr)
    }
    this.syncHeadCheckbox()
  }

  private syncHeadCheckbox(): void {
    const all = this.thead.querySelector('.th-chk .chk') as HTMLInputElement | null
    if (!all) return
    const n = this.rows.filter((r) => this.selected.has(r[this.opts.rowKey])).length
    all.checked = n > 0 && n === this.rows.length
    all.indeterminate = n > 0 && n < this.rows.length
  }

  private cell(c: Column, row: Row): Node | string {
    const v = row[c.field]
    if (c.render === 'tag') {
      const m = c.map?.[String(v)]
      return m ? tag(m.text, m.tone) : tag(String(v ?? '—'), 'neutral')
    }
    if (v == null || v === '') return '—'
    if (c.render === 'datetime') return String(v).slice(0, 16)
    if (c.render === 'date') return String(v).slice(0, 10)
    if (c.render === 'money') return `¥${Number(v).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}`
    return String(v)
  }

  private renderToolbar(): void {
    clear(this.toolbar)
    const left = h('div', { class: 'data-table__toolbar-left' })
    const title = this.opts.toolbarTitle?.()
    if (title) left.append(h('h3', { class: 'data-table__title' }, title))
    if (this.opts.selectable && this.selected.size > 0) {
      left.append(
        h('span', { class: 'data-table__selinfo' }, `已选 ${this.selected.size} 项`),
        h(
          'button',
          { class: 'btn btn--danger-ghost btn--sm', onClick: () => this.opts.onBulkDelete?.(this.selectedRows()) },
          icon('trash', 14),
          '批量删除'
        )
      )
    }
    const right = h('div', { class: 'data-table__toolbar-right' })
    right.append(
      h('button', { class: 'icon-btn', 'aria-label': '刷新', title: '刷新', disabled: this.loading, onClick: () => this.reload() }, icon('refresh', 15))
    )
    if (this.opts.onCreate) {
      right.append(h('button', { class: 'btn btn--primary btn--sm', onClick: () => this.opts.onCreate!() }, icon('plus', 14), this.opts.createLabel ?? '新增'))
    }
    this.toolbar.append(left, right)
  }

  private renderPager(): void {
    clear(this.pager)
    const maxPage = Math.max(1, Math.ceil(this.total / this.size))
    const sizeSel = h('select', { class: 'input input--sm pager__size', 'aria-label': '每页条数' }) as HTMLSelectElement
    for (const s of [10, 20, 50]) sizeSel.append(h('option', { value: String(s), selected: s === this.size }, `${s} 条/页`))
    sizeSel.addEventListener('change', () => {
      this.size = Number(sizeSel.value)
      this.reload(true)
    })

    const nums = h('div', { class: 'pager__nums' })
    const addBtn = (p: number, label?: string) => {
      nums.append(
        h('button', { class: `pager__num${p === this.page ? ' is-current' : ''}`, 'aria-label': `第 ${p} 页`, onClick: () => { this.page = p; this.reload() } }, label ?? String(p))
      )
    }
    const window: number[] = []
    for (let p = 1; p <= maxPage; p++) {
      if (p === 1 || p === maxPage || Math.abs(p - this.page) <= 1) window.push(p)
    }
    let prev = 0
    for (const p of window) {
      if (p - prev > 1) nums.append(h('span', { class: 'pager__gap' }, '…'))
      addBtn(p)
      prev = p
    }

    this.pager.append(
      h('span', { class: 'pager__total' }, `共 ${this.total} 条`),
      sizeSel,
      h('button', { class: 'pager__arrow', disabled: this.page <= 1, 'aria-label': '上一页', onClick: () => { this.page--; this.reload() } }, icon('chevron-left', 14)),
      nums,
      h('button', { class: 'pager__arrow', disabled: this.page >= maxPage, 'aria-label': '下一页', onClick: () => { this.page++; this.reload() } }, icon('chevron-right', 14))
    )
  }
}