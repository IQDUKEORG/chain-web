// AI 生成层示例：只声明配置，不写 DOM / 样式。
import { ErrorPage, ErrorAction, ErrorDetails, ErrorLink, ErrorStatus } from '../core/pages/error-page.js'

export class NotFoundPage extends ErrorPage {
  readonly code = '404'

  protected status(): ErrorStatus {
    return {
      kind: 'notfound',
      title: '页面走丢了',
      message: '这个地址没有对应的页面：可能链接已失效，也可能输入有误。链路的这一环断开了，下面的入口可以带你回到正轨。',
    }
  }

  protected actions(): ErrorAction[] {
    return [
      { label: '重新加载', action: 'retry', kind: 'primary' },
      { label: '返回门户', action: 'home', kind: 'ghost' },
    ]
  }

  protected links(): ErrorLink[] {
    return [
      { label: '概览页', desc: '统计卡与最近动态', route: '#/admin/overview', icon: 'dashboard' },
      { label: '用户管理', desc: '查询列表页原型', route: '#/admin/users', icon: 'users' },
      { label: '登录页', desc: 'LoginPage 原型', route: '#/login', icon: 'lock' },
    ]
  }

  protected details(): ErrorDetails | null {
    return null
  }
}

export class ForbiddenPage extends ErrorPage {
  readonly code = '403'

  protected status(): ErrorStatus {
    return {
      kind: 'forbidden',
      title: '没有访问权限',
      message: '当前账号无权查看该资源。可以返回上一页，或切换具备权限的账号重新登录；若认为权限配置有误，请联系管理员。',
    }
  }

  protected actions(): ErrorAction[] {
    return [
      { label: '返回上一页', action: 'back', kind: 'primary' },
      { label: '切换账号', action: 'route', route: '#/login', kind: 'ghost' },
    ]
  }

  protected links(): ErrorLink[] {
    return [
      { label: '登录页', desc: '切换账号重新登录', route: '#/login', icon: 'lock' },
      { label: '概览页', desc: '回到有权限的内容', route: '#/admin/overview', icon: 'dashboard' },
      { label: '门户首页', desc: '了解框架与页面目录', route: '#/home', icon: 'home' },
    ]
  }

  protected details(): ErrorDetails | null {
    return { endpoint: '/api/admin/audit' }
  }
}

export class ServerErrorPage extends ErrorPage {
  readonly code = '500'

  protected status(): ErrorStatus {
    return {
      kind: 'server',
      title: '服务器开小差了',
      message: '请求在处理时发生异常，链路已按「失败即短路」语义中止，首条错误信息保留在下方诊断中。重试通常能恢复；若持续出现，请把请求 ID 提供给维护者。',
    }
  }

  protected actions(): ErrorAction[] {
    return [
      { label: '重试请求', action: 'retry', kind: 'primary' },
      { label: '返回门户', action: 'home', kind: 'ghost' },
    ]
  }

  protected links(): ErrorLink[] {
    return [
      { label: '概览页', desc: '查看系统最近动态', route: '#/admin/overview', icon: 'dashboard' },
      { label: '用户管理', desc: '回到常用工作区', route: '#/admin/users', icon: 'users' },
      { label: '门户首页', desc: '了解框架与页面目录', route: '#/home', icon: 'home' },
    ]
  }

  protected details(): ErrorDetails | null {
    return {
      endpoint: '/api/reports/quarterly',
      trace: [
        '验证异常：季度报表缺少 settleCycle 参数',
        '  at ReportService.query(ReportService.java:88)',
        '  at ChainExecutor.execute(ChainExecutor.java:142)',
        '  at ReportController.quarterly(ReportController.java:31)',
      ],
    }
  }
}