// 一键发布到 Cloudflare Workers Static Assets：登录预检 → build → 暂存 .publish → wrangler deploy。
// 前置：wrangler 已安装并登录（wrangler login）。额外参数透传给 wrangler deploy，如 --dry-run。
import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, rmSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const NAME = 'chain-web'
// 纯静态资源 Worker 无运行时逻辑，compat 日期固定即可，避免每次发布产生配置漂移
const COMPAT_DATE = '2026-12-11'
const STAGE = path.join(ROOT, '.publish')

function run(cmd, args) {
  const r = spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit', shell: true })
  if (r.status !== 0) {
    console.error(`\n发布中止：${cmd} ${args.join(' ')} 退出码 ${r.status ?? 'unknown'}`)
    process.exit(r.status ?? 1)
  }
}

const who = spawnSync('wrangler', ['whoami'], { cwd: ROOT, stdio: 'inherit', shell: true })
if (who.status !== 0) {
  console.error('\nwrangler 不可用或未登录：请先安装 wrangler 并执行 wrangler login')
  process.exit(1)
}

run('npm', ['run', 'build'])

// index.html 在仓库根、资源引用 dist/ 路径，发布目录必须同时含两者
rmSync(STAGE, { recursive: true, force: true })
mkdirSync(STAGE, { recursive: true })
cpSync(path.join(ROOT, 'index.html'), path.join(STAGE, 'index.html'))
cpSync(path.join(ROOT, 'dist'), path.join(STAGE, 'dist'), { recursive: true })

const extra = process.argv.slice(2)
run('wrangler', ['deploy', '--assets', '.publish', '--name', NAME, '--compatibility-date', COMPAT_DATE, ...extra])
console.log(extra.includes('--dry-run') ? '\n排练完成（--dry-run），未上传。' : '\n发布完成，线上地址见上方 wrangler 输出。')