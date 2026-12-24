import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { createHash } from 'node:crypto'
import { readFileSync } from 'fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { appBase } from './scripts/app-base.mjs'

const pkg = JSON.parse(readFileSync('./package.json', 'utf-8'));

// The photo reader's worker and core (mw-mr4xgrw.131), taken from the installed packages so that they move with them, and served by the app
// itself under tesseract/<id>/, never from tesseract.js's default CDN. The core is picked by the phone: SIMD, relaxed SIMD or neither.
const tesseractPackage = createRequire(import.meta.url).resolve('tesseract.js/package.json')
const corePackage = createRequire(tesseractPackage).resolve('tesseract.js-core/package.json')
const engineFiles = new Map([
  ['worker.min.js', join(dirname(tesseractPackage), 'dist', 'worker.min.js')],
  ...['', '-simd', '-relaxedsimd'].map((kind): [string, string] => {
    const name = `tesseract-core${kind}-lstm.wasm.js`
    return [name, join(dirname(corePackage), name)]
  }),
])
// The reader's version: the two packages and the language data. The service worker keeps a cache per version (src/ocr/engine-files.ts).
const engineId = createHash('sha256')
  .update([tesseractPackage, corePackage].map((path) => JSON.parse(readFileSync(path, 'utf-8')).version).join(' '))
  .update(readFileSync('./public/tessdata/eng.traineddata'))
  .digest('hex')
  .slice(0, 10)

function tesseractEngine(): Plugin {
  return {
    name: 'spellforge-tesseract-engine',
    generateBundle() {
      for (const [name, path] of engineFiles) this.emitFile({ type: 'asset', fileName: `tesseract/${engineId}/${name}`, source: readFileSync(path) })
    },
    // npm run dev has no dist/: the same URLs are answered from the packages.
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const asked = request.url?.split('?')[0] ?? ''
        const name = [...engineFiles.keys()].find((file) => asked.endsWith(`/tesseract/${engineId}/${file}`))
        if (!name) return next()
        response.setHeader('Content-Type', 'text/javascript')
        response.end(readFileSync(engineFiles.get(name)!))
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    tesseractEngine(),
    VitePWA({
      // 'prompt': a new build waits until a grown-up taps Update now (src/features/update).
      registerType: 'prompt',
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      // public/manifest.json is the app's own and index.html links it; the plugin writes none of its own.
      manifest: false,
      injectManifest: {
        // The app shell and everything the build emits for the themes and screens (scripts, styles, fonts, icons), plus the
        // manifest. Not the photo reader's 9 MB (tesseract/ and public/tessdata/): the worker keeps it when first used (src/ocr/engine-files.ts).
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}', 'manifest.json'],
        globIgnores: ['**/node_modules/**/*', 'tesseract/**'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      },
    }),
  ],
  // '/': the app is served at the root of kestrel.allmymind.org; SF_BASE names another path (scripts/app-base.mjs).
  base: appBase(process.env),
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __OCR_ENGINE_ID__: JSON.stringify(engineId),
  },
  resolve: {
    alias: {
      // scrypt-ts's Provider class extends Node's `events` (mw-yo97u.12): without this alias
      // Vite externalizes it to an empty module for the browser and that class declaration
      // throws the moment its chunk loads. See src/bsv/browser-events.ts.
      events: fileURLToPath(new URL('./src/bsv/browser-events.ts', import.meta.url)),
    },
  },
})
