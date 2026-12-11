import { list, del } from '@vercel/blob'
import { getAccount, listAccounts, isActive } from './accounts'
import { PROFILES, DEMO_PROFILE, DEMO_ID, accountPrefixOf, type ProfileDef } from './profiles'

// Server-side profile lookup. Built-in profiles come from code; member profiles live inside their
// owner's account document, so the owning account is derived from the id and read from storage.

/** Resolve any profile id (built-in, demo or member-created) on the server. */
export async function resolveProfile(id: string | null | undefined): Promise<ProfileDef | null> {
  if (!id) return null
  const built = PROFILES.find(p => p.id === id) ?? (id === DEMO_ID ? DEMO_PROFILE : null)
  if (built) return built
  const pre = accountPrefixOf(id)
  if (!pre) return null
  if (!pre.legacy) return (await getAccount(pre.account))?.profiles.find(p => p.id === id) ?? null
  // legacy ids carry only 8 hex of the account id: find the account by prefix
  const a = (await listAccounts()).find(x => x.id.startsWith(pre.account) && x.profiles.some(p => p.id === id))
  return a?.profiles.find(p => p.id === id) ?? null
}

/** Every profile id with data worth syncing: built-ins plus those of active member accounts. */
export async function allSyncableProfileIds(): Promise<string[]> {
  const ids = PROFILES.map(p => p.id)
  try {
    for (const a of await listAccounts()) if (isActive(a)) ids.push(...a.profiles.map(p => p.id))
  } catch { /* storage unavailable */ }
  return ids
}

/** Remove every blob a profile owns (workspace state + feed). Best effort. */
export async function purgeProfileData(id: string): Promise<void> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return
  try {
    const { blobs } = await list({ prefix: `app-state/p-${id}/` })
    await Promise.all(blobs.map(b => del(b.url).catch(() => {})))
  } catch { /* best effort */ }
}
