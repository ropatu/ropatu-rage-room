import {cpSync, readdirSync} from 'node:fs'

// Publish only the Vite output files, keeping the original source in game.html.
for (const file of readdirSync('dist')) {
  cpSync('dist/' + file, file, {recursive: true})
}
