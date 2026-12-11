// AI 生成层示例：只声明配置，不写 DOM / 样式。
import { TreeListPage } from '../core/pages/tree-list-page.js'
import { ApiBinding, Column, QueryField } from '../core/schema.js'

export class DeptMembersPage extends TreeListPage {
  readonly title = '部门成员'
  readonly menuKey = 'depts'

  protected treeApi(): ApiBinding {
    return { url: '/api/depts' }
  }

  protected listApi(): ApiBinding {
    return { url: '/api/users' }
  }

  protected filterParam(): string {
    return 'deptId'
  }

  protected treeTitle(): string {
    return '部门'
  }

  protected queryFields(): QueryField[] {
    return [{ name: 'keyword', label: '关键词', widget: 'input', param: 'q', placeholder: '姓名 / 账号' }]
  }

  protected columns(): Column[] {
    return [
      { field: 'name', title: '姓名', width: '110px' },
      { field: 'account', title: '账号', width: '120px' },
      { field: 'deptName', title: '部门' },
      { field: 'role', title: '岗位' },
      { field: 'status', title: '状态', width: '90px', render: 'tag', map: { 1: { text: '启用', tone: 'success' }, 0: { text: '停用', tone: 'danger' } } },
      { field: 'createdAt', title: '入职时间', width: '130px', render: 'date', sortable: true },
    ]
  }
}