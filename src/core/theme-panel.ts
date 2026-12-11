import { h, icon } from './dom.js'
import { confirmDialog, openDrawer, toast } from './ui.js'
import { Theme } from './themes.js'
import {
  applyTheme,
  currentThemeKey,
  exportTheme,
  importTheme,
  isBuiltin,
  listThemes,
  registerTheme,
  removeTheme,
  saveCustomTheme,
  unregisterTheme,
} from './theme.js'

const DRAFT_KEY = 'draft-preview'

// 编辑器只暴露核心色；复合渐变 / 氛围背景随主色派生，其余 token 走 JSON 全量编辑
const EDITABLE: { token: string; label: string }[] = [
  { token: '--paper', label: '页面底色' },
  { token: '--surface', label: '卡片底色' },
  { token: '--ink', label: '正文文字' },
  { token: '--ink-soft', label: '次级文字' },
  { token: '--line', label: '边框线' },
  { token: '--amber', label: '主强调色' },
  { token: '--amber-deep', label: '强调深色' },
  { token: '--ember', label: '次强调色' },
  { token: '--teal', label: '辅助色' },
  { token: '--petrol-900', label: '深色区背景' },
  { token: '--petrol-950', label: '最深背景' },
]

function rgba(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

function deriveComposites(tokens: Record<string, string>): void {
  const amber = tokens['--amber']
  const ember = tokens['--ember']
  const teal = tokens['--teal']
  const paper = tokens['--paper']
  const surface = tokens['--surface']
  tokens['--grad-molten'] = `linear-gradient(135deg, ${amber} 0%, ${ember} 100%)`
  tokens['--grad-petrol'] = `linear-gradient(160deg, ${tokens['--petrol-900']} 0%, ${tokens['--petrol-950']} 70%)`
  tokens['--hero-title-grad'] = `linear-gradient(100deg, ${amber} 10%, ${ember} 55%, ${amber} 95%)`
  tokens['--stats-num-grad'] = `linear-gradient(120deg, ${amber}, ${ember})`
  tokens['--content-bg'] = `radial-gradient(900px 340px at 108% -8%, ${rgba(amber, 0.09)}, transparent 62%), radial-gradient(700px 320px at -8% 110%, ${rgba(teal, 0.07)}, transparent 60%), ${paper}`
  tokens['--selection-bg'] = rgba(amber, 0.35)
  tokens['--ring-accent'] = rgba(amber, 0.18)
  tokens['--topbar-bg'] = rgba(surface, 0.88)
}

function swatches(t: Theme): HTMLElement {
  return h(
    'span',
    { class: 'theme-card__swatches', 'aria-hidden': 'true' },
    ...['--amber', '--ember', '--teal', '--paper', '--petrol-900'].map((k) =>
      h('i', { style: { background: t.tokens[k] } })
    )
  )
}

/** 主题面板：主题库即点即换 + 核心色实时定制 + JSON 导入导出。框架层组件，管理顶栏与门户导航共用。 */
export function openThemePanel(): void {
  const body = h('div', { class: 'theme-panel' })
  const footHost = h('div', { class: 'drawer__actions' })
  const drawer = openDrawer({
    title: '主题设置',
    subtitle: '内置主题即点即换；自定义主题保存在本机浏览器（localStorage）',
    body,
    footer: footHost,
    width: 520,
  })
  const originalClose = drawer.close.bind(drawer)
  let editing = false

  function cleanupDraft(): void {
    unregisterTheme(DRAFT_KEY)
    if (document.documentElement.getAttribute('data-theme') === DRAFT_KEY) {
      document.documentElement.setAttribute('data-theme', currentThemeKey())
    }
  }

  drawer.close = () => {
    if (editing) cleanupDraft()
    originalClose()
  }

  function renderGallery(): void {
    editing = false
    footHost.replaceChildren(h('button', { class: 'btn btn--ghost', onClick: () => drawer.close() }, '关闭'))
    const active = currentThemeKey()
    const cards = listThemes().map((t) => {
      const card = h(
        'div',
        {
          class: `theme-card${t.key === active ? ' is-active' : ''}`,
          role: 'button',
          tabindex: 0,
          onClick: () => {
            applyTheme(t.key)
            renderGallery()
          },
        },
        swatches(t),
        h(
          'div',
          { class: 'theme-card__body' },
          h('strong', null, t.name, t.key === active ? h('span', { class: 'theme-card__now' }, '使用中') : null),
          h('p', null, t.description)
        ),
        h(
          'div',
          { class: 'theme-card__actions' },
          h(
            'button',
            {
              class: 'btn btn--ghost btn--sm',
              onClick: (e: Event) => {
                e.stopPropagation()
                openEditor(t)
              },
            },
            icon('palette', 13),
            '定制'
          ),
          !isBuiltin(t.key)
            ? h(
                'button',
                {
                  class: 'btn btn--danger-ghost btn--sm',
                  'aria-label': `删除主题 ${t.name}`,
                  onClick: async (e: Event) => {
                    e.stopPropagation()
                    const ok = await confirmDialog({ title: '删除自定义主题', message: `确定删除「${t.name}」？删除后可在提示中撤销。`, confirmLabel: '删除' })
                    if (!ok) return
                    const snapshot = t
                    removeTheme(t.key)
                    renderGallery()
                    toast(`已删除主题「${t.name}」`, 'warning', {
                      label: '撤销',
                      onClick: () => {
                        saveCustomTheme(snapshot)
                        renderGallery()
                      },
                    })
                  },
                },
                icon('trash', 13)
              )
            : null
        )
      )
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          applyTheme(t.key)
          renderGallery()
        }
      })
      return card
    })

    const exportArea = h('textarea', { class: 'input theme-json', readonly: true, rows: 6, 'aria-label': '当前主题 JSON' }) as HTMLTextAreaElement
    const importArea = h('textarea', { class: 'input theme-json', rows: 5, placeholder: '粘贴主题 JSON（含 key / name / scheme / tokens 全量字段）', 'aria-label': '导入主题 JSON' }) as HTMLTextAreaElement

    body.replaceChildren(
      h('h4', { class: 'theme-section-title' }, '主题库'),
      h('div', { class: 'theme-gallery' }, ...cards),
      h('h4', { class: 'theme-section-title' }, '导出当前主题'),
      h(
        'div',
        { class: 'theme-json__row' },
        h(
          'button',
          {
            class: 'btn btn--ghost btn--sm',
            onClick: () => {
              exportArea.value = exportTheme(currentThemeKey())
              exportArea.select()
              if (navigator.clipboard?.writeText) {
                navigator.clipboard.writeText(exportArea.value).then(
                  () => toast('主题 JSON 已复制到剪贴板', 'success'),
                  () => toast('已生成并选中 JSON，请手动复制', 'info')
                )
              } else {
                toast('已生成并选中 JSON，请手动复制', 'info')
              }
            },
          },
          icon('code', 13),
          '生成并复制'
        )
      ),
      exportArea,
      h('h4', { class: 'theme-section-title' }, '导入主题'),
      importArea,
      h(
        'div',
        { class: 'theme-json__row' },
        h(
          'button',
          {
            class: 'btn btn--primary btn--sm',
            onClick: () => {
              try {
                const t = importTheme(importArea.value)
                applyTheme(t.key)
                importArea.value = ''
                renderGallery()
                toast(`已导入并启用主题「${t.name}」`, 'success')
              } catch (err) {
                toast((err as Error).message, 'danger')
              }
            },
          },
          icon('plus', 13),
          '导入并启用'
        )
      )
    )
  }

  function openEditor(base: Theme): void {
    editing = true
    const draft: Theme = {
      key: DRAFT_KEY,
      name: `${base.name}·自定义`,
      description: `基于「${base.name}」定制`,
      scheme: base.scheme,
      tokens: { ...base.tokens },
    }
    const nameInput = h('input', { class: 'input', type: 'text', value: draft.name, 'aria-label': '主题名称' }) as HTMLInputElement
    nameInput.addEventListener('input', () => {
      draft.name = nameInput.value
    })

    const preview = (): void => {
      deriveComposites(draft.tokens)
      registerTheme(draft)
      document.documentElement.setAttribute('data-theme', DRAFT_KEY)
    }

    const rows = EDITABLE.map(({ token, label }) => {
      const color = h('input', { type: 'color', value: draft.tokens[token], 'aria-label': label }) as HTMLInputElement
      const hex = h('code', { class: 'theme-editor__hex' }, draft.tokens[token])
      color.addEventListener('input', () => {
        draft.tokens[token] = color.value
        hex.textContent = color.value
        preview()
      })
      return h('div', { class: 'theme-editor__row' }, h('label', null, label), color, hex)
    })

    const footer = h(
      'div',
      { class: 'drawer__actions' },
      h(
        'button',
        {
          class: 'btn btn--ghost',
          onClick: () => {
            cleanupDraft()
            renderGallery()
          },
        },
        '取消'
      ),
      h(
        'button',
        {
          class: 'btn btn--primary',
          onClick: () => {
            const name = nameInput.value.trim()
            if (!name) {
              toast('请填写主题名称', 'danger')
              nameInput.focus()
              return
            }
            const saved: Theme = {
              ...draft,
              key: `custom-${Date.now().toString(36)}`,
              name,
            }
            deriveComposites(saved.tokens)
            unregisterTheme(DRAFT_KEY)
            saveCustomTheme(saved)
            applyTheme(saved.key)
            editing = false
            renderGallery()
            toast(`已保存并启用主题「${name}」`, 'success')
          },
        },
        icon('check', 14),
        '保存主题'
      )
    )

    body.replaceChildren(
      h('h4', { class: 'theme-section-title' }, `基于「${base.name}」定制 · 改动即时预览`),
      h('div', { class: 'theme-editor__name' }, h('label', null, '主题名称'), nameInput),
      h('div', { class: 'theme-editor' }, ...rows),
      h('p', { class: 'theme-editor__hint' }, '渐变与氛围背景随主色自动派生；其余 token 可通过导出 JSON 全量编辑后再导入。')
    )
    footHost.replaceChildren(footer)
    preview()
  }

  renderGallery()
}