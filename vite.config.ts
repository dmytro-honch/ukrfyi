import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { sitePlugin } from './build/site-plugin.ts'

export default defineConfig(({ isPreview }) => ({
  plugins: [react(), sitePlugin()],
  // Like GitHub Pages, the preview serves only files that exist.
  appType: isPreview ? 'mpa' : 'spa',
}))
