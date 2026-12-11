export type RouteHandler = () => void

/**
 * hash 路由：精确匹配注册表，未命中走 otherwise。
 * start 立即解析当前 hash 并监听后续变化；stop 解除监听（供测试与外壳销毁）。
 */
export class HashRouter {
  private routes = new Map<string, RouteHandler>()
  private fallback: RouteHandler = () => {}
  private onChange = (): void => this.dispatch()

  constructor(private defaultHash = '#/') {}

  register(path: string, handler: RouteHandler): this {
    this.routes.set(path, handler)
    return this
  }

  otherwise(handler: RouteHandler): this {
    this.fallback = handler
    return this
  }

  start(): void {
    window.addEventListener('hashchange', this.onChange)
    this.dispatch()
  }

  stop(): void {
    window.removeEventListener('hashchange', this.onChange)
  }

  navigate(path: string): void {
    location.hash = path
  }

  private dispatch(): void {
    const hash = location.hash || this.defaultHash
    ;(this.routes.get(hash) ?? this.fallback)()
  }
}