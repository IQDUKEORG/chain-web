type Child = Node | string | number | null | undefined | false

export function h(
  tag: string,
  attrs?: Record<string, unknown> | null,
  ...children: Child[]
): HTMLElement {
  const el = document.createElement(tag)
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue
      if (k === 'class') el.className = String(v)
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v as Partial<CSSStyleDeclaration>)
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v as EventListener)
      else if (k === 'value') (el as HTMLInputElement).value = String(v)
      else if (k === 'checked') (el as HTMLInputElement).checked = Boolean(v)
      else if (k === 'disabled') (el as HTMLButtonElement).disabled = Boolean(v)
      else el.setAttribute(k, v === true ? '' : String(v))
    }
  }
  for (const c of children) {
    if (c == null || c === false) continue
    el.append(typeof c === 'object' ? c : document.createTextNode(String(c)))
  }
  return el
}

const ICON_PATHS: Record<string, string> = {
  chain: 'M9.5 14.5 14.5 9.5 M8.5 11.5 6 14a3.54 3.54 0 0 0 5 5l2.5-2.5 M15.5 12.5 18 10a3.54 3.54 0 0 0-5-5l-2.5 2.5',
  dashboard: 'M4 4h7v7H4z M13 4h7v4h-7z M13 12h7v8h-7z M4 15h7v5H4z',
  users: 'M16 19v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 17.5V19 M10 10.5a3.25 3.25 0 1 0 0-6.5 3.25 3.25 0 0 0 0 6.5 M17 5a3 3 0 0 1 0 6 M20 19v-1.5a3.5 3.5 0 0 0-2.5-3.35',
  book: 'M5 4h9a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z M17 20a3 3 0 0 0 3-3V6 M8 8h6 M8 12h6',
  tree: 'M9 3h6v5H9z M3 16h6v5H3z M15 16h6v5h-6z M12 8v4 M6 16v-2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z M15.5 15.5 20 20',
  plus: 'M12 5v14 M5 12h14',
  edit: 'M4 20h4L19 9a2.5 2.5 0 0 0-3.5-3.5L4.5 16.5z M13.5 7.5l3 3',
  trash: 'M4 7h16 M9 7V5h6v2 M6 7l1 13h10l1-13 M10 11v6 M14 11v6',
  eye: 'M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  x: 'M6 6l12 12 M18 6 6 18',
  check: 'M5 13l4 4L19 7',
  'chevron-down': 'M6 9l6 6 6-6',
  'chevron-right': 'M9 6l6 6-6 6',
  'chevron-left': 'M15 6l-6 6 6 6',
  menu: 'M4 7h16 M4 12h16 M4 17h16',
  'arrow-right': 'M4 12h15 M13 6l6 6-6 6',
  refresh: 'M20 12a8 8 0 1 1-2.34-5.66 M20 4v4h-4',
  bell: 'M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6 M10 19a2 2 0 0 0 4 0',
  layers: 'M12 3 3 8l9 5 9-5z M3 12.5l9 5 9-5 M3 17l9 5 9-5',
  code: 'M8 7l-5 5 5 5 M16 7l5 5-5 5 M13 4l-2 16',
  grid: 'M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z',
  home: 'M4 11 12 4l8 7 M6 10v10h12V10 M10 20v-6h4v6',
  filter: 'M4 5h16l-6 7v6l-4 2v-8z',
  sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z M18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2',
  shield: 'M12 3l8 3v6c0 5-3.5 7.5-8 9-4.5-1.5-8-4-8-9V6z M9 12l2 2 4-4',
  box: 'M3 8l9-5 9 5v8l-9 5-9-5z M3 8l9 5 9-5 M12 13v8',
  mail: 'M3 6h18v12H3z M3 7l9 6 9-6',
  calendar: 'M4 6h16v15H4z M4 10h16 M8 3v4 M16 3v4',
  folder: 'M3 6h6l2 2h10v11H3z',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M19.4 13a7.6 7.6 0 0 0 .1-1 7.6 7.6 0 0 0-.1-1l2.1-1.6-2-3.5-2.5 1a7.7 7.7 0 0 0-1.7-1L14.9 3H9.1l-.4 2.9a7.7 7.7 0 0 0-1.7 1l-2.5-1-2 3.5L4.6 11a7.6 7.6 0 0 0-.1 1 7.6 7.6 0 0 0 .1 1l-2.1 1.6 2 3.5 2.5-1a7.7 7.7 0 0 0 1.7 1l.4 2.9h5.8l.4-2.9a7.7 7.7 0 0 0 1.7-1l2.5 1 2-3.5z',
  dot: 'M12 12h.01',
  palette: 'M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2-.6-1.2.2-2.5 1.5-2.5H17a4 4 0 0 0 4-4c0-5-4-9.5-9-9.5z M7.5 11.5h.01 M10.5 7.5h.01 M14.5 7.5h.01 M17 11h.01',
  lock: 'M6 11h12v9H6z M9 11V8a3 3 0 0 1 6 0v3 M12 15v2',
  'eye-off': 'M3 3l18 18 M10.6 5.1A11 11 0 0 1 12 5c6.5 0 10 7 10 7a17.8 17.8 0 0 1-3.2 4.2 M6.6 6.6A16.9 16.9 0 0 0 2 12s3.5 7 10 7a10 10 0 0 0 4.4-1 M9.9 9.9a3 3 0 0 0 4.2 4.2',
  logout: 'M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4 M15 8l4 4-4 4 M9 12h10',
  alert: 'M12 3 2 20h20z M12 9v5 M12 17h.01',
  github: 'M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22',
  external: 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6 M15 3h6v6 M10 14 21 3',
  copy: 'M9 9h11v11H9z M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1',
}

export const ICON_NAMES: readonly string[] = Object.keys(ICON_PATHS)

export function icon(name: string, size = 16): SVGElement {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('width', String(size))
  svg.setAttribute('height', String(size))
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '1.8')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  svg.setAttribute('aria-hidden', 'true')
  const p = document.createElementNS(ns, 'path')
  p.setAttribute('d', ICON_PATHS[name] ?? ICON_PATHS.dot)
  svg.append(p)
  return svg
}

export function clear(el: HTMLElement): void {
  el.replaceChildren()
}