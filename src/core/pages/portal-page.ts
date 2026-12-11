import { h, icon } from '../dom.js'
import { toast } from '../ui.js'
import { openThemePanel } from '../theme-panel.js'

export interface PortalSection {
  id: string
  nav?: string
  el: HTMLElement
}

export interface HeroCfg {
  eyebrow: string
  title: string
  accent: string
  lead: string
  actions: { label: string; target: string; kind: 'primary' | 'ghost' }[]
  chips?: string[]
}

export interface CardGridCfg {
  kicker: string
  title: string
  lead?: string
  cards: { icon: string; title: string; body: string; meta?: string; tone: string }[]
}

export interface CodeShowcaseCfg {
  kicker: string
  title: string
  lead: string
  filename: string
  code: string
  points: string[]
}

export interface StatsBandCfg {
  items: { value: string; label: string }[]
}

export interface RuleListCfg {
  kicker: string
  title: string
  rules: { title: string; body: string }[]
}

export interface CtaCfg {
  title: string
  lead: string
  action: { label: string; route: string }
}

export type RepoTone = 'info' | 'amber' | 'teal' | 'ember' | 'gold'

export interface RepoLink {
  name: string
  lang: string
  path: string
  desc: string
  url: string
  tone: RepoTone
}

export interface RepoGridCfg {
  kicker: string
  title: string
  lead?: string
  repos: RepoLink[]
}

function highlight(code: string): string {
  const esc = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  return esc.replace(
    /(\/\/[^\n]*)|('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*")|\b(protected|abstract|class|extends|readonly|return|import|from|const|new|override|interface|type|export)\b|\b(\d+)\b/g,
    (m, com, str, kw, num) => {
      if (com) return `<span class="tk-com">${com}</span>`
      if (str) return `<span class="tk-str">${str}</span>`
      if (kw) return `<span class="tk-kw">${kw}</span>`
      if (num) return `<span class="tk-num">${num}</span>`
      return m
    }
  )
}

export const CHAIN_SVG = `
<svg viewBox="0 0 440 440" fill="none" aria-hidden="true">
  <defs>
    <linearGradient id="gAmber" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="var(--amber)"/><stop offset="1" stop-color="var(--ember)"/>
    </linearGradient>
    <linearGradient id="gTeal" x1="0" y1="1" x2="1" y2="0">
      <stop offset="0" stop-color="var(--teal)"/><stop offset="1" stop-color="var(--info)"/>
    </linearGradient>
  </defs>
  <g class="chain-orbit">
    <circle cx="220" cy="220" r="196" stroke="var(--teal)" stroke-opacity=".28" stroke-dasharray="3 10"/>
    <circle cx="220" cy="24" r="5" fill="var(--teal)"/>
    <circle cx="416" cy="220" r="4" fill="var(--amber)"/>
    <circle cx="220" cy="416" r="3.5" fill="var(--ember)"/>
  </g>
  <g class="chain-links">
    <rect x="120" y="150" width="130" height="76" rx="38" transform="rotate(-32 185 188)" stroke="url(#gTeal)" stroke-width="13"/>
    <rect x="190" y="214" width="130" height="76" rx="38" transform="rotate(-32 255 252)" stroke="url(#gAmber)" stroke-width="13"/>
  </g>
  <circle cx="150" cy="120" r="2.5" fill="var(--amber)" fill-opacity=".7"/>
  <circle cx="330" cy="150" r="2" fill="var(--teal)" fill-opacity=".7"/>
  <circle cx="300" cy="340" r="2.5" fill="var(--ember)" fill-opacity=".6"/>
</svg>`

/**
 * 分类 5：门户展示页。基类负责固定导航、滚动揭示、页脚与区块目录；
 * 子类只能用目录内的区块助手拼页面，不直接写 DOM。
 */
export abstract class PortalPage {
  abstract readonly brand: string
  abstract readonly brandSub: string
  abstract readonly cta: { label: string; route: string }
  protected abstract sections(): PortalSection[]

  protected repos(): RepoLink[] {
    return []
  }

  private disposers: (() => void)[] = []

  mount(host: HTMLElement): void {
    const secs = this.sections()
    const navLinks = secs.filter((s) => s.nav)
    const linkBtns = navLinks.map((s) =>
      h('button', { class: 'pnav__link', 'data-target': s.id, onClick: () => this.scrollTo(s.id) }, s.nav!)
    )
    const menuPanel = h('div', { class: 'pnav__panel' }, ...navLinks.map((s) => h('button', { onClick: () => { this.scrollTo(s.id); menuPanel.classList.remove('is-open') } }, s.nav!)))
    const nav = h(
      'header',
      { class: 'pnav' },
      h('button', { class: 'pnav__brand', onClick: () => window.scrollTo({ top: 0, behavior: 'smooth' }) }, h('span', { class: 'pnav__mark' }, icon('chain', 18)), h('span', { class: 'pnav__name' }, this.brand), h('span', { class: 'pnav__sub' }, this.brandSub)),
      h('nav', { class: 'pnav__links', 'aria-label': '页面导航' }, ...linkBtns),
      h(
        'div',
        { class: 'pnav__right' },
        h('button', { class: 'icon-btn pnav__theme', 'aria-label': '主题设置', title: '主题设置', onClick: () => openThemePanel() }, icon('palette', 17)),
        h('button', { class: 'btn btn--primary btn--sm pnav__cta', onClick: () => { location.hash = this.cta.route } }, this.cta.label, icon('arrow-right', 14)),
        h('button', { class: 'icon-btn pnav__burger', 'aria-label': '菜单', onClick: () => menuPanel.classList.toggle('is-open') }, icon('menu', 18))
      ),
      menuPanel
    )

    const main = h('main', { class: 'portal' }, ...secs.map((s) => h('section', { id: s.id, class: 'p-section' }, s.el)))
    const footer = this.buildFooter(secs)
    host.replaceChildren(nav, main, footer)

    const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 24)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    this.disposers.push(() => window.removeEventListener('scroll', onScroll))

    const revealObs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); revealObs.unobserve(e.target) }
      },
      { threshold: 0.12 }
    )
    host.querySelectorAll('.reveal').forEach((el) => revealObs.observe(el))
    this.disposers.push(() => revealObs.disconnect())

    const secObs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          for (const b of linkBtns) b.classList.toggle('is-active', b.dataset.target === e.target.id)
        }
      },
      { rootMargin: '-40% 0px -55% 0px' }
    )
    secs.forEach((s) => { const el = document.getElementById(s.id); if (el) secObs.observe(el) })
    this.disposers.push(() => secObs.disconnect())
    window.scrollTo(0, 0)
  }

  unmount(): void {
    for (const d of this.disposers) d()
    this.disposers = []
  }

  private scrollTo(id: string): void {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  private buildFooter(secs: PortalSection[]): HTMLElement {
    return h(
      'footer',
      { class: 'pfooter' },
      h(
        'div',
        { class: 'pfooter__inner' },
        h('div', { class: 'pfooter__brand' }, h('span', { class: 'pnav__mark' }, icon('chain', 18)), h('strong', null, this.brand), h('p', null, this.brandSub)),
        h(
          'div',
          { class: 'pfooter__cols' },
          h('div', null, h('h4', null, '页面区块'), ...secs.filter((s) => s.nav).map((s) => h('button', { onClick: () => this.scrollTo(s.id) }, s.nav!))),
          h('div', null, h('h4', null, '页面原型'), h('button', { onClick: () => { location.hash = '#/admin/overview' } }, '概览页'), h('button', { onClick: () => { location.hash = '#/admin/users' } }, '查询列表页'), h('button', { onClick: () => { location.hash = '#/admin/dict' } }, '字典页'), h('button', { onClick: () => { location.hash = '#/admin/depts' } }, '树表联动页'), h('button', { onClick: () => { location.hash = '#/login' } }, '登录页'), h('button', { onClick: () => { location.hash = '#/404' } }, '错误页 404'), h('button', { onClick: () => { location.hash = '#/500' } }, '错误页 500')),
          this.repos().length
            ? h('div', null, h('h4', null, '源码仓库'), ...this.repos().map((r) => h('a', { href: r.url, target: '_blank', rel: 'noopener noreferrer' }, r.name)))
            : null
        ),
        h('p', { class: 'pfooter__note' }, 'Chain Web 原型 · 2026 · 与 chain-executor 四语言框架同构的前端约束实验：基类封闭渲染，子类只声明配置。')
      )
    )
  }

  protected hero(cfg: HeroCfg): HTMLElement {
    const visual = h('div', { class: 'hero__visual' })
    visual.innerHTML = CHAIN_SVG
    return h(
      'div',
      { class: 'hero' },
      h('div', { class: 'hero__mesh', 'aria-hidden': 'true' }),
      h('div', { class: 'hero__grain', 'aria-hidden': 'true' }),
      h(
        'div',
        { class: 'hero__inner' },
        h(
          'div',
          { class: 'hero__copy' },
          h('span', { class: 'hero__eyebrow reveal' }, cfg.eyebrow),
          h('h1', { class: 'reveal' }, cfg.title, h('em', null, cfg.accent)),
          h('p', { class: 'hero__lead reveal' }, cfg.lead),
          h(
            'div',
            { class: 'hero__actions reveal' },
            ...cfg.actions.map((a) =>
              h(
                'button',
                {
                  class: `btn ${a.kind === 'primary' ? 'btn--primary btn--lg' : 'btn--dark-ghost btn--lg'}`,
                  onClick: () => (a.target.startsWith('#/') ? (location.hash = a.target) : this.scrollTo(a.target)),
                },
                a.label,
                a.kind === 'primary' ? icon('arrow-right', 16) : null
              )
            )
          ),
          cfg.chips ? h('div', { class: 'hero__chips reveal' }, ...cfg.chips.map((c) => h('span', null, c))) : null
        ),
        visual
      )
    )
  }

  protected cardGrid(cfg: CardGridCfg): HTMLElement {
    return h(
      'div',
      { class: 'section-light' },
      h(
        'div',
        { class: 'section-head reveal' },
        h('span', { class: 'kicker' }, cfg.kicker),
        h('h2', null, cfg.title),
        cfg.lead ? h('p', null, cfg.lead) : null
      ),
      h(
        'div',
        { class: 'card-grid' },
        ...cfg.cards.map((c, i) =>
          h(
            'article',
            { class: `pcard pcard--${c.tone} reveal`, style: { transitionDelay: `${i * 70}ms` } },
            h('span', { class: 'pcard__icon' }, icon(c.icon, 20)),
            h('h3', null, c.title),
            h('p', null, c.body),
            c.meta ? h('code', { class: 'pcard__meta' }, c.meta) : null
          )
        )
      )
    )
  }

  protected codeShowcase(cfg: CodeShowcaseCfg): HTMLElement {
    const pre = h('pre', { class: 'codewin__pre' })
    pre.innerHTML = highlight(cfg.code)
    return h(
      'div',
      { class: 'section-dark code-showcase' },
      h(
        'div',
        { class: 'code-showcase__copy reveal' },
        h('span', { class: 'kicker kicker--light' }, cfg.kicker),
        h('h2', null, cfg.title),
        h('p', null, cfg.lead),
        h('ul', { class: 'points' }, ...cfg.points.map((p) => h('li', null, icon('check', 15), h('span', null, p))))
      ),
      h(
        'div',
        { class: 'codewin reveal' },
        h('div', { class: 'codewin__bar' }, h('i', { class: 'dot-ember' }), h('i', { class: 'dot-amber' }), h('i', { class: 'dot-teal' }), h('span', null, cfg.filename)),
        pre
      )
    )
  }

  protected statsBand(cfg: StatsBandCfg): HTMLElement {
    return h(
      'div',
      { class: 'stats-band' },
      ...cfg.items.map((s, i) => h('div', { class: 'stats-band__item reveal', style: { transitionDelay: `${i * 90}ms` } }, h('strong', null, s.value), h('span', null, s.label)))
    )
  }

  protected ruleList(cfg: RuleListCfg): HTMLElement {
    return h(
      'div',
      { class: 'section-light' },
      h('div', { class: 'section-head reveal' }, h('span', { class: 'kicker' }, cfg.kicker), h('h2', null, cfg.title)),
      h(
        'div',
        { class: 'rules' },
        ...cfg.rules.map((r, i) =>
          h(
            'div',
            { class: 'rule reveal', style: { transitionDelay: `${i * 70}ms` } },
            h('span', { class: 'rule__num' }, String(i + 1).padStart(2, '0')),
            h('div', null, h('h3', null, r.title), h('p', null, r.body))
          )
        )
      )
    )
  }

  protected repoGrid(cfg: RepoGridCfg): HTMLElement {
    return h(
      'div',
      { class: 'section-light' },
      h(
        'div',
        { class: 'section-head reveal' },
        h('span', { class: 'kicker' }, cfg.kicker),
        h('h2', null, cfg.title),
        cfg.lead ? h('p', null, cfg.lead) : null
      ),
      h(
        'div',
        { class: 'repo-grid' },
        ...cfg.repos.map((r, i) => {
          const clone = `git clone ${r.url}.git`
          const cloneCode = h('code', null, clone)
          return h(
            'article',
            { class: `repo-card repo-card--${r.tone} reveal`, style: { transitionDelay: `${i * 70}ms` } },
            h(
              'div',
              { class: 'repo-card__head' },
              h('span', { class: 'repo-card__icon' }, icon('github', 20)),
              h(
                'div',
                { class: 'repo-card__id' },
                h('h3', null, h('a', { href: r.url, target: '_blank', rel: 'noopener noreferrer' }, r.name)),
                h('code', { class: 'repo-card__path' }, r.path)
              ),
              h('span', { class: 'repo-card__lang' }, r.lang)
            ),
            h('p', { class: 'repo-card__desc' }, r.desc),
            h(
              'div',
              { class: 'repo-card__clone' },
              cloneCode,
              h(
                'button',
                {
                  class: 'repo-card__copy',
                  'aria-label': `复制 ${r.name} 的 clone 命令`,
                  title: '复制 clone 命令',
                  onClick: () => {
                    if (navigator.clipboard?.writeText) {
                      navigator.clipboard.writeText(clone).then(
                        () => toast(`${r.name} 的 clone 命令已复制`, 'success'),
                        () => toast('复制失败，请手动选择复制', 'danger')
                      )
                    } else {
                      const range = document.createRange()
                      range.selectNodeContents(cloneCode)
                      const sel = window.getSelection()
                      sel?.removeAllRanges()
                      sel?.addRange(range)
                      toast('已选中 clone 命令，请手动复制', 'info')
                    }
                  },
                },
                icon('copy', 14)
              )
            ),
            h('a', { class: 'repo-card__go', href: r.url, target: '_blank', rel: 'noopener noreferrer' }, '查看源码', icon('external', 13))
          )
        })
      )
    )
  }

  protected ctaPanel(cfg: CtaCfg): HTMLElement {
    return h(
      'div',
      { class: 'cta-panel reveal' },
      h('div', null, h('h2', null, cfg.title), h('p', null, cfg.lead)),
      h('button', { class: 'btn btn--ink btn--lg', onClick: () => { location.hash = cfg.action.route } }, cfg.action.label, icon('arrow-right', 16))
    )
  }
}