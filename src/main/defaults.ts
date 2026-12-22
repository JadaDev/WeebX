import { app } from 'electron'
import { join } from 'node:path'
import type { RuntimeSettings } from '../shared/types'
import { DEFAULT_PHP_VERSION } from '../shared/version'

export function defaultSettings(): RuntimeSettings {
  const root = process.platform === 'win32'
    ? join(process.env.SystemDrive || 'C:', 'WeebX')
    : join(app.getPath('userData'), 'runtime')
  return {
    runtimeRoot: root,
    htdocsRoot: join(root, 'htdocs'),
    apachePort: 80,
    apacheSslPort: 443,
    mariadbPort: 3306,
    mariadbPassword: '',
    activePhpVersion: DEFAULT_PHP_VERSION,
    phpProfile: 'development',
    setupComplete: false,
    startOnLaunch: false,
    minimizeToTray: true,
    checkPortsBeforeStart: true,
    startWithWindows: false,
    autoRestartApache: false,
    autoRestartMariaDb: false,
    autoRestartDelayMs: 10000,
    compatibilityRendering: false
  }
}
