import { h } from '../dom.js'
import { DataTable } from '../components/data-table.js'
import { QueryForm } from '../components/query-form.js'
import { TreePanel } from '../components/tree.js'
import { request } from '../mock.js'
import { ApiBinding, Column, QueryField, TreeNode } from '../schema.js'
import { AdminPage } from './admin-page.js'

/**
 * 分类 4：layout + treelist（左树右表联动）。
 * 树节点选中 → filterParam 写入列表查询参数；再次点击同一节点取消过滤。
 */
export abstract class TreeListPage extends AdminPage {
  protected abstract treeApi(): ApiBinding
  protected abstract listApi(): ApiBinding
  protected abstract filterParam(): string
  protected abstract columns(): Column[]
  protected treeTitle(): string {
    return '目录'
  }
  protected queryFields(): QueryField[] {
    return []
  }

  protected override content(): HTMLElement {
    let selectedId: string | number | null = null
    const fields = this.queryFields()
    const qf = fields.length ? new QueryForm(fields, () => table.reload(true)) : null

    const table = new DataTable({
      columns: this.columns(),
      rowKey: 'id',
      api: this.listApi(),
      params: () => {
        const p: Record<string, string> = { ...(qf?.params() ?? {}) }
        if (selectedId != null) p[this.filterParam()] = String(selectedId)
        return p
      },
      toolbarTitle: () => '成员列表',
    })

    const tree = new TreePanel({
      title: this.treeTitle(),
      load: () => request<TreeNode[]>(this.treeApi()),
      onSelect: (id) => {
        selectedId = id
        table.reload(true)
      },
    })

    const right = h('div', { class: 'tree-list__main' })
    if (qf) right.append(qf.el)
    right.append(table.el)
    return h('div', { class: 'page page--tree' }, tree.el, right)
  }
}