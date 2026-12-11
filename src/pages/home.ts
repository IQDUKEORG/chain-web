// AI 生成层示例：只用基类提供的区块目录拼装，不直接写 DOM / 样式。
import { PortalPage, PortalSection, RepoLink } from '../core/pages/portal-page.js'

const CODE_SAMPLE = `// AI 只需要写这样一个类，页面由基类渲染
export class UsersPage extends QueryTablePage {
  readonly title = '用户管理'
  readonly menuKey = 'users'

  protected listApi() {
    return { url: '/api/users' }
  }
  protected queryFields() {
    return [
      { name: 'keyword', label: '关键词',
        widget: 'input', param: 'q' },
      { name: 'status', label: '状态',
        widget: 'select', param: 'status',
        options: [
          { value: 1, label: '启用' },
          { value: 0, label: '停用' }] },
    ]
  }
  protected columns() {
    return [
      { field: 'name', title: '姓名' },
      { field: 'status', title: '状态',
        render: 'tag', map: {
          1: { text: '启用', tone: 'success' },
          0: { text: '停用', tone: 'danger' } } },
    ]
  }
}`

export class HomePage extends PortalPage {
  readonly brand = 'Chain Web'
  readonly brandSub = '基类渲染 · 配置驱动的前端约束框架'
  readonly cta = { label: '进入管理后台', route: '#/admin/users' }

  protected repos(): RepoLink[] {
    return [
      { name: 'chain-web', lang: 'TypeScript', path: 'IQDUKEORG/chain-web', desc: '本前端约束框架原型：基类封闭渲染，AI 子类只声明配置，契约由测试钉住。', url: 'https://github.com/IQDUKEORG/chain-web', tone: 'amber' },
      { name: 'chain-executor-java', lang: 'Java', path: 'iqduke/chain-executor-java', desc: '链式执行器 Java 版：核心链路仅 JDK 依赖，校验经可选桥接注入。', url: 'https://github.com/iqduke/chain-executor-java', tone: 'ember' },
      { name: 'chain-executor-python', lang: 'Python', path: 'iqduke/chain-executor-python', desc: '链式执行器 Python 版：仅标准库，结果对象 frozen 快照不可回写。', url: 'https://github.com/iqduke/chain-executor-python', tone: 'teal' },
      { name: 'chain-executor-go', lang: 'Go', path: 'iqduke/chain-executor-go', desc: '链式执行器 Go 版：仅标准库，钩子异常与 panic 均隔离不污染结果。', url: 'https://github.com/iqduke/chain-executor-go', tone: 'info' },
      { name: 'ChainExecutor.Solution', lang: 'C#', path: 'iqduke/ChainExecutor.Solution', desc: '语义基准 .NET 版：四语言移植的对齐原点，红线语义的出处。', url: 'https://github.com/iqduke/ChainExecutor.Solution', tone: 'gold' },
    ]
  }

  protected sections(): PortalSection[] {
    return [
      {
        id: 'top',
        el: this.hero({
          eyebrow: 'SCHEMA-DRIVEN PAGE FRAMEWORK · 原型 v0.1',
          title: '让 AI 只写配置，',
          accent: '页面由基类渲染',
          lead: '与 chain-executor 四语言框架同构的前端实验：七类页面基类封闭渲染逻辑，AI 生成的子类只声明查询项、列、表单与接口绑定。没有一行手写 HTML，没有一处自由发挥的样式。',
          actions: [
            { label: '进入管理后台', target: '#/admin/users', kind: 'primary' },
            { label: '登录页原型', target: '#/login', kind: 'ghost' },
            { label: '查看七类页面', target: 'types', kind: 'ghost' },
            { label: '源码仓库', target: 'source', kind: 'ghost' },
          ],
          chips: ['TypeScript 严格类型', 'SCSS 封闭在组件库', '配置可序列化为 JSON'],
        }),
      },
      {
        id: 'types',
        nav: '页面类型',
        el: this.cardGrid({
          kicker: 'PAGE ARCHETYPES',
          title: '七类页面，七个基类',
          lead: '页面类型即约束边界：选中一个基类，AI 的活动范围就被限定在该类暴露的配置方法内。',
          cards: [
            { icon: 'dashboard', title: '概览页', body: 'layout + 统计卡 + 快捷入口 + 动态流。子类只声明概览接口与入口链接。', meta: 'OverviewPage', tone: 'info' },
            { icon: 'filter', title: '查询列表页', body: 'layout + 查询项 + 列表 + 分页。查询参数映射、排序、批量选择、CRUD 与撤销删除全部由基类封闭。', meta: 'QueryTablePage', tone: 'amber' },
            { icon: 'book', title: '字典页', body: 'layout + 字典。左侧类型列表、右侧字典项主从维护，增删改即时联动计数。', meta: 'DictPage', tone: 'teal' },
            { icon: 'tree', title: '树表联动页', body: 'layout + treelist。左树右表：点选部门节点过滤成员列表，含子部门递归匹配。', meta: 'TreeListPage', tone: 'ember' },
            { icon: 'lock', title: '登录页', body: '独立全屏页：品牌展示区 + 登录表单。必填校验、错误横幅、加载态、记住账号与成功跳转由基类封闭。', meta: 'LoginPage', tone: 'info' },
            { icon: 'alert', title: '错误页', body: '404 / 403 / 500 同一基类：断链视觉 + 巨型状态码 + 动作按钮 + 去处卡片 + 可复制请求 ID 的诊断信息。', meta: 'ErrorPage', tone: 'ember' },
            { icon: 'home', title: '门户展示页', body: '固定导航 + 从上到下、从左到右的区块目录：hero、卡片网格、代码展示、数字带、规则清单。', meta: 'PortalPage', tone: 'gold' },
          ],
        }),
      },
      {
        id: 'contract',
        nav: '生成契约',
        el: this.codeShowcase({
          kicker: 'THE CONTRACT',
          title: 'AI 交付的不是页面，是一个类',
          lead: '渲染方法、组件组装、样式与交互状态全部封在基类里。子类写错字段名、漏必填项、使用不存在的 widget，tsc 在编译期直接拦截——约束由类型系统执行，而不是靠口头规范。',
          filename: 'src/pages/users.ts · AI 生成层',
          code: CODE_SAMPLE,
          points: [
            '子类只实现配置方法：接口、查询项、列、表单',
            'widget / render / tone 是受控枚举，渲染器查表映射',
            '同一份配置可序列化为 JSON，供运行时下发或可视化搭建',
            '渲染器行为可以像 chain-executor 语义一样被测试钉住',
          ],
        }),
      },
      {
        id: 'stats',
        el: this.statsBand({
          items: [
            { value: '7', label: '页面基类' },
            { value: '0', label: 'AI 手写 HTML 行数' },
            { value: '100%', label: '配置可序列化' },
            { value: '4 + 3', label: '管理 + 门户/登录/错误' },
          ],
        }),
      },
      {
        id: 'rules',
        nav: '设计约束',
        el: this.ruleList({
          kicker: 'DESIGN CONSTRAINTS',
          title: '把「不让自由发挥」写成结构',
          rules: [
            { title: '样式封闭', body: 'SCSS 只存在于组件库内部，通过主题 token 换肤。AI 生成层接触不到任何样式入口。' },
            { title: '受控枚举', body: '输入控件、单元格渲染、语义色调全部查表映射，AI 无法发明目录之外的写法。' },
            { title: '接口显式绑定', body: '查询字段 → API 参数 → 分页字段的映射必须显式声明，这是最容易出错的地方，值得用测试钉住。' },
            { title: '渲染方法封闭', body: '基类的 mount 与组装逻辑不允许子类覆写：契约测试逐一检查子类原型链只含配置方法、import 只来自基类与 schema，违规在 CI 直接红。' },
          ],
        }),
      },
      {
        id: 'source',
        nav: '源码仓库',
        el: this.repoGrid({
          kicker: 'OPEN SOURCE',
          title: '五份源码，同一套语义',
          lead: 'chain-executor 四语言仓库与本项目全部开放：失败短路、钩子契约、结果不可变等红线语义由各自的测试钉住，克隆即可本地验证。',
          repos: this.repos(),
        }),
      },
      {
        id: 'cta',
        el: this.ctaPanel({
          title: '打开管理后台，看四个基类渲染真实页面',
          lead: '种子数据已就位：查询、分页、排序、增删改、撤销删除、树表联动，全部可交互。',
          action: { label: '进入管理后台', route: '#/admin/users' },
        }),
      },
    ]
  }
}