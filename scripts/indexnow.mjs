// Pings IndexNow (Bing, Yandex and others; Bing feeds ChatGPT search) with
// every URL in the built sitemap, or only the URLs passed as arguments.
//   node scripts/indexnow.mjs                               (all of dist/sitemap.xml)
//   node scripts/indexnow.mjs https://raltech.dev/insights/ (just these)
// Run it after a deploy has landed. The key file is public/<KEY>.txt, so it is
// served at https://raltech.dev/<KEY>.txt.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const KEY = '7c3f9a2d4b6e48c1a05d93f2e8b1c764'
const HOST = 'raltech.dev'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
let urls = process.argv.slice(2)
if (!urls.length) {
  const xml = fs.readFileSync(path.join(root, 'dist', 'sitemap.xml'), 'utf8')
  urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
}
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList: urls }),
})
console.log(`indexnow: ${urls.length} URLs, HTTP ${res.status} ${res.statusText}`)
if (res.status >= 400) process.exit(1)
