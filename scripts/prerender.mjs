// Genera un HTML estático por cada URL (SEO real: Google ve el contenido completo), sitemap y robots.
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const dist = path.resolve('dist')
const { render, staticPaths } = await import(pathToFileURL(path.resolve('dist-server/entry-server.js')).href)
const { SITE } = await import('./site.mjs')
const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')

// Precarga de las fuentes que se ven de entrada (evita que el texto cambie de tamaño al cargar)
const assets = fs.readdirSync(path.join(dist, 'assets'))
const FONTS = ['cormorant-garamond-latin-400-normal', 'cormorant-garamond-latin-400-italic', 'jost-latin-400-normal', 'jost-latin-300-normal']
const fontPreload = FONTS.map((n) => assets.find((f) => f.startsWith(n) && f.endsWith('.woff2')))
  .filter(Boolean)
  .map((f) => `<link rel="preload" as="font" type="font/woff2" href="/assets/${f}" crossorigin />`)
  .join('\n    ')

// Precarga de la foto de portada propia (solo en el inicio), si existe en public/img/brand
const HERO = fs.existsSync(path.join(dist, 'img/brand/hero-480.avif'))
  ? `<link rel="preload" as="image" type="image/avif" fetchpriority="high" imagesrcset="${[480, 800, 1200, 1600].map((w) => `/img/brand/hero-${w}.avif ${w}w`).join(', ')}" imagesizes="100vw" />`
  : ''

const write = (url, file) => {
  const { html, head } = render(url)
  const extra = fontPreload + (url === '/' && HERO ? `\n    ${HERO}` : '')
  const out = template.replace('<!--app-head-->', `${head}\n    ${extra}`).replace('<!--app-html-->', html)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, out)
}

const paths = staticPaths()
for (const url of paths) write(url, path.join(dist, url === '/' ? 'index.html' : `${url}/index.html`))
write('/404', path.join(dist, '404.html'))

const today = new Date().toISOString().slice(0, 10)
fs.writeFileSync(
  path.join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths
    .map((u) => `  <url><loc>${SITE.url}${u === '/' ? '/' : u}</loc><lastmod>${today}</lastmod><priority>${u === '/' ? '1.0' : u.startsWith('/perfume/') ? '0.8' : '0.9'}</priority></url>`)
    .join('\n')}\n</urlset>\n`,
)
fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE.url}/sitemap.xml\n`)
fs.rmSync('dist-server', { recursive: true, force: true })
console.log(`✔ Pre-renderizadas ${paths.length} páginas + 404, sitemap.xml y robots.txt`)
