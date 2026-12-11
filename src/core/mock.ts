import { ApiBinding, MenuNode, OverviewData, PageResult, Row } from './schema.js'

interface Req {
  params: Record<string, string>
  body?: Record<string, unknown>
  id?: string
}

type Handler = (req: Req) => unknown

interface Route {
  method: string
  parts: string[]
  handler: Handler
}

const routes: Route[] = []

export function register(method: string, path: string, handler: Handler): void {
  routes.push({ method, parts: path.split('/').filter(Boolean), handler })
}

function match(method: string, url: string): { handler: Handler; id?: string } | null {
  const parts = url.split('?')[0].split('/').filter(Boolean)
  for (const r of routes) {
    if (r.method !== method || r.parts.length !== parts.length) continue
    let ok = true
    let id: string | undefined
    for (let i = 0; i < parts.length; i++) {
      const p = r.parts[i]
      if (p.startsWith('{')) {
        id = parts[i]
        continue
      }
      if (p !== parts[i]) {
        ok = false
        break
      }
    }
    if (ok) return { handler: r.handler, id }
  }
  return null
}

export async function request<T>(
  api: ApiBinding,
  opts: { params?: Record<string, string>; body?: Record<string, unknown> } = {}
): Promise<T> {
  await new Promise((r) => setTimeout(r, 120 + Math.random() * 220))
  const m = match(api.method ?? 'GET', api.url)
  if (!m) throw new Error(`接口不存在：${api.method ?? 'GET'} ${api.url}`)
  const out = m.handler({ params: opts.params ?? {}, body: opts.body, id: m.id })
  return JSON.parse(JSON.stringify(out)) as T
}

let seed = 20261211
function rnd(): number {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 2 ** 32
}

const SURNAMES = '林陈王李张刘杨黄赵周吴徐孙马朱胡郭何高罗'.split('')
const GIVEN = [
  '之远', '晓峰', '雨桐', '子墨', '思齐', '嘉懿', '浩然', '梦琪', '俊杰', '语嫣',
  '文博', '静怡', '志强', '慧敏', '建国', '雅婷', '旭东', '婉清', '明轩', '秀英',
  '国栋', '丽华', '天佑', '素芬', '宏伟', '桂兰', '立群', '海燕', '文轩', '玉兰',
  '泽宇', '春华', '荣轩', '秋实', '靖瑶', '鹏飞', '曼丽', '韶华', '砚舟', '望舒',
]

interface Dept {
  id: number
  name: string
  parentId: number | null
}

const depts: Dept[] = [
  { id: 1, name: '链式科技', parentId: null },
  { id: 2, name: '研发中心', parentId: 1 },
  { id: 21, name: '平台组', parentId: 2 },
  { id: 22, name: '业务组', parentId: 2 },
  { id: 23, name: '质量组', parentId: 2 },
  { id: 3, name: '产品设计部', parentId: 1 },
  { id: 4, name: '市场部', parentId: 1 },
  { id: 5, name: '财务人事部', parentId: 1 },
]

const DEPT_CYCLE = [21, 22, 23, 3, 4, 5, 2, 22, 21, 4]
const deptName = new Map(depts.map((d) => [d.id, d.name]))

function roleOf(deptId: number, i: number): string {
  if (deptId === 23) return '测试工程师'
  if (deptId === 21 || deptId === 22 || deptId === 2) return '工程师'
  if (deptId === 3) return i % 2 === 0 ? '产品经理' : '设计师'
  if (deptId === 4) return '市场专员'
  return i % 2 === 0 ? '财务' : '人事'
}

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n)
}

const users: Row[] = []
for (let i = 0; i < 46; i++) {
  const deptId = DEPT_CYCLE[i % DEPT_CYCLE.length]
  const d = new Date(2025, 0, 6 + i * 14, 9 + (i % 9), (i * 17) % 60)
  const account = `staff${1001 + i}`
  users.push({
    id: i + 1,
    name: SURNAMES[i % 20] + GIVEN[(i + Math.floor(i / 20) * 11) % 40],
    account,
    email: `${account}@chain.dev`,
    deptId,
    deptName: deptName.get(deptId),
    role: roleOf(deptId, i),
    status: i % 7 === 6 ? 0 : 1,
    salary: 9000 + Math.floor(rnd() * 24000),
    createdAt: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:00`,
  })
}
let userNextId = 47

function descendantIds(id: number): number[] {
  const out = [id]
  for (let i = 0; i < out.length; i++) {
    for (const d of depts) if (d.parentId === out[i]) out.push(d.id)
  }
  return out
}

function sortRows(rows: Row[], sort: string | undefined): Row[] {
  if (!sort) return rows
  const [field, dir] = sort.split(':')
  const sign = dir === 'desc' ? -1 : 1
  return [...rows].sort((a, b) => {
    const x = a[field]
    const y = b[field]
    if (typeof x === 'number' && typeof y === 'number') return (x - y) * sign
    return String(x ?? '').localeCompare(String(y ?? ''), 'zh-CN') * sign
  })
}

function paginate(rows: Row[], params: Record<string, string>): PageResult<Row> {
  const page = Math.max(1, Number(params.page) || 1)
  const size = Math.max(1, Number(params.pageSize) || 20)
  return { rows: rows.slice((page - 1) * size, page * size), total: rows.length }
}

register('GET', '/api/users', ({ params }) => {
  let rows = users
  const q = (params.q ?? '').trim().toLowerCase()
  if (q) {
    rows = rows.filter(
      (u) =>
        String(u.name).toLowerCase().includes(q) ||
        String(u.account).toLowerCase().includes(q) ||
        String(u.email).toLowerCase().includes(q)
    )
  }
  if (params.status) rows = rows.filter((u) => String(u.status) === params.status)
  if (params.deptId) {
    const ids = descendantIds(Number(params.deptId))
    rows = rows.filter((u) => ids.includes(Number(u.deptId)))
  }
  if (params.startDate) rows = rows.filter((u) => String(u.createdAt).slice(0, 10) >= params.startDate)
  if (params.endDate) rows = rows.filter((u) => String(u.createdAt).slice(0, 10) <= params.endDate)
  return paginate(sortRows(rows, params.sort), params)
})

register('GET', '/api/users/{id}', ({ id }) => {
  const u = users.find((x) => String(x.id) === id)
  if (!u) throw new Error('用户不存在')
  return u
})

register('POST', '/api/users', ({ body }) => {
  const id = (body?.id as number) ?? userNextId++
  if (id >= userNextId) userNextId = id + 1
  const row: Row = { ...body, id }
  row.deptName = deptName.get(Number(row.deptId))
  if (!row.createdAt) {
    const d = new Date()
    row.createdAt = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:00`
  }
  if (!users.some((u) => u.id === row.id)) users.push(row)
  return row
})

register('PUT', '/api/users/{id}', ({ id, body }) => {
  const u = users.find((x) => String(x.id) === id)
  if (!u) throw new Error('用户不存在')
  Object.assign(u, body)
  u.deptName = deptName.get(Number(u.deptId))
  return u
})

register('DELETE', '/api/users/{id}', ({ id }) => {
  const i = users.findIndex((x) => String(x.id) === id)
  if (i < 0) throw new Error('用户不存在')
  return users.splice(i, 1)[0]
})

register('GET', '/api/depts', () =>
  depts.map((d) => ({ ...d, count: users.filter((u) => u.deptId === d.id).length }))
)

const menus: MenuNode[] = [
  { key: 'overview', label: '概览', icon: 'dashboard', route: '#/admin/overview' },
  { key: 'users', label: '用户管理', icon: 'users', route: '#/admin/users' },
  { key: 'dict', label: '字典管理', icon: 'book', route: '#/admin/dict' },
  { key: 'depts', label: '部门成员', icon: 'tree', route: '#/admin/depts' },
]

register('GET', '/api/menus', () => menus)

// 演示凭据：admin 独立种子，staff 账号复用用户列表（统一密码 123456），停用账号拒绝登录
register('POST', '/api/login', ({ body }) => {
  const account = String(body?.account ?? '').trim()
  const password = String(body?.password ?? '')
  if (account === 'admin' && password === 'admin123') {
    return { token: 'mock-token-admin', account, name: '管理员', role: '系统管理员' }
  }
  const u = users.find((x) => x.account === account)
  if (!u || password !== '123456') throw new Error('账号或密码错误')
  if (u.status === 0) throw new Error('账号已停用，请联系管理员')
  return { token: `mock-token-${account}`, account, name: u.name, role: u.role }
})

interface DictType {
  code: string
  name: string
  remark: string
}

const dictTypes: DictType[] = [
  { code: 'sys_user_status', name: '用户状态', remark: '用户账号的启用状态' },
  { code: 'sys_job_role', name: '岗位角色', remark: '组织内的岗位分类' },
  { code: 'sys_notice_type', name: '通知类型', remark: '站内通知的分类' },
  { code: 'sys_settle_cycle', name: '结算周期', remark: '财务结算周期选项' },
]

interface DictItem {
  id: number
  type: string
  code: string
  label: string
  sort: number
  status: number
  remark: string
}

const dictItems: DictItem[] = []
let dictNextId = 1

function addItem(type: string, code: string, label: string, sort: number, status = 1, remark = ''): void {
  dictItems.push({ id: dictNextId++, type, code, label, sort, status, remark })
}

addItem('sys_user_status', '1', '启用', 1, 1, '正常可用账号')
addItem('sys_user_status', '0', '停用', 2, 1, '禁止登录与操作')
addItem('sys_job_role', 'engineer', '工程师', 1)
addItem('sys_job_role', 'qa', '测试工程师', 2)
addItem('sys_job_role', 'pm', '产品经理', 3)
addItem('sys_job_role', 'designer', '设计师', 4)
addItem('sys_job_role', 'marketing', '市场专员', 5)
addItem('sys_job_role', 'finance', '财务', 6)
addItem('sys_job_role', 'hr', '人事', 7)
addItem('sys_notice_type', 'upgrade', '系统升级', 1, 1, '版本发布与停机维护')
addItem('sys_notice_type', 'activity', '活动通知', 2)
addItem('sys_notice_type', 'security', '安全公告', 3, 1, '安全策略与风险提示')
addItem('sys_notice_type', 'policy', '制度发布', 4, 0, '暂停使用')
addItem('sys_settle_cycle', 'monthly', '月结', 1)
addItem('sys_settle_cycle', 'quarterly', '季结', 2)
addItem('sys_settle_cycle', 'halfyear', '半年结', 3)
addItem('sys_settle_cycle', 'yearly', '年结', 4)

register('GET', '/api/dict/types', () =>
  dictTypes.map((t) => ({ ...t, itemCount: dictItems.filter((i) => i.type === t.code).length }))
)

register('GET', '/api/dict/items', ({ params }) => {
  const rows = dictItems
    .filter((i) => i.type === params.type)
    .sort((a, b) => a.sort - b.sort)
  return paginate(rows as unknown as Row[], params)
})

register('POST', '/api/dict/items', ({ body }) => {
  const id = (body?.id as number) ?? dictNextId++
  if (id >= dictNextId) dictNextId = id + 1
  const item = { ...(body as unknown as DictItem), id }
  if (!dictItems.some((x) => x.id === id)) dictItems.push(item)
  return item
})

register('PUT', '/api/dict/items/{id}', ({ id, body }) => {
  const item = dictItems.find((x) => String(x.id) === id)
  if (!item) throw new Error('字典项不存在')
  Object.assign(item, body)
  return item
})

register('DELETE', '/api/dict/items/{id}', ({ id }) => {
  const i = dictItems.findIndex((x) => String(x.id) === id)
  if (i < 0) throw new Error('字典项不存在')
  return dictItems.splice(i, 1)[0]
})

register('GET', '/api/overview', (): OverviewData => {
  const active = users.filter((u) => u.status === 1).length
  return {
    notice: '本原型使用内置种子数据与模拟接口：查询、分页、排序、增删改、撤销删除均为真实可交互状态，刷新页面后数据复位。',
    cards: [
      { label: '用户总数', value: String(users.length), delta: `启用 ${active}`, tone: 'info', icon: 'users' },
      { label: '部门节点', value: String(depts.length), delta: '含 3 个研发小组', tone: 'accent', icon: 'tree' },
      { label: '字典类型', value: String(dictTypes.length), delta: `${dictItems.length} 个字典项`, tone: 'warning', icon: 'book' },
      { label: '页面基类', value: '6', delta: '4 管理 + 1 门户 + 1 登录', tone: 'success', icon: 'layers' },
    ],
    activity: [
      { time: '09:41', text: '林之远 提交了「平台组」季度权限复核', tone: 'info' },
      { time: '10:05', text: '字典 sys_notice_type 新增「安全公告」', tone: 'warning' },
      { time: '11:27', text: '陈晓峰 的账号由停用改为启用', tone: 'success' },
      { time: '14:02', text: '市场部 3 名成员转入「品牌小组」待审批', tone: 'accent' },
      { time: '16:48', text: '用户列表导出任务完成，共 46 条', tone: 'neutral' },
    ],
  }
})