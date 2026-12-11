// Pushes a connector payload (Sandcastle / vidIQ data) into the portal's /api/ingest.
//   node scripts/push-feed.mjs <payload.json> [site-url]
// Reads the key from the INGEST_SECRET environment variable. It is never stored in the repo.
import { readFileSync } from 'node:fs'

const [file, site = 'https://content-system-six.vercel.app'] = process.argv.slice(2)
const key = process.env.INGEST_SECRET
if (!file || !key) {
  console.error('Usage: INGEST_SECRET=... node scripts/push-feed.mjs <payload.json> [site-url]')
  process.exit(1)
}
const res = await fetch(`${site}/api/ingest`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'x-ingest-key': key },
  body: readFileSync(file, 'utf8'),
})
console.log(res.status, await res.text())
process.exit(res.ok ? 0 : 1)
