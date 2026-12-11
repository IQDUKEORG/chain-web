import { clear, h, icon } from '../dom.js'
import { TreeNode } from '../schema.js'

export interface TreePanelOpts {
  title?: string
  load: () => Promise<TreeNode[]>
  onSelect: (id: string | number | null) => void
}

export class TreePanel {
  readonly el: HTMLElement
  private nodes: TreeNode[] = []
  private expanded = new Set<string | number>()
  private selectedId: string | number | null = null
  private listHost: HTMLElement

  constructor(private opts: TreePanelOpts) {
    this.listHost = h('div', { class: 'tree__list', role: 'tree', 'aria-label': opts.title ?? '树' })
    this.el = h(
      'aside',
      { class: 'tree' },
      h(
        'header',
        { class: 'tree__head' },
        h('h3', null, opts.title ?? '目录'),
        h('button', { class: 'tree__all', onClick: () => this.select(null) }, '全部')
      ),
      this.listHost
    )
    this.refresh()
  }

  async refresh(): Promise<void> {
    this.nodes = await this.opts.load()
    for (const n of this.nodes) if (n.parentId == null) this.expanded.add(n.id)
    this.render()
  }

  selected(): string | number | null {
    return this.selectedId
  }

  private select(id: string | number | null): void {
    this.selectedId = this.selectedId === id ? null : id
    this.opts.onSelect(this.selectedId)
    this.render()
  }

  private childrenOf(id: string | number | null): TreeNode[] {
    return this.nodes.filter((n) => (id == null ? n.parentId == null : n.parentId === id))
  }

  private render(): void {
    clear(this.listHost)
    const build = (parentId: string | number | null, depth: number): HTMLElement => {
      const ul = h('ul', { class: 'tree__ul', role: 'group' })
      for (const n of this.childrenOf(parentId)) {
        const kids = this.childrenOf(n.id)
        const open = this.expanded.has(n.id)
        const row = h(
          'div',
          {
            class: `tree__row${this.selectedId === n.id ? ' is-selected' : ''}`,
            role: 'treeitem',
            'aria-selected': this.selectedId === n.id ? 'true' : 'false',
            style: { paddingLeft: `${10 + depth * 16}px` },
            onClick: () => this.select(n.id),
          },
          kids.length
            ? h(
                'button',
                {
                  class: `tree__toggle${open ? ' is-open' : ''}`,
                  'aria-label': open ? '折叠' : '展开',
                  onClick: (e: Event) => {
                    e.stopPropagation()
                    if (open) this.expanded.delete(n.id)
                    else this.expanded.add(n.id)
                    this.render()
                  },
                },
                icon('chevron-right', 12)
              )
            : h('span', { class: 'tree__toggle tree__toggle--leaf' }),
          h('span', { class: 'tree__icon' }, icon(kids.length ? 'folder' : 'dot', 14)),
          h('span', { class: 'tree__label' }, n.name),
          n.count != null ? h('span', { class: 'tree__count' }, String(n.count)) : null
        )
        const li = h('li', null, row)
        if (kids.length && open) li.append(build(n.id, depth + 1))
        ul.append(li)
      }
      return ul
    }
    this.listHost.append(build(null, 0))
  }
}