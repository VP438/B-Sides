/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** Social previews need an absolute image URL; on Vercel, use the production domain. */
function absoluteOgImage(): Plugin {
  const host = process.env.SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`)
  return {
    name: 'absolute-og-image',
    transformIndexHtml: (html) => (host ? html.replaceAll('content="/og.png"', `content="${host}/og.png"`) : html),
  }
}

export default defineConfig({
  plugins: [react(), absoluteOgImage()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
    css: { modules: { classNameStrategy: 'non-scoped' } },
  },
})
