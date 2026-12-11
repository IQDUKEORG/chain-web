export interface Session {
  token: string
  account: string
  name: string
  role: string
  loginAt: string
}

const KEY = 'chain-web.session'

export function currentSession(): Session | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const s = JSON.parse(raw) as Session
    return s && typeof s.account === 'string' && typeof s.name === 'string' ? s : null
  } catch {
    return null
  }
}

export function saveSession(s: Session): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    // 隐私模式等持久化不可用场景：会话仅保留在当前页面生命周期内
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // 同上
  }
}