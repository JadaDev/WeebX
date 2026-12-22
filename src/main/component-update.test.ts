import { mkdir, mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { RuntimeSettings } from '../shared/types'
import { bundledComponent, readBundledRuntime } from './bundled-runtime'
import { ConfigManager, phpIniProfile, retargetApacheConfig } from './config-manager'
import { replaceComponent } from './installer'
import { mariaDbValidationResult, phpValidationResult } from './process-manager'
import { upgradeGroups } from './runtime-seeder'

const put = async (file: string, content: string) => { await mkdir(dirname(file), { recursive: true }); await writeFile(file, content) }
const temp = () => mkdtemp(join(tmpdir(), 'weebx-update-'))
const settingsFor = (runtimeRoot: string, patch: Partial<RuntimeSettings> = {}): RuntimeSettings => ({
  runtimeRoot, htdocsRoot: join(runtimeRoot, 'htdocs'), apachePort: 80, apacheSslPort: 443, mariadbPort: 3306, mariadbPassword: '',
  activePhpVersion: '8.5.12', phpProfile: 'development', setupComplete: true, startOnLaunch: false, minimizeToTray: true,
  checkPortsBeforeStart: true, startWithWindows: false, autoRestartApache: false, autoRestartMariaDb: false, autoRestartDelayMs: 10000,
  compatibilityRendering: false, ...patch
})

describe('component updates', () => {
  const layout = async () => {
    const root = await temp()
    const source = join(root, 'new'); const target = join(root, 'live')
    await put(join(source, 'bin', 'httpd.exe'), 'new'); await put(join(source, 'conf', 'httpd.conf'), 'default')
    await put(join(target, 'bin', 'httpd.exe'), 'old'); await put(join(target, 'bin', 'mod_custom.so'), 'mine'); await put(join(target, 'conf', 'httpd.conf'), 'custom')
    return { root, source, target }
  }

  it('replaces files while keeping configuration and added modules', async () => {
    const { root, source, target } = await layout()
    await replaceComponent(source, target, join(root, 'backup'), ['conf'])
    expect(await readFile(join(target, 'bin', 'httpd.exe'), 'utf8')).toBe('new')
    expect(await readFile(join(target, 'bin', 'mod_custom.so'), 'utf8')).toBe('mine')
    expect(await readFile(join(target, 'conf', 'httpd.conf'), 'utf8')).toBe('custom')
  })

  it('puts the previous files back when verification fails', async () => {
    const { root, source, target } = await layout()
    await put(join(source, 'extra', 'file.txt'), 'new only')
    await expect(replaceComponent(source, target, join(root, 'backup'), ['conf'], async () => { throw new Error('rejected') })).rejects.toThrow('rejected')
    expect(await readFile(join(target, 'bin', 'httpd.exe'), 'utf8')).toBe('old')
    expect((await readdir(target)).sort()).toEqual(['bin', 'conf'])
  })

  it('never replaces installed servers during a WeebX update', () => {
    expect(upgradeGroups({ apache: true, mariadb: true, phpmyadmin: true })).toEqual(['php'])
    expect(upgradeGroups({ apache: false, mariadb: true, phpmyadmin: true })).toEqual(['apache', 'php'])
  })

  it('finds a bundled component only for the exact version', async () => {
    const root = await temp()
    await put(join(root, 'bundle-manifest.json'), `\uFEFF${JSON.stringify({ version: '1', apache: '2.4.72', mariadb: '12.3.4', phpVersions: ['8.5.14'] })}`)
    await put(join(root, 'apache', 'bin', 'httpd.exe'), '')
    const bundle = await readBundledRuntime([join(root, 'missing'), root])
    expect(await bundledComponent(bundle, 'apache', '2.4.72')).toBe(join(root, 'apache'))
    expect(await bundledComponent(bundle, 'apache', '2.4.69')).toBeNull()
    expect(await bundledComponent(bundle, 'mariadb', '12.3.4')).toBeNull()
    expect(await bundledComponent(null, 'apache', '2.4.72')).toBeNull()
  })
})

describe('configuration is kept', () => {
  it('changes only the ports and paths that moved in httpd.conf', () => {
    const before = settingsFor('C:\\WeebX')
    const custom = `${new ConfigManager(async () => before).apacheTemplate(before)}\nLoadModule custom_module modules/mod_custom.so\nTimeout 90\n`
    const after = settingsFor('C:\\WeebX', { apachePort: 443, apacheSslPort: 80, activePhpVersion: '8.5.14' })
    const result = retargetApacheConfig(custom, before, after)!
    expect(result).toContain('mod_custom.so')
    expect(result).toContain('Timeout 90')
    expect(result).toContain('C:/WeebX/php/8.5.14/')
    expect(result).not.toContain('8.5.12')
    expect(result).toMatch(/^Listen 443$/m)
    expect(result.split('\n').length).toBe(custom.split('\n').length)
    expect(retargetApacheConfig('Listen 80\n', before, after)).toBeNull()
  })

  it('carries php.ini to a new patch and leaves an edited php.ini alone', async () => {
    const root = await temp()
    const config = new ConfigManager(async () => settingsFor(root))
    for (const version of ['8.5.12', '8.5.14']) await mkdir(join(root, 'php', version, 'ext'), { recursive: true })
    await config.preparePhpIni('8.5.12', 'development')
    const old = join(root, 'php', '8.5.12', 'php.ini')
    expect(phpIniProfile(await readFile(old, 'utf8'))).toBe('development')
    await writeFile(old, `${await readFile(old, 'utf8')}\r\nmemory_limit=777M\r\n`)
    await config.preparePhpIni('8.5.14', 'development', '8.5.12')
    const carried = await readFile(join(root, 'php', '8.5.14', 'php.ini'), 'utf8')
    expect(carried).toContain('memory_limit=777M')
    expect(carried).not.toContain('8.5.12')
    await config.preparePhpIni('8.5.12', 'development')
    expect(await readFile(old, 'utf8')).toContain('memory_limit=777M')
  })

  it('reports configuration problems that exit successfully', () => {
    expect(phpValidationResult(0, 'PHP 8.5.14 (cgi-fcgi)').ok).toBe(true)
    expect(phpValidationResult(0, "PHP Warning:  PHP Startup: Unable to load dynamic library 'nope'").ok).toBe(false)
    expect(phpValidationResult(0, 'PHP:  syntax error, unexpected end of file in php.ini on line 3').ok).toBe(false)
    expect(mariaDbValidationResult(0, '').ok).toBe(true)
    expect(mariaDbValidationResult(0, "[ERROR] mariadbd: unknown variable 'nope=1'").ok).toBe(false)
  })
})
