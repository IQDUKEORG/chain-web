// 从编译后的 themes.js 生成 dist/css/themes.css：调色板唯一来源是 TS 主题配置。
import { writeFileSync, mkdirSync } from 'node:fs'
import { BUILTIN_THEMES, TOKEN_KEYS } from '../dist/js/core/themes.js'

const block = (selector, theme) => {
  const decls = TOKEN_KEYS.map((k) => `  ${k}: ${theme.tokens[k]};`).join('\n')
  return `${selector} {\n${decls}\n  color-scheme: ${theme.scheme};\n}\n`
}

// :root 兜底 = 首个内置主题，保证 JS 启动前首屏即有完整 token
let css = '/* 由 tools/build-themes.mjs 生成，勿手改；调色板见 src/core/themes.ts */\n'
css += block(':root', BUILTIN_THEMES[0])
for (const t of BUILTIN_THEMES) css += block(`[data-theme="${t.key}"]`, t)

mkdirSync('dist/css', { recursive: true })
writeFileSync('dist/css/themes.css', css)
console.log(`themes.css: ${BUILTIN_THEMES.length} themes × ${TOKEN_KEYS.length} tokens`)