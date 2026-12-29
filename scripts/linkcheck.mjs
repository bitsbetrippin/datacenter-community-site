// Link check for fact URLs. Reports status per URL; 403/429 from news sites are usually bot blocks, not dead links.
import { readFileSync } from 'node:fs'
const facts = JSON.parse(readFileSync(new URL('../src/content/facts.json', import.meta.url)))
const urls = [...new Set(facts.map(f => f.url))]
const results = []
async function check(url) {
  for (const method of ['HEAD', 'GET']) {
    try {
      const ctrl = new AbortController()
      const t = setTimeout(() => ctrl.abort(), 15000)
      const res = await fetch(url, { method, redirect: 'follow', signal: ctrl.signal, headers: { 'user-agent': 'Mozilla/5.0 (compatible; factcheck)' } })
      clearTimeout(t)
      if (res.ok) return { url, status: res.status, ok: true }
      if (method === 'GET') return { url, status: res.status, ok: false }
    } catch (e) {
      if (method === 'GET') return { url, status: 'ERR ' + (e.cause?.code || e.name), ok: false }
    }
  }
}
const queue = [...urls]
async function worker() { while (queue.length) { const u = queue.shift(); results.push(await check(u)) } }
await Promise.all(Array.from({ length: 8 }, worker))
const bad = results.filter(r => !r.ok)
console.log(`checked ${results.length} unique URLs, ok ${results.length - bad.length}, flagged ${bad.length}`)
for (const b of bad) console.log(b.status, b.url)
