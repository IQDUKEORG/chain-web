import { h } from '../dom.js'
import { DataTable } from '../components/data-table.js'
import { QueryForm } from '../components/query-form.js'
import { request } from '../mock.js'
import { ApiBinding, Column, FormField, QueryField, Row, RowAction } from '../schema.js'
import { buildForm, confirmDialog, openDrawer, toast } from '../ui.js'
import { AdminPage } from './admin-page.js'

/**
 * 分类 2：layout + 查询项 + 列表 + 分页。
 * 子类只实现四个配置方法；查询→参数映射、CRUD、撤销删除、抽屉表单全部由基类封闭实现。
 */
export abstract class QueryTablePage extends AdminPage {
  protected abstract listApi(): ApiBinding
  protected abstract queryFields(): QueryField[]
  protected abstract columns(): Column[]
  protected abstract formFields(): FormField[]
  protected abstract rowKey(): string

  protected rowActions(): RowAction[] {
    return [
      { label: '查看', action: 'view' },
      { label: '编辑', action: 'edit' },
      { label: '删除', action: 'delete', tone: 'danger' },
    ]
  }

  protected createLabel(): string {
    return '新增'
  }

  protected saveApi(id?: string | number): ApiBinding {
    const base = this.listApi().url
    return id == null ? { url: base, method: 'POST' } : { url: `${base}/${id}`, method: 'PUT' }
  }

  protected removeApi(id: string | number): ApiBinding {
    return { url: `${this.listApi().url}/${id}`, method: 'DELETE' }
  }

  protected override content(): HTMLElement {
    const qf = new QueryForm(this.queryFields(), () => table.reload(true))
    const table = new DataTable({
      columns: this.columns(),
      rowKey: this.rowKey(),
      api: this.listApi(),
      params: () => qf.params(),
      actions: this.rowActions(),
      onAction: (a, row) => this.onAction(a, row, table),
      selectable: true,
      onBulkDelete: (rows) => this.bulkDelete(rows, table),
      createLabel: this.createLabel(),
      onCreate: () => this.openForm(null, table),
    })
    return h('div', { class: 'page page--query' }, qf.el, table.el)
  }

  private onAction(action: RowAction['action'], row: Row, table: DataTable): void {
    if (action === 'view') this.openForm(row, table, true)
    else if (action === 'edit') this.openForm(row, table)
    else void this.remove(row, table)
  }

  private openForm(row: Row | null, table: DataTable, readonly = false): void {
    const key = this.rowKey()
    const id = row?.[key]
    const form = buildForm(this.formFields(), row ?? {}, readonly)
    const drawer = openDrawer({
      title: readonly ? `${this.title} · 查看` : row ? `${this.title} · 编辑` : `${this.title} · ${this.createLabel()}`,
      subtitle: row ? `记录 #${id}` : '填写后保存，列表即时刷新',
      body: form.el,
      width: 520,
      footer: readonly
        ? h('button', { class: 'btn btn--ghost', onClick: () => drawer.close() }, '关闭')
        : h(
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
                    await request(this.saveApi(row ? id : undefined), { body: { ...(row ?? {}), ...form.values() } })
                    drawer.close()
                    table.reload()
                    toast(row ? '已保存修改' : '已新增记录')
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

  private async remove(row: Row, table: DataTable): Promise<void> {
    const key = this.rowKey()
    const ok = await confirmDialog({
      title: '删除确认',
      message: `确定删除「${row.name ?? row.label ?? row[key]}」吗？删除后可在提示中撤销。`,
      confirmLabel: '删除',
    })
    if (!ok) return
    try {
      await request(this.removeApi(row[key]))
      table.reload()
      toast('已删除', 'warning', {
        label: '撤销',
        onClick: async () => {
          try {
            await request(this.saveApi(), { body: row })
            table.reload()
            toast('已恢复删除的记录')
          } catch (err) {
            toast((err as Error).message, 'danger')
          }
        },
      })
    } catch (err) {
      toast((err as Error).message, 'danger')
    }
  }

  private async bulkDelete(rows: Row[], table: DataTable): Promise<void> {
    const key = this.rowKey()
    const ok = await confirmDialog({
      title: '批量删除',
      message: `确定删除选中的 ${rows.length} 条记录吗？`,
      confirmLabel: `删除 ${rows.length} 条`,
    })
    if (!ok) return
    try {
      for (const r of rows) await request(this.removeApi(r[key]))
      table.reload()
      toast(`已删除 ${rows.length} 条记录`, 'warning', {
        label: '撤销',
        onClick: async () => {
          for (const r of rows) await request(this.saveApi(), { body: r })
          table.reload()
          toast('已恢复删除的记录')
        },
      })
    } catch (err) {
      toast((err as Error).message, 'danger')
    }
  }
}