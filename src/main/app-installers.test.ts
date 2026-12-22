import { describe, expect, it } from 'vitest'
import { assertOpenCartInstalled, gitListEnvFile, installerFailure, mediaWikiNodeId, openCartConfigWithPassword, openCartArguments, patchGitListFrontController, phpbbInstallYaml, phpQuote, siteUrl, yamlQuote } from './app-installers'
import type { AppInstallContext } from './app-installers'
import type { InternalPreinstalledApp } from './preinstalled-app-catalog'
import type { PreinstalledAppInstallRequest, RuntimeSettings, VirtualHost } from '../shared/types'

describe('catalog installer helpers', () => {
  it('quotes PHP and YAML values without leaving raw quotes or newlines', () => {
    expect(phpQuote("O'Reilly\nadmin")).toBe("O\\'Reillyadmin")
    expect(yamlQuote("it's fine")).toBe("'it''s fine'")
  })

  it('builds local site URLs from the selected protocol and Apache port', () => {
    const request = { domain: 'moodle.localhost', https: false } as PreinstalledAppInstallRequest
    const settings = { apachePort: 80, apacheSslPort: 443 } as RuntimeSettings
    expect(siteUrl(request, settings)).toBe('http://moodle.localhost')
    expect(siteUrl({ ...request, https: true }, { ...settings, apacheSslPort: 8443 })).toBe('https://moodle.localhost:8443')
  })

  it('writes a phpBB unattended config that keeps the local DNS and MariaDB identity', () => {
    const yaml = phpbbInstallYaml(sampleContext())
    expect(yaml).toContain("dbms: mysqli")
    expect(yaml).toContain("dbhost: '127.0.0.1'")
    expect(yaml).toContain('dbport: 3307')
    expect(yaml).toContain("dbname: 'phpbb_db'")
    expect(yaml).toContain("dbuser: 'phpbb_app'")
    expect(yaml).toContain("server_name: 'phpbb.localhost'")
    expect(yaml).toContain("server_protocol: 'http://'")
    expect(yaml).not.toContain('\nname: admin\n')
  })

  it('passes OpenCart options as pairs and treats its printed errors as failures', () => {
    expect(openCartArguments({ username: 'admin', db_port: '3306' })).toEqual(['--username', 'admin', '--db_port', '3306'])
    expect(() => openCartArguments({ password: '--secret-value' })).toThrow('two dashes')
    expect(() => assertOpenCartInstalled('ERROR: Following inputs were missing or invalid: email\n')).toThrow('missing or invalid: email')
    expect(() => assertOpenCartInstalled('SUCCESS! Opencart successfully installed on your server')).not.toThrow()
  })

  it('restores the real database password in the OpenCart configuration', () => {
    const written = "<?php\ndefine('DB_USERNAME', 'shop');\ndefine('DB_PASSWORD', 'a&amp;b&lt;c');\ndefine('DB_PORT', '3306');\n"
    expect(openCartConfigWithPassword(written, "a&b<c$&'\\")).toBe("<?php\ndefine('DB_USERNAME', 'shop');\ndefine('DB_PASSWORD', 'a&b<c$&\\'\\\\');\ndefine('DB_PORT', '3306');\n")
    expect(() => openCartConfigWithPassword('<?php', 'x')).toThrow('did not write')
  })

  it('creates a MediaWiki node ID in the form MediaWiki accepts', () => {
    expect(mediaWikiNodeId()).toMatch(/^[0-9a-f][13579bdf][0-9a-f]{10}$/)
    expect(mediaWikiNodeId(Buffer.from([2, 0, 0, 0, 0, 255]))).toBe('0300000000ff')
  })

  it('reports the end of a long installer log, where the reason is', () => {
    expect(installerFailure(' short reason \n')).toBe('short reason')
    const long = installerFailure(`${'checking requirements\n'.repeat(100)}Cannot access the database.`)
    expect(long.length).toBeLessThan(710)
    expect(long).toContain('Cannot access the database.')
  })

  it('patches GitList so a missing Symfony Dotenv class does not crash the front controller', () => {
    const source = `<?php
use Symfony\\Component\\Dotenv\\Dotenv;
require __DIR__ . '/../vendor/autoload.php';
$env = __DIR__ . '/../.env';
if (is_readable($env)) {
    (new Dotenv())->load($env);
}
$env = $_SERVER['APP_ENV'] = $_ENV['APP_ENV'] ?? $_SERVER['APP_ENV'] ?? 'prod';
`
    const patched = patchGitListFrontController(source)
    expect(patched).toContain('function weebxLoadDotenv')
    expect(patched).not.toContain('(new Dotenv())->load($env);')
    expect(patchGitListFrontController(patched)).toBe(patched)
    const env = gitListEnvFile('APP_ENV=dev\nAPP_SECRET=keep-me\n', 'C:/WeebX/htdocs/gitlist/repositories', 'fresh-secret')
    expect(env).toContain('APP_ENV=prod')
    expect(env).toContain('APP_DEBUG=0')
    expect(env).toContain('APP_SECRET=keep-me')
    expect(env).toContain('DEFAULT_REPOSITORY_DIR=C:/WeebX/htdocs/gitlist/repositories')
    expect(env).not.toContain('fresh-secret')
  })
})

function sampleContext(): AppInstallContext {
  const request: PreinstalledAppInstallRequest = {
    catalogId: 'phpbb', location: 'side', projectName: 'phpbb', domain: 'phpbb.localhost',
    http: true, https: false, updateHosts: false, phpVersion: '8.3.36', phpExtensions: ['mysqli'],
    databaseName: 'phpbb_db', databaseUsername: 'phpbb_app', siteTitle: "WeebX Board",
    adminUsername: 'boardadmin', adminPassword: 'CorrectHorse12!', adminEmail: 'admin@example.test'
  }
  return {
    app: { id: 'phpbb', name: 'phpBB', setup: 'automatic' } as InternalPreinstalledApp,
    request,
    site: { id: 'site-1', name: 'phpbb', serverName: 'phpbb.localhost' } as VirtualHost,
    documentRoot: 'C:\\WeebX\\htdocs\\phpbb',
    siteDocumentRoot: 'C:\\WeebX\\htdocs\\phpbb',
    databasePassword: 'DbPass_12chars!',
    settings: { apachePort: 80, apacheSslPort: 443, mariadbPort: 3307 } as RuntimeSettings,
    phpExe: 'C:\\WeebX\\php\\8.3.36\\php.exe',
    phpIni: 'C:\\WeebX\\site-profiles\\phpbb\\php\\php.ini',
    profile: { root: 'C:\\WeebX\\site-profiles\\phpbb', php: '', phpIni: '', sessions: '', temp: '', uploads: '', logs: '' },
    siteUrl: 'http://phpbb.localhost'
  }
}
