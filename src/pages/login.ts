// AI 生成层示例：只声明配置，不写 DOM / 样式。
import { LoginPage, LoginBrand, LoginOptions } from '../core/pages/login-page.js'
import { ApiBinding, FormField } from '../core/schema.js'

export class LoginDemo extends LoginPage {
  protected brand(): LoginBrand {
    return {
      name: 'Chain Web',
      sub: '配置驱动 · 基类渲染',
      eyebrow: 'SIGN IN · 原型 v0.1',
      slogan: '让 AI 只写配置，',
      accent: '页面由基类渲染',
      lead: '登录页同样是一个基类：子类只声明品牌、字段与接口绑定，渲染、校验、错误横幅、加载态与成功跳转全部封闭在 LoginPage 内。',
      points: [
        { icon: 'shield', title: '契约即边界', body: '字段、控件与接口全部来自可序列化配置，AI 无法越出目录。' },
        { icon: 'layers', title: '渲染封闭', body: '表单组装、加载态、错误提示与跳转由基类统一实现并测试钉住。' },
        { icon: 'palette', title: '主题随行', body: '与管理后台、门户共享同一套主题 token，换肤即时生效。' },
      ],
    }
  }

  protected loginApi(): ApiBinding {
    return { url: '/api/login', method: 'POST' }
  }

  protected fields(): FormField[] {
    return [
      { name: 'account', label: '账号', widget: 'input', required: true, placeholder: 'admin 或 staff1001' },
      { name: 'password', label: '密码', widget: 'password', required: true, placeholder: '请输入密码' },
    ]
  }

  protected options(): LoginOptions {
    return {
      title: '欢迎回来',
      subtitle: '登录 Chain Web 管理原型',
      submitLabel: '登录',
      rememberLabel: '记住账号',
      demo: {
        label: '填入演示账号',
        account: 'admin',
        password: 'admin123',
        hint: 'admin / admin123 · 或任意 staff 账号 + 123456',
      },
      footer: '原型演示：mock 接口校验种子账号，无真实鉴权与会话安全，刷新后业务数据复位。',
    }
  }

  protected successRoute(): string {
    return '#/admin/overview'
  }
}