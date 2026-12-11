/**
 * How the media store opens its database.
 *
 * The database is named `dsh-aqua-media`, which is also the name the community
 * fork of this plugin uses — and that fork opens it at version 2. A version pinned
 * in this module turns the open into a `VersionError` the moment the other
 * plugin has run: writes stopped landing and existing pictures came back as
 * `null`, which the UI shows as "the import did nothing" and "my wallpaper went
 * black". The version cannot be a constant here, so these assertions pin the
 * absence of one.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const store = readFileSync(resolve(process.cwd(), 'src/client/wallpaper-store.ts'), 'utf8')

describe('the media database is opened at whatever version the origin has', () => {
  it('names no version of its own', () => {
    // A literal here is what broke against the other plugin's v2.
    expect(store).not.toMatch(/DB_VERSION/)
    expect(store).toMatch(/indexedDB\.open\(DB_NAME\)/)
    expect(store).not.toMatch(/indexedDB\.open\(DB_NAME,\s*\d/)
  })

  it('adds a missing store by bumping instead of failing', () => {
    // An unversioned open never fires `upgradeneeded` on an existing database, so a
    // store that version does not have is added by opening again one version up.
    expect(store).toContain('db.version + 1')
    expect(store).toContain('objectStoreNames.contains(STORE)')
  })
})
