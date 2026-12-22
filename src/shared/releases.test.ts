import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { BUNDLED_PHP_RELEASES, newerPatch, phpSupportNote, STACK_RELEASES } from './releases'
import { DEFAULT_PHP_VERSION, WEEBX_VERSION } from './version'

const read = (...path: string[]) => readFileSync(join(process.cwd(), ...path), 'utf8')

describe('bundled releases', () => {
  it('pins the same files in the panel and in the runtime preparation script', () => {
    const script = read('scripts', 'prepare-runtime.ps1')
    for (const release of [...STACK_RELEASES, ...BUNDLED_PHP_RELEASES]) {
      const file = release.url.split('/').at(-1)!
      const line = script.split('\n').find((item) => item.includes(`File='${file}'`))
      expect(line, file).toContain(`Version='${release.version}'`)
      expect(line, file).toContain(release.sha256)
    }
    const listed = script.match(/phpVersions = @\(([^)]*)\)/)![1].match(/[\d.]+/g)
    expect(listed).toEqual(BUNDLED_PHP_RELEASES.map((item) => item.version).reverse())
    expect(BUNDLED_PHP_RELEASES.map((item) => item.version)).toContain(DEFAULT_PHP_VERSION)
  })

  it('uses one WeebX version everywhere', () => {
    expect(JSON.parse(read('package.json')).version).toBe(WEEBX_VERSION)
    expect(JSON.parse(read('package-lock.json')).version).toBe(WEEBX_VERSION)
    expect(read('README.md')).toContain(`# WeebX ${WEEBX_VERSION}`)
    expect(read('website', 'WeebX', 'index.php')).toContain(`$version = '${WEEBX_VERSION}';`)
  })

  it('offers only a newer patch from the same PHP branch', () => {
    const installed = ['8.4.27', '8.5.9', '8.5.14', '8.6.1']
    expect(newerPatch('8.5.9', installed)).toBe('8.5.14')
    expect(newerPatch('8.5.14', installed)).toBeNull()
    expect(newerPatch('8.4.27', installed)).toBeNull()
    expect(newerPatch('8.3.1', installed)).toBeNull()
  })

  it('warns before and after security support ends', () => {
    expect(phpSupportNote('8.2.37', new Date('2026-12-22'))).toEqual({ ended: false, text: 'Security fixes end 2026-12-31' })
    expect(phpSupportNote('8.2.37', new Date('2027-01-02'))?.ended).toBe(true)
    expect(phpSupportNote('8.5.14', new Date('2026-12-22'))).toBeNull()
  })
})
