// https://nuxt.com/docs/api/configuration/nuxt-config
import tailwindcss from '@tailwindcss/vite'

// Where the FastAPI backend runs. The browser only ever talks to Nuxt;
// Nuxt forwards /api/** to this address, so there are no CORS issues.
const apiOrigin = process.env.NUXT_API_ORIGIN || 'http://127.0.0.1:8000'
const isProduction = process.env.NODE_ENV === 'production'

const FONTS_CSS = 'https://fonts.googleapis.com'
const FONTS_FILES = 'https://fonts.gstatic.com'

/**
 * What the browser may load and run. Scripts and data come only from this
 * site; styles allow inline (KaTeX and Vue write style attributes) plus the
 * font stylesheet. Nuxt's hydration script is inline, so scripts need
 * 'unsafe-inline' too; every other source (eval, other hosts, plugins) is out.
 * Production only: Vite's dev server injects scripts the policy would block.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  `style-src 'self' 'unsafe-inline' ${FONTS_CSS}`,
  `font-src 'self' ${FONTS_FILES} data:`,
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ')

const securityHeaders: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  ...(isProduction ? { 'Content-Security-Policy': CSP, 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains' } : {}),
}

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  css: ['katex/dist/katex.min.css', '~/assets/css/main.css'],

  vite: {
    plugins: [tailwindcss()],
  },

  routeRules: {
    '/**': { headers: securityHeaders },
    '/api/**': { proxy: `${apiOrigin}/api/**` },
    // The owner's page: never indexed, never cached by a shared cache.
    '/compose': { headers: { ...securityHeaders, 'X-Robots-Tag': 'noindex', 'Cache-Control': 'no-store' } },
  },

  app: {
    // GSAP owns the hub ↔ space motion; Nuxt's page transitions would fight it.
    pageTransition: false,
    layoutTransition: false,
    head: {
      title: 'First Principles',
      htmlAttrs: { lang: 'en' },
      meta: [
        { name: 'description', content: 'A gallery of statistics, understood from the ground up.' },
        { name: 'theme-color', content: '#ffffff' },
      ],
      link: [
        { rel: 'preconnect', href: FONTS_CSS },
        { rel: 'preconnect', href: FONTS_FILES, crossorigin: '' },
        {
          rel: 'stylesheet',
          href: `${FONTS_CSS}/css2?family=Inter:opsz,wght@14..32,400..700&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400&display=swap`,
        },
      ],
    },
  },
})
