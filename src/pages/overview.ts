// AI 生成层示例：只声明配置，不写 DOM / 样式。
import { OverviewPage } from '../core/pages/admin-page.js'
import { ApiBinding, LinkCard } from '../core/schema.js'

export class OverviewDemo extends OverviewPage {
  readonly title = '概览'
  readonly menuKey = 'overview'

  protected overviewApi(): ApiBinding {
    return { url: '/api/overview' }
  }

  protected links(): LinkCard[] {
    return [
      { label: '用户管理', desc: '查询项 + 列表 + 分页原型', route: '#/admin/users', icon: 'users' },
      { label: '字典管理', desc: '类型 / 字典项主从维护', route: '#/admin/dict', icon: 'book' },
      { label: '部门成员', desc: '左树右表联动过滤', route: '#/admin/depts', icon: 'tree' },
      { label: '门户首页', desc: '区块目录拼装的展示页', route: '#/home', icon: 'home' },
    ]
  }
}