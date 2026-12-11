import { BUILTIN_THEMES, TOKEN_KEYS, Theme } from './themes.js'

const ACTIVE_KEY = 'chain-web.theme'
const CUSTOM_KEY = 'chain-web.custom-themes'
const STYLE_ATTR = 'data-chain-theme'

const registry = new Map<string, Theme>()
for (const t of BUILTIN_THEMES) registry.set(t.key, t)

let activeKey = BUILTIN_THEMES[0].key
let initialized = false

export function validateTheme(theme: Theme): void {
  if (!theme.key || !/^[a-z][a-z0-9-]*$/.test(theme.key)) throw new Error(`主题 key 非法：${theme.key}`)
  if (!theme.name) throw new Error('主题必须有名称')
  const missing = TOKEN_KEYS.filter((k) => typeof theme.tokens[k] !== 'string' || theme.tokens[k] === '')
  if (missing.length) throw new Error(`主题缺少 token：${missing.slice(0, 5).join(', ')}${missing.length > 5 ? ' 等' : ''}`)
  const extra = Object.keys(theme.tokens).filter((k) => !TOKEN_KEYS.includes(k))
  if (extra.length) throw new Error(`主题含未知 token：${extra.slice(0, 5).join(', ')}`)
}

function themeCss(theme: Theme): string {
  const decls = TOKEN_KEYS.map((k) => `  ${k}: ${theme.tokens[k]};`).join('\n')
  return `[data-theme="${theme.key}"] {\n${decls}\n  color-scheme: ${theme.scheme};\n}\n`
}

function injectStyle(theme: Theme): void {
  let style = document.querySelector<HTMLStyleElement>(`style[${STYLE_ATTR}="${theme.key}"]`)
  if (!style) {
    style = document.createElement('style')
    style.setAttribute(STYLE_ATTR, theme.key)
    document.head.append(style)
  }
  style.textContent = themeCss(theme)
}

/** 注册主题：校验 token 完整性并注入样式。内置主题随构建产物 themes.css 下发，自定义主题运行时注入。 */
export function registerTheme(theme: Theme): void {
  validateTheme(theme)
  registry.set(theme.key, theme)
  injectStyle(theme)
}

export function listThemes(): Theme[] {
  return Array.from(registry.values())
}

export function getTheme(key: string): Theme | undefined {
  return registry.get(key)
}

export function isBuiltin(key: string): boolean {
  return BUILTIN_THEMES.some((t) => t.key === key)
}

export function currentThemeKey(): string {
  return activeKey
}

export function applyTheme(key: string): void {
  if (!registry.has(key)) throw new Error(`未注册的主题：${key}`)
  activeKey = key
  document.documentElement.setAttribute('data-theme', key)
  try {
    localStorage.setItem(ACTIVE_KEY, key)
  } catch {
    // 隐私模式等存储不可用时仅本次会话生效
  }
}

function persistCustomThemes(): void {
  const customs = listThemes().filter((t) => !isBuiltin(t.key))
  try {
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(customs))
  } catch {
    // 同上
  }
}

/** 保存自定义主题（注册 + 持久化）。内置 key 不可覆盖。 */
export function saveCustomTheme(theme: Theme): void {
  if (isBuiltin(theme.key)) throw new Error(`不能覆盖内置主题：${theme.key}`)
  registerTheme(theme)
  persistCustomThemes()
}

/** 删除自定义主题；若正在使用则回退默认主题。内置主题不可删除。 */
export function removeTheme(key: string): boolean {
  if (isBuiltin(key) || !registry.has(key)) return false
  registry.delete(key)
  document.querySelector(`style[${STYLE_ATTR}="${key}"]`)?.remove()
  persistCustomThemes()
  if (activeKey === key) applyTheme(BUILTIN_THEMES[0].key)
  return true
}

/** 丢弃草稿主题：不持久化、不回退（编辑器取消预览时用）。 */
export function unregisterTheme(key: string): void {
  registry.delete(key)
  document.querySelector(`style[${STYLE_ATTR}="${key}"]`)?.remove()
}

export function exportTheme(key: string): string {
  const t = registry.get(key)
  if (!t) throw new Error(`未注册的主题：${key}`)
  return JSON.stringify(t, null, 2)
}

/** 导入 JSON 主题：校验后注册并持久化，返回主题。key 冲突时拒绝。 */
export function importTheme(json: string): Theme {
  let theme: Theme
  try {
    theme = JSON.parse(json) as Theme
  } catch {
    throw new Error('不是合法的 JSON')
  }
  if (registry.has(theme.key)) throw new Error(`主题 key 已存在：${theme.key}`)
  saveCustomTheme(theme)
  return theme
}

/** 启动装配：恢复本地自定义主题与上次选择。重复调用幂等（测试与热重载场景）。 */
export function initThemes(): void {
  if (!initialized) {
    initialized = true
    try {
      const raw = localStorage.getItem(CUSTOM_KEY)
      if (raw) {
        for (const t of JSON.parse(raw) as Theme[]) {
          try {
            registerTheme(t)
          } catch {
            // 损坏的自定义主题跳过，不阻塞启动
          }
        }
      }
    } catch {
      // 存储不可用 / 数据损坏：仅内置主题
    }
  }
  let saved: string | null = null
  try {
    saved = localStorage.getItem(ACTIVE_KEY)
  } catch {
    // ignore
  }
  applyTheme(saved && registry.has(saved) ? saved : BUILTIN_THEMES[0].key)
}