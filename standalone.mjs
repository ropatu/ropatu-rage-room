import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {extname} from 'node:path'

// Package Vite's single entry for offline use with no HTTP requests.
const mime={'.jpg':'image/jpeg','.webp':'image/webp','.woff':'font/woff','.woff2':'font/woff2','.svg':'image/svg+xml','.hdr':'application/octet-stream'}
function data(path){
 return 'data:'+mime[extname(path)]+';base64,'+readFileSync('dist'+path).toString('base64')
}
const assets=Object.fromEntries(readdirSync('dist/maps').map(file=>['/maps/'+file,data('/maps/'+file)]))
const input=readFileSync('dist/index.html','utf8')
const js=input.match(/<script[^>]*src="([^"]+\.js)"/)[1]
const css=input.match(/<link[^>]*href="([^"]+\.css)"/)[1]
const code=readFileSync('dist'+js,'utf8').replaceAll(/<\/script/gi,'<\\/script')
const style=readFileSync('dist'+css,'utf8').replace(/\/assets\/[\w.-]+\.woff2?/g,data)
const html=input.replace(/<script[^>]*src="[^"]+\.js"[^>]*><\/script>/,'')
 .replace(/<link[^>]*href="[^"]+\.css"[^>]*>/,()=>'<style>'+style+'</style>')
 .replace(/\/[a-z]+\.svg/g,data)
 .replace('</body>',()=>'<script type="module">window.offlineAssets='+JSON.stringify(assets)+';\n'+code+'</script></body>')
const notices=readFileSync('dist/third-party.txt','utf8').replaceAll('&','&amp;').replaceAll('<','&lt;')
writeFileSync('Ropatu.html',html.replace('</body>',()=>'<template id="third-party">'+notices+'</template></body>'))
console.log('Offline copy ready in Ropatu.html')
