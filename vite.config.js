import {defineConfig} from 'vite'
import {renameSync} from 'node:fs'

// Pages serves the repository root. Keep the editable Vite document separate
// from the production index and let development use the source document.
export default defineConfig({
  build: {rollupOptions: {input: 'game.html'}},
  plugins: [{
    name: 'ropatu-entry',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url === '/' || req.url === '/index.html') req.url = '/game.html'
        next()
      })
    },
    writeBundle(options) {
      renameSync(options.dir + '/game.html', options.dir + '/index.html')
    }
  }]
})
