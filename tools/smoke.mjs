// 数据层 executable spec：钉住查询映射、分页、排序、CRUD 与撤销恢复的语义。
import assert from 'node:assert/strict'
import { request } from '../dist/js/core/mock.js'

const users = (params) => request({ url: '/api/users' }, { params })

let passed = 0
async function test(name, fn) {
  await fn()
  passed++
  console.log(`ok - ${name}`)
}

await test('keywordMapsToQAndFilters', async () => {
  const res = await users({ q: '林' })
  assert.equal(res.total, 3)
  assert.ok(res.rows.every((u) => u.name.includes('林')))
})

await test('statusFilterExactMatch', async () => {
  const res = await users({ status: '0' })
  assert.equal(res.total, 6)
  assert.ok(res.rows.every((u) => u.status === 0))
})

await test('deptFilterIncludesDescendants', async () => {
  const res = await users({ deptId: '2' })
  const direct = await users({ deptId: '21' })
  assert.ok(res.total > direct.total)
  assert.ok(res.rows.every((u) => [2, 21, 22, 23].includes(u.deptId)))
})

await test('dateRangeBoundsInclusive', async () => {
  const res = await users({ startDate: '2025-01-06', endDate: '2025-01-06' })
  assert.equal(res.total, 1)
  assert.equal(res.rows[0].account, 'staff1001')
})

await test('paginationSlicesAndKeepsTotal', async () => {
  const p2 = await users({ page: '2', pageSize: '10' })
  assert.equal(p2.rows.length, 10)
  assert.equal(p2.total, 46)
  const p1 = await users({ page: '1', pageSize: '10' })
  assert.notEqual(p1.rows[0].id, p2.rows[0].id)
})

await test('sortDescOrdersNumericField', async () => {
  const res = await users({ sort: 'salary:desc', pageSize: '46' })
  for (let i = 1; i < res.rows.length; i++) {
    assert.ok(res.rows[i - 1].salary >= res.rows[i].salary)
  }
})

await test('createDeleteAndUndoRestore', async () => {
  const created = await request({ url: '/api/users', method: 'POST' }, { body: { name: '测试员', account: 'qa9999', deptId: 23, role: '测试工程师', status: 1, salary: 12000 } })
  assert.ok(created.id)
  assert.equal(created.deptName, '质量组')
  assert.equal((await users({})).total, 47)

  await request({ url: `/api/users/${created.id}`, method: 'DELETE' })
  assert.equal((await users({})).total, 46)

  await request({ url: '/api/users', method: 'POST' }, { body: created })
  const back = await users({ q: 'qa9999' })
  assert.equal(back.total, 1)
  assert.equal(back.rows[0].id, created.id)

  await request({ url: `/api/users/${created.id}`, method: 'DELETE' })
})

await test('updateMergesAndRemapsDeptName', async () => {
  await request({ url: '/api/users/1', method: 'PUT' }, { body: { deptId: 4, salary: 30000 } })
  const res = await users({ q: 'staff1001' })
  assert.equal(res.rows[0].deptName, '市场部')
  assert.equal(res.rows[0].salary, 30000)
  await request({ url: '/api/users/1', method: 'PUT' }, { body: { deptId: 21, salary: 21421 } })
})

await test('dictItemsScopedByType', async () => {
  const res = await request({ url: '/api/dict/items' }, { params: { type: 'sys_user_status' } })
  assert.equal(res.total, 2)
  const types = await request({ url: '/api/dict/types' })
  assert.equal(types.find((t) => t.code === 'sys_user_status').itemCount, 2)
})

await test('dictItemCrudAndUndo', async () => {
  const item = await request({ url: '/api/dict/items', method: 'POST' }, { body: { type: 'sys_notice_type', code: 'test', label: '测试项', sort: 9, status: 1 } })
  await request({ url: `/api/dict/items/${item.id}`, method: 'PUT' }, { body: { label: '测试项改' } })
  item.label = '测试项改'
  await request({ url: `/api/dict/items/${item.id}`, method: 'DELETE' })
  await request({ url: '/api/dict/items', method: 'POST' }, { body: item })
  const res = await request({ url: '/api/dict/items' }, { params: { type: 'sys_notice_type', pageSize: '50' } })
  assert.ok(res.rows.some((i) => i.id === item.id && i.label === '测试项改'))
  await request({ url: `/api/dict/items/${item.id}`, method: 'DELETE' })
})

await test('deptTreeCarriesCounts', async () => {
  const depts = await request({ url: '/api/depts' })
  assert.equal(depts.length, 8)
  assert.ok(depts.every((d) => typeof d.count === 'number'))
  assert.equal(depts.find((d) => d.id === 1).parentId, null)
})

await test('responseIsSnapshotNotSharedReference', async () => {
  const a = await request({ url: '/api/users/1' })
  a.name = '被外部篡改'
  const b = await request({ url: '/api/users/1' })
  assert.notEqual(b.name, '被外部篡改')
})

await test('menusApiReturnsSeededNavigation', async () => {
  const menus = await request({ url: '/api/menus' })
  assert.deepEqual(menus.map((m) => m.key), ['overview', 'users', 'dict', 'depts'])
  for (const m of menus) {
    assert.ok(m.label, 'menu label')
    assert.ok(m.icon, 'menu icon')
    assert.ok(m.route.startsWith('#/admin/'), `menu route: ${m.route}`)
  }
})

await test('loginAcceptsSeededCredentials', async () => {
  const admin = await request({ url: '/api/login', method: 'POST' }, { body: { account: 'admin', password: 'admin123' } })
  assert.equal(admin.name, '管理员')
  assert.equal(admin.role, '系统管理员')
  assert.ok(admin.token)
  const staff = await request({ url: '/api/login', method: 'POST' }, { body: { account: 'staff1001', password: '123456' } })
  assert.equal(staff.account, 'staff1001')
  assert.ok(staff.name)
  assert.ok(staff.token)
})

await test('loginRejectsWrongPasswordAndUnknownAccount', async () => {
  await assert.rejects(() => request({ url: '/api/login', method: 'POST' }, { body: { account: 'admin', password: 'wrong' } }), /账号或密码错误/)
  await assert.rejects(() => request({ url: '/api/login', method: 'POST' }, { body: { account: 'nobody', password: '123456' } }), /账号或密码错误/)
})

await test('loginRejectsDisabledAccount', async () => {
  await assert.rejects(() => request({ url: '/api/login', method: 'POST' }, { body: { account: 'staff1007', password: '123456' } }), /账号已停用/)
})

await test('unknownApiFailsLoudly', async () => {
  await assert.rejects(() => request({ url: '/api/nope' }), /接口不存在/)
})

console.log(`\n${passed} tests passed`)