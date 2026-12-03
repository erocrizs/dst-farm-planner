import { defineConfig } from 'vitest/config'
import aliases from './aliases.config.js'

export default defineConfig({
  resolve: {
    // Same aliases as the webpack build (see vue.config.js).
    alias: aliases.webpack
  },
  test: {
    include: ['tests/unit/**/*.spec.js']
  }
})
