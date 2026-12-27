import path from 'path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

/** The two font files the first screen needs, fetched before the CSS asks for them. */
const FIRST_FONTS = [/fraunces-latin-opsz-normal-[\w-]+\.woff2$/, /manrope-latin-wght-normal-[\w-]+\.woff2$/]

function preloadFonts(): Plugin {
  return {
    name: 'nurture:preload-fonts',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler: (_, { bundle = {} }) =>
        FIRST_FONTS.map((font) => {
          const file = Object.keys(bundle).find((name) => font.test(name))
          // Fail the build instead of quietly losing the preload when a file is renamed.
          if (!file) throw new Error(`No font matches ${font}`)
          return {
            tag: 'link',
            attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `/${file}`, crossorigin: true },
            injectTo: 'head' as const,
          }
        }),
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    preloadFonts(),
    VitePWA({
      registerType: 'autoUpdate',
      // Registered in src/lib/offline.ts, so an update never reloads the page mid check-in.
      injectRegister: null,
      // public/manifest.json is the manifest.
      manifest: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,json,mp3}', 'assets/*-latin-{opsz,wght}-*.woff2', 'assets/grain-*.png', 'icons/*.png'],
        navigateFallback: '/index.html',
        // Check-ins are never cached: replies always come from the network.
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
