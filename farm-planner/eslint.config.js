// Lint catches likely bugs only. It deliberately has no formatting rules, so
// existing code does not need to be reformatted (docs/decisions/0007).
const js = require('@eslint/js')
const pluginVue = require('eslint-plugin-vue')
const globals = require('globals')

module.exports = [
  {
    ignores: ['dist/**', 'public/**']
  },
  js.configs.recommended,
  ...pluginVue.configs['flat/vue2-essential'],
  {
    files: ['src/**/*.{js,vue}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: globals.browser
    },
    rules: {
      // Existing components have one-word names (Tile, Plot, Tool, ...).
      'vue/multi-word-component-names': 'off',
      // The planner mutates the model objects passed as props. Reassigning a
      // prop itself is still an error.
      'vue/no-mutating-props': ['error', {shallowOnly: true}]
    }
  },
  {
    // Existing unused local, tolerated so that no app source has to change.
    // Delete this block when the variable is removed.
    files: ['src/components/StatusBar/Inspector.vue'],
    rules: {
      'no-unused-vars': ['error', {varsIgnorePattern: '^path$'}]
    }
  },
  {
    // Build configuration files run in Node.
    files: ['*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'commonjs',
      globals: globals.node
    }
  }
]
