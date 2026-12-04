// 🖼️ Fotos de la página (portada y sección "Nuestra esencia"), alojadas en tu propio servidor.
// Pon en /fotos: portada.jpg, seda.jpg y frasco.jpg  →  ejecuta `npm run images:marca`
// Genera AVIF + WebP en 480/800/1200/1600 px dentro de public/img/brand/ (sin recortar).
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const IN = path.resolve('fotos')
const OUT = path.resolve('public/img/brand')
const FILES = { portada: 'hero', seda: 'silk', frasco: 'glass' }
const WIDTHS = [480, 800, 1200, 1600]
fs.mkdirSync(OUT, { recursive: true })

for (const [src, name] of Object.entries(FILES)) {
  const file = fs.readdirSync(IN).find((f) => f.toLowerCase().startsWith(src + '.'))
  if (!file) { console.log(`⚠️  Falta fotos/${src}.jpg`); continue }
  const img = sharp(path.join(IN, file)).rotate()
  for (const w of WIDTHS) {
    const pipe = img.clone().resize({ width: w, withoutEnlargement: true })
    await pipe.clone().webp({ quality: 74, effort: 5 }).toFile(path.join(OUT, `${name}-${w}.webp`))
    await pipe.clone().avif({ quality: 50, effort: 4 }).toFile(path.join(OUT, `${name}-${w}.avif`))
  }
  console.log(`✔ ${file} → img/brand/${name}`)
}
