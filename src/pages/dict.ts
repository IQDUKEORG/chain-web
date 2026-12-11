// AI 生成层示例：只声明配置，不写 DOM / 样式。
import { DictPage } from '../core/pages/dict-page.js'
import { ApiBinding, Column, FormField } from '../core/schema.js'

export class DictDemo extends DictPage {
  readonly title = '字典管理'
  readonly menuKey = 'dict'

  protected typesApi(): ApiBinding {
    return { url: '/api/dict/types' }
  }

  protected itemsApi(): ApiBinding {
    return { url: '/api/dict/items' }
  }

  protected itemColumns(): Column[] {
    return [
      { field: 'label', title: '字典标签' },
      { field: 'code', title: '字典值', width: '140px' },
      { field: 'sort', title: '排序', width: '80px', align: 'center', sortable: true },
      { field: 'status', title: '状态', width: '90px', render: 'tag', map: { 1: { text: '启用', tone: 'success' }, 0: { text: '停用', tone: 'danger' } } },
      { field: 'remark', title: '备注' },
    ]
  }

  protected itemFormFields(): FormField[] {
    return [
      { name: 'label', label: '字典标签', widget: 'input', required: true },
      { name: 'code', label: '字典值', widget: 'input', required: true },
      { name: 'sort', label: '排序', widget: 'number' },
      { name: 'status', label: '状态', widget: 'select', options: [{ value: 1, label: '启用' }, { value: 0, label: '停用' }] },
      { name: 'remark', label: '备注', widget: 'textarea', span: 2 },
    ]
  }
}