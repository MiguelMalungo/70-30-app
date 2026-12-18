import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    rules: {
      // motion: framer-motion is only used as <motion.div>, a JSX member the core rule does not count as a use
      'no-unused-vars': ['error', { varsIgnorePattern: '^(motion|[A-Z_])' }],
      // the three context files export their hook beside the provider (fast refresh reloads those files whole)
      'react-refresh/only-export-components': ['error', { allowConstantExport: true, allowExportNames: ['useAuth', 'useLang', 'useNotifications'] }],
    },
  },
  {
    // the build and test configs run in Node
    files: ['*.config.js'],
    languageOptions: { globals: globals.node },
  },
])
