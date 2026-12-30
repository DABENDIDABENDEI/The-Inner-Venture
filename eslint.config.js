// ESLint 設定：行數上限、import 分區、介面文字必須走語言檔。
// 規則說明見 docs/architecture.md。
import fs from 'node:fs'
import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import vue from 'eslint-plugin-vue'
import importX from 'eslint-plugin-import-x'
import vueI18n from '@intlify/eslint-plugin-vue-i18n'
import globals from 'globals'

const featureIds = fs
  .readdirSync('src/features', { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)

// 每個功能只能 import 自己的檔案，不能碰其他功能或外殼。
const featureZones = featureIds.map((id) => ({
  target: `./src/features/${id}`,
  from: ['./src/features', './src/shell'],
  except: [`./${id}`],
  message: '功能之間不准互相 import，請用事件、工具、提示詞片段或卡片連結（docs/architecture.md）。',
}))

const layerZones = [
  { target: './src/core', from: ['./src/shell', './src/features', './src/ui'], message: 'core 不能依賴外殼、功能或 UI。' },
  { target: './src/ui', from: ['./src/shell', './src/features'], message: 'ui 元件不能依賴外殼或功能。' },
  { target: './src/shell', from: './src/features', except: ['./registry.ts'], message: '外殼只透過 registry 認識功能。' },
]

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'coverage', 'scripts', '*.config.*'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...vue.configs['flat/recommended'],
  {
    files: ['**/*.vue'],
    languageOptions: { parserOptions: { parser: tseslint.parser } },
  },
  {
    // 貼到 Cloudflare Workers 的伺服器，和瀏覽器的 service worker（public/sw.js）：都是單獨一個檔案，不和 src 共用。
    files: ['server/**/*.js', 'public/sw.js'],
    languageOptions: { globals: { ...globals.serviceworker } },
  },
  {
    files: ['src/**/*.{ts,vue}'],
    languageOptions: { globals: { ...globals.browser } },
    plugins: { 'import-x': importX, '@intlify/vue-i18n': vueI18n },
    settings: {
      'import-x/resolver': { typescript: true, node: true },
      'vue-i18n': { localeDir: './src/**/locales/*.json', messageSyntaxVersion: '^11.0.0' },
    },
    rules: {
      'max-lines': ['error', { max: 300, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['error', { max: 50, skipBlankLines: true, skipComments: true }],
      'vue/max-lines-per-block': ['error', { template: 150, script: 150, style: 150, skipBlankLines: true }],
      'vue/no-undef-components': ['error', { ignorePatterns: ['RouterLink', 'RouterView'] }],
      'vue/multi-word-component-names': 'off',
      // 用解構拿掉不要的欄位（const { img, ...rest } = x）是常見寫法。
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true, argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      // TS 的選填 prop 本來就是 undefined，不需要預設值。
      'vue/require-default-prop': 'off',
      'vue/max-attributes-per-line': 'off',
      'vue/singleline-html-element-content-newline': 'off',
      'vue/html-self-closing': 'off',
      // 聊天氣泡用 pre-wrap，標籤內換行會變成多出來的空白。
      'vue/multiline-html-element-content-newline': 'off',
      'import-x/no-cycle': 'error',
      'import-x/no-restricted-paths': ['error', { zones: [...layerZones, ...featureZones] }],
      'no-restricted-imports': ['error', {
        patterns: [{
          regex: '^@/core/[^/]+/.+',
          message: '只能 import `@/core/<服務>`，不能直接 import 服務裡面的檔案。',
        }],
      }],
      '@intlify/vue-i18n/no-raw-text': ['error', {
        ignorePattern: '^[-—–−#:()&·/|%+.,·:0-9\\s×]+$',
      }],
    },
  },
  {
    // 例外：測試檔的 describe 區塊天生較長。
    files: ['**/__tests__/**', 'tests/**'],
    rules: { 'max-lines-per-function': 'off' },
  },
)
