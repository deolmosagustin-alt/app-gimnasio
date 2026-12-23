import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

// El service worker (src/sw-plantilla.js) sale como /sw.js con la lista de
// los archivos de este armado, para guardarlos al instalarse y que la app
// abra sin señal. Los lectores de PDF y Excel quedan afuera (pesan y sólo se
// usan para importar): se guardan la primera vez que se usan.
function serviceWorker() {
  return {
    name: 'modusfit-sw',
    apply: 'build',
    generateBundle(_, bundle) {
      const archivos = Object.values(bundle)
        .map((f) => f.fileName)
        .filter((n) => n.startsWith('assets/') && !n.endsWith('.map') && !/^assets\/(pdf|xlsx|jszip)/.test(n))
        .map((n) => `/${n}`)
        .sort()
      const version = createHash('sha256').update(archivos.join('|')).digest('hex').slice(0, 12)
      const plantilla = readFileSync(new URL('./src/sw-plantilla.js', import.meta.url), 'utf8')
      const cabeza = `self.__ARCHIVOS__ = ${JSON.stringify(archivos)};\nself.__VERSION__ = "${version}";\n`
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: cabeza + plantilla })
    },
  }
}

// La letra de la app se precarga desde el HTML (18/12): si no, el navegador
// la descubre recién al dibujar Rutina, calcula la página con una letra de
// reemplazo y la vuelve a calcular entera cuando llega la real (1,2 s de
// disposición con el procesador 4 veces más lento). Con el aviso en el
// <head>, llega mientras se baja y se lee el JavaScript.
function precargarLetra() {
  return {
    name: 'modusfit-precargar-letra',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const letra = Object.keys(ctx.bundle || {}).find((n) => /mona-sans-latin-wdth-normal-.*\.woff2$/.test(n))
        if (!letra) return html
        return html.replace('</title>', `</title>
    <link rel="preload" href="/${letra}" as="font" type="font/woff2" crossorigin>`)
      },
    },
  }
}

export default defineConfig({
  plugins: [react(), serviceWorker(), precargarLetra()],
  // Las copias del repo de otros chats viven en .claude/worktrees: vigilarlas
  // trababa el arranque del servidor de pruebas, y `npm test` corría las suyas.
  server: { watch: { ignored: ['**/.claude/**', '**/.taste-skill/**', '**/android/**', '**/dist/**'] } },
  optimizeDeps: { entries: ['index.html'] },
  test: { dir: 'src', testTimeout: 20000 },
  build: {
    // Esto es lo que realmente silencia el error en Vercel
    chunkSizeWarningLimit: 2000,
    // Explícito: el armado de Vercel salía sin comprimir (4,2 MB de JS con
    // los comentarios adentro, y el CSS igual) mientras que el de la máquina
    // sale comprimido (2,2 MB). La app de Android baja ese archivo al abrir:
    // con esto pesa la mitad en cualquier entorno.
    minify: 'oxc',
    cssMinify: 'lightningcss',
    // Las librerías van en archivos propios: cambian poco, así que el
    // service worker y la caché del celular las guardan entre publicaciones.
    // Cada publicación vuelve a bajar sólo el código de la app (index).
    // Sólo van las que se cargan al abrir: las perezosas (pdf, xlsx, jszip,
    // qrcode, jsqr) siguen aparte y no se adelantan. motion queda con la app:
    // en un grupo propio arrastraba las animaciones que se cargan después
    // (animaciones.js) y sumaba 30 kB a la primera carga.
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            // La medición (src/medicion.js) va aparte: se baja recién después del
            // arranque y sólo con VITE_MEDICION_ACTIVA; adentro de firebase sumaba 47 KB al abrir.
            { name: 'firebase', test: /node_modules[\\/](@firebase[\\/](?!analytics|remote-config|installations)|firebase[\\/](?!analytics|remote-config))/ },
            { name: 'ui', test: /node_modules[\\/](lucide-react|@number-flow|number-flow|react-body-highlighter)[\\/]/ },
            { name: 'capacitor', test: /node_modules[\\/]@capacitor(-firebase)?[\\/](core|authentication|local-notifications)[\\/]/ },
          ],
        },
      },
    },
  }
})
