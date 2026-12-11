// Two-account isolation test against a running dev server.
//   LOCAL_ACCOUNTS_DIR=<dir> AUTH_SECRET=<secret> node scripts/test-isolation.mjs [http://localhost:3100]
// Uses synthetic accounts only (written to LOCAL_ACCOUNTS_DIR, which must be the server's own LOCAL_ACCOUNTS_DIR).
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

const BASE = process.argv[2] || 'http://localhost:3100'
const DIR = process.env.LOCAL_ACCOUNTS_DIR, SECRET = process.env.AUTH_SECRET
if (!DIR || !SECRET) { console.error('Set LOCAL_ACCOUNTS_DIR and AUTH_SECRET'); process.exit(2) }

const idFor = e => crypto.createHash('sha256').update(e).digest('hex').slice(0, 16)
const cookie = uid => { const p = `${uid}.${Math.floor(Date.now() / 1000) + 3600}`; return `cos_user=${p}.${crypto.createHmac('sha256', SECRET).update(p).digest('hex')}` }
function mk(email, plan, status = 'active') {
  const a = { id: idFor(email), email, name: 'Test', status, plan, requestedPlan: plan, paidUntil: new Date(Date.now() + 864e5 * 20).toISOString(), payments: [], profiles: [], createdAt: new Date().toISOString() }
  fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(path.join(DIR, `${a.id}.json`), JSON.stringify(a)); return a
}
const A = mk(`iso-a-${Date.now()}@example.test`, 'standard'), B = mk(`iso-b-${Date.now()}@example.test`, 'premium')
const lapsed = mk(`iso-c-${Date.now()}@example.test`, 'standard', 'suspended')
const call = (who, method, url, body) => fetch(BASE + url, { method, headers: { 'content-type': 'application/json', ...(who ? { cookie: typeof who === 'string' ? who : cookie(who.id) } : {}) }, body: body ? JSON.stringify(body) : undefined, redirect: 'manual' })

let fails = 0
const check = (name, ok, extra = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`); if (!ok) fails++ }

const mkA = await (await call(A, 'POST', '/api/account/profiles', { name: 'Alpha Studio', handle: '@alpha.studio', categories: ['Tips', 'Vlog'], theme: 'teal' })).json()
const pa = mkA.profile?.id
check('A creates a profile with u-<account>-slug id', mkA.ok && pa === `u-${A.id}-alpha-studio`, pa)
check('categories kept', JSON.stringify(mkA.profile?.categories) === '["Tips","Vlog"]')
check('generic shooting questions by default', mkA.profile?.questions?.length === 6)
const mkB = await (await call(B, 'POST', '/api/account/profiles', { name: 'Alpha Studio' })).json()
const pb = mkB.profile?.id
check('B gets a different id for the same name', mkB.ok && pb !== pa && pb === `u-${B.id}-alpha-studio`, pb)

// ownership of data routes
for (const [label, method, url] of [
  ['state GET', 'GET', `/api/state?profile=${pa}`], ['state PUT', 'PUT', `/api/state?profile=${pa}`],
  ['feed GET', 'GET', `/api/feed?profile=${pa}`], ['sync GET', 'GET', `/api/sync?profile=${pa}`], ['sync POST', 'POST', `/api/sync?profile=${pa}`],
]) {
  const rb = await call(B, method, url, method === 'PUT' ? { x: 1 } : undefined)
  check(`B denied on A's profile: ${label}`, rb.status === 403, `status ${rb.status}`)
  const ra = await call(A, method, url, method === 'PUT' ? { x: 1 } : undefined)
  check(`A allowed on own profile: ${label}`, ra.status !== 403 && ra.status !== 401, `status ${ra.status}`)
}
for (const url of [`/api/state?profile=oyyenasir`, `/api/feed?profile=oyyenasir`, `/api/sync?profile=faasle`, `/api/state?profile=demo`, '/api/state']) {
  const r = await call(A, 'GET', url)
  check(`member denied on built-in/legacy: ${url}`, r.status === 403 || r.status === 401, `status ${r.status}`)
}
check('anonymous denied', (await call(null, 'GET', `/api/state?profile=${pa}`)).status === 401 || (await call(null, 'GET', `/api/state?profile=${pa}`)).status === 401)
check('suspended account denied on its own id', (await call(lapsed, 'GET', `/api/state?profile=${pa}`)).status >= 401)

// edit / delete ownership
const put = await call(B, 'PUT', `/api/account/profiles?id=${pa}`, { name: 'Hijack' })
check("B cannot edit A's profile", put.status === 404, `status ${put.status}`)
const del = await call(B, 'DELETE', `/api/account/profiles?id=${pa}`)
check("B cannot delete A's profile", del.status === 404, `status ${del.status}`)
const listA = await (await call(A, 'GET', '/api/account/profiles')).json()
check("A's profile unchanged after B's attempts", listA.profiles?.length === 1 && listA.profiles[0].name === 'Alpha Studio')
const listB = await (await call(B, 'GET', '/api/account/profiles')).json()
check("B's list contains only B's profile", listB.profiles?.length === 1 && listB.profiles[0].id === pb)

// edit by owner
const ed = await (await call(A, 'PUT', `/api/account/profiles?id=${pa}`, { name: 'Alpha Pro', handle: 'alpha.pro', tagline: 'hi', questions: [{ q: 'Where?' }], categories: ['One'] })).json()
check('A edits own profile (id stable, colours kept)', ed.ok && ed.profile.id === pa && ed.profile.name === 'Alpha Pro' && ed.profile.palette.primary === mkA.profile.palette.primary && ed.profile.questions.length === 1)

// validation
check('reserved built-in handle refused', (await call(A, 'POST', '/api/account/profiles', { name: 'Thief', handle: 'oyyenasir' })).status === 400)
check('duplicate handle within account refused', (await call(A, 'POST', '/api/account/profiles', { name: 'Again', handle: 'alpha.pro' })).status === 400)
check('name too short refused', (await call(A, 'POST', '/api/account/profiles', { name: 'x' })).status === 400)

// plan limits: Standard = 3
let last
for (const n of ['Two', 'Three', 'Four']) last = await call(A, 'POST', '/api/account/profiles', { name: `Prof ${n}` })
check('Standard capped at 3 profiles (4th refused)', last.status === 403, `status ${last.status}`)
let okB = 0
for (let i = 0; i < 9; i++) { const r = await call(B, 'POST', '/api/account/profiles', { name: `Prem ${i}` }); if (r.status === 200) okB++ }
check('Premium capped at 9 (had 1, 8 more accepted, rest refused)', okB === 8, `accepted ${okB}`)

// delete frees a slot
const d2 = await call(A, 'DELETE', `/api/account/profiles?id=${pa}`)
check('A deletes own profile', d2.status === 200)
check('slot freed', (await call(A, 'POST', '/api/account/profiles', { name: 'Fresh' })).status === 200)
// cleanup
for (const a of [A, B, lapsed]) fs.rmSync(path.join(DIR, `${a.id}.json`), { force: true })
console.log(fails ? `\n${fails} FAILED` : '\nAll isolation checks passed'); process.exit(fails ? 1 : 0)
