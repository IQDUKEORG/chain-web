import { clear, h } from '../dom.js'
import { DataTable } from '../components/data-table.js'
import { request } from '../mock.js'
import { ApiBinding, Column, FormField, Row } from '../schema.js'
import { buildForm, confirmDialog, openDrawer, toast } from '../ui.js'
import { AdminPage } from './admin-page.js'

interface DictTypeRow extends Row {
  code: string
  name: string
  remark: string
  itemCount: number
}

/**
 * 分类 3：layout + 字典（左侧字典类型，右侧字典项主从 CRUD）。
 * 子类只声明接口与列/表单配置。
 */
export abstract class DictPage extends AdminPage {
  protected abstract typesApi(): ApiBinding
  protected abstract itemsApi(): ApiBinding
  protected abstract itemColumns(): Column[]
  protected abstract itemFormFields(): FormField[]

  private current: DictTypeRow | null = null
  private types: DictTypeRow[] = []
  private listHost!: HTMLElement
  private table!: DataTable

  protected override content(): HTMLElement {
    this.listHost = h('div', { class: 'dict-types__list' })
    this.table = new DataTable({
      columns: this.itemColumns(),
      rowKey: 'id',
      api: this.itemsApi(),
      params: (): Record<string, string> => (this.current ? { type: this.current.code } : {}),
      toolbarTitle: () => (this.current ? `${this.current.name} · 字典项` : '字典项'),
      actions: [
        { label: '编辑', action: 'edit' },
        { label: '删除', action: 'delete', tone: 'danger' },
      ],
      onAction: (a, row) => (a === 'edit' ? this.openForm(row) : void this.remove(row)),
      createLabel: '新增字典项',
      onCreate: () => this.openForm(null),
      pageSize: 10,
    })

    const aside = h(
      'aside',
      { class: 'dict-types' },
      h('header', { class: 'dict-types__head' }, h('h3', null, '字典类型'), h('span', { class: 'dict-types__hint' }, '点击切换')),
      this.listHost
    )

    request<DictTypeRow[]>(this.typesApi()).then((types) => {
      this.types = types
      this.current = types[0] ?? null
      this.renderTypes()
      this.table.reload(true)
    })

    return h('div', { class: 'page page--dict' }, aside, h('div', { class: 'dict-items' }, this.table.el))
  }

  private renderTypes(): void {
    clear(this.listHost)
    for (const t of this.types) {
      this.listHost.append(
        h(
          'button',
          {
            class: `dict-type${this.current?.code === t.code ? ' is-current' : ''}`,
            onClick: () => {
              this.current = t
              this.renderTypes()
              this.table.reload(true)
            },
          },
          h('span', { class: 'dict-type__name' }, t.name),
          h('code', { class: 'dict-type__code' }, t.code),
          h('span', { class: 'dict-type__count' }, String(t.itemCount))
        )
      )
    }
  }

  private async refreshTypeCounts(): Promise<void> {
    this.types = await request<DictTypeRow[]>(this.typesApi())
    this.current = this.types.find((t) => t.code === this.current?.code) ?? this.current
    this.renderTypes()
  }

  private openForm(row: Row | null): void {
    if (!this.current) return
    const type = this.current
    const form = buildForm(this.itemFormFields(), row ?? { status: 1, sort: type.itemCount + 1 })
    const drawer = openDrawer({
      title: row ? `编辑字典项 · ${type.name}` : `新增字典项 · ${type.name}`,
      subtitle: type.code,
      body: form.el,
      footer: h(
        'div',
        { class: 'drawer__actions' },
        h('button', { class: 'btn btn--ghost', onClick: () => drawer.close() }, '取消'),
        h(
          'button',
          {
            class: 'btn btn--primary',
            onClick: async (e: Event) => {
              if (!form.validate()) return
              const btn = e.currentTarget as HTMLButtonElement
              btn.disabled = true
              try {
                const body = { ...(row ?? {}), ...form.values(), type: type.code }
                const api: ApiBinding = row
                  ? { url: `${this.itemsApi().url}/${row.id}`, method: 'PUT' }
                  : { url: this.itemsApi().url, method: 'POST' }
                await request(api, { body })
                drawer.close()
                this.table.reload()
                void this.refreshTypeCounts()
                toast(row ? '字典项已保存' : '字典项已新增')
              } catch (err) {
                toast((err as Error).message, 'danger')
                btn.disabled = false
              }
            },
          },
          '保存'
        )
      ),
    })
  }

  private async remove(row: Row): Promise<void> {
    const ok = await confirmDialog({
      title: '删除字典项',
      message: `确定删除「${row.label}」吗？引用该字典值的页面将回退为原始值显示。`,
      confirmLabel: '删除',
    })
    if (!ok) return
    try {
      await request({ url: `${this.itemsApi().url}/${row.id}`, method: 'DELETE' })
      this.table.reload()
      void this.refreshTypeCounts()
      toast('字典项已删除', 'warning', {
        label: '撤销',
        onClick: async () => {
          await request({ url: this.itemsApi().url, method: 'POST' }, { body: row })
          this.table.reload()
          void this.refreshTypeCounts()
          toast('已恢复字典项')
        },
      })
    } catch (err) {
      toast((err as Error).message, 'danger')
    }
  }
}