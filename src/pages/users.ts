// AI 生成层示例：只声明配置，不写 DOM / 样式。
import { QueryTablePage } from '../core/pages/query-table-page.js'
import { ApiBinding, Column, FormField, QueryField } from '../core/schema.js'

const DEPT_OPTIONS = [
  { value: 21, label: '平台组' },
  { value: 22, label: '业务组' },
  { value: 23, label: '质量组' },
  { value: 2, label: '研发中心' },
  { value: 3, label: '产品设计部' },
  { value: 4, label: '市场部' },
  { value: 5, label: '财务人事部' },
]

const ROLE_OPTIONS = ['工程师', '测试工程师', '产品经理', '设计师', '市场专员', '财务', '人事'].map((r) => ({ value: r, label: r }))

const ROLE_TONES: Record<string, { text: string; tone: 'info' | 'accent' | 'warning' | 'success' | 'neutral' }> = {
  工程师: { text: '工程师', tone: 'info' },
  测试工程师: { text: '测试工程师', tone: 'accent' },
  产品经理: { text: '产品经理', tone: 'warning' },
  设计师: { text: '设计师', tone: 'accent' },
  市场专员: { text: '市场专员', tone: 'success' },
  财务: { text: '财务', tone: 'neutral' },
  人事: { text: '人事', tone: 'neutral' },
}

export class UsersPage extends QueryTablePage {
  readonly title = '用户管理'
  readonly menuKey = 'users'

  protected listApi(): ApiBinding {
    return { url: '/api/users' }
  }

  protected rowKey(): string {
    return 'id'
  }

  protected createLabel(): string {
    return '新增用户'
  }

  protected queryFields(): QueryField[] {
    return [
      { name: 'keyword', label: '关键词', widget: 'input', param: 'q', placeholder: '姓名 / 账号 / 邮箱' },
      { name: 'status', label: '状态', widget: 'select', param: 'status', options: [{ value: 1, label: '启用' }, { value: 0, label: '停用' }] },
      { name: 'created', label: '创建时间', widget: 'daterange', param: ['startDate', 'endDate'] },
    ]
  }

  protected columns(): Column[] {
    return [
      { field: 'account', title: '账号', width: '110px' },
      { field: 'name', title: '姓名', width: '110px' },
      { field: 'deptName', title: '部门' },
      { field: 'role', title: '岗位', render: 'tag', map: ROLE_TONES },
      { field: 'status', title: '状态', width: '90px', render: 'tag', map: { 1: { text: '启用', tone: 'success' }, 0: { text: '停用', tone: 'danger' } } },
      { field: 'createdAt', title: '创建时间', width: '160px', render: 'datetime', sortable: true },
      { field: 'salary', title: '月薪', width: '120px', align: 'right', render: 'money', sortable: true },
    ]
  }

  protected formFields(): FormField[] {
    return [
      { name: 'name', label: '姓名', widget: 'input', required: true },
      { name: 'account', label: '账号', widget: 'input', required: true },
      { name: 'email', label: '邮箱', widget: 'input', placeholder: 'name@chain.dev' },
      { name: 'deptId', label: '部门', widget: 'select', required: true, options: DEPT_OPTIONS },
      { name: 'role', label: '岗位', widget: 'select', required: true, options: ROLE_OPTIONS },
      { name: 'status', label: '状态', widget: 'select', options: [{ value: 1, label: '启用' }, { value: 0, label: '停用' }] },
      { name: 'salary', label: '月薪', widget: 'number', placeholder: '手工输入金额' },
    ]
  }
}