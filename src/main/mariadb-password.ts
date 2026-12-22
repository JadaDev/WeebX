import { spawn, type ChildProcess } from 'node:child_process'
import { access, chmod, mkdir, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { join } from 'node:path'
import type { RuntimeSettings } from '../shared/types'
import { assertPasswordInput } from './security'
import { stopRuntimeProcesses } from './runtime-lock'

export function sqlString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")
}

export function phpSingleQuoted(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")
}

export function assertMariaDbPassword(value: string): string {
  return assertPasswordInput(value)
}

export function mariaDbPasswordError(raw: string, running: boolean): string {
  if (!running) return 'Start MariaDB first, then change the password.'
  const text = raw.replace(/\s+/g, ' ')
  if (/Command failed:|mariadb\.exe/i.test(text) && !/access denied|can't connect|refused|timed out/i.test(text)) {
    return 'Could not change the MariaDB password.'
  }
  if (/can'?t connect|refused|timed out|gone away|unknown mysql server|not allowed to connect/i.test(text)) {
    return 'Start MariaDB first, then change the password.'
  }
  if (/access denied/i.test(text)) {
    return 'Could not force-reset the MariaDB root password. Start MariaDB and try again.'
  }
  return 'Could not change the MariaDB password.'
}

export function isIgnorableMariaDbUserError(raw: string): boolean {
  return /1396|1133|operation ALTER USER failed|operation CREATE USER failed|unknown user|unknown table|unknown column|doesn't exist|invalid json|json_set/i.test(raw)
}

const MARIADB_PROCESSES = ['mariadbd.exe', 'mysqld.exe']
const ROOT_HOSTS = ['127.0.0.1', 'localhost', '::1'] as const

export function passwordCandidates(...values: Array<string | undefined>): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const value of values) {
    if (value === undefined || seen.has(value)) continue
    seen.add(value)
    result.push(value)
  }
  return result
}

export function clientArgs(settings: RuntimeSettings, extra: string[], host = '127.0.0.1'): string[] {
  return [
    '-u', 'root',
    '-h', host,
    '-P', String(settings.mariadbPort),
    '--protocol=tcp',
    '--connect-timeout=5',
    '--ssl=0',
    ...extra
  ]
}

function optionFileValue(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '\\r')
}

export async function runMariaDbClient(
  settings: RuntimeSettings,
  extra: string[],
  host = '127.0.0.1',
  password = settings.mariadbPassword,
  clientPath = join(settings.runtimeRoot, 'mariadb', 'bin', 'mariadb.exe'),
  timeout = 12000
): Promise<string> {
  const authDirectory = join(settings.runtimeRoot, 'tmp', 'client-auth')
  await mkdir(authDirectory, { recursive: true, mode: 0o700 })
  const authFile = join(authDirectory, `${crypto.randomUUID()}.ini`)
  await writeFile(authFile, `[client]\npassword="${optionFileValue(password)}"\n`, { encoding: 'utf8', mode: 0o600 })
  await chmod(authFile, 0o600).catch(() => undefined)
  try {
    const executeIndex = extra.indexOf('-e')
    const stdin = executeIndex >= 0 ? String(extra[executeIndex + 1] ?? '') : ''
    const safeExtra = executeIndex >= 0 ? extra.filter((_value, index) => index !== executeIndex && index !== executeIndex + 1) : extra
    return await new Promise<string>((resolve, reject) => {
      const child = spawn(clientPath, [`--defaults-extra-file=${authFile}`, ...clientArgs(settings, safeExtra, host)], { windowsHide: true, stdio: 'pipe' })
      let output = ''
      const timer = setTimeout(() => {
        child.kill()
        reject(new Error('MariaDB client timed out.'))
      }, timeout)
      child.stdout.on('data', (data) => { output += data })
      child.stderr.on('data', (data) => { output += data })
      child.once('error', (error) => { clearTimeout(timer); reject(error) })
      child.once('close', (code) => {
        clearTimeout(timer)
        code === 0 ? resolve(output.trim()) : reject(new Error(output.trim() || `MariaDB client exited with code ${code}.`))
      })
      if (stdin) child.stdin.end(`${stdin}\n`)
      else child.stdin.end()
    })
  } finally {
    await rm(authFile, { force: true }).catch(() => undefined)
  }
}

export function rootPasswordStatements(password: string): string[] {
  const escaped = sqlString(password)
  const hashSql = password ? `PASSWORD('${escaped}')` : `''`
  return [
    'FLUSH PRIVILEGES',
    ...ROOT_HOSTS.map((host) => `CREATE USER IF NOT EXISTS 'root'@'${host}' IDENTIFIED BY '${escaped}'`),
    ...ROOT_HOSTS.map((host) => `ALTER USER 'root'@'${host}' IDENTIFIED BY '${escaped}'`),
    ...ROOT_HOSTS.map((host) => `GRANT ALL PRIVILEGES ON *.* TO 'root'@'${host}' WITH GRANT OPTION`),
    "DROP USER IF EXISTS ''@'localhost'",
    "DROP USER IF EXISTS ''@'%'",
    'DROP DATABASE IF EXISTS test',
    `UPDATE mysql.global_priv SET priv=json_set(priv, '$.plugin', 'mysql_native_password', '$.authentication_string', ${hashSql}) WHERE User='root'`,
    'FLUSH PRIVILEGES'
  ]
}

export function rootPasswordSql(password: string): string {
  return `${rootPasswordStatements(password).join('; ')};`
}

export async function pingMariaDb(
  settings: RuntimeSettings,
  password: string,
  clientPath = join(settings.runtimeRoot, 'mariadb', 'bin', 'mariadb.exe')
): Promise<boolean> {
  for (const host of ['127.0.0.1', 'localhost']) {
    try {
      await runMariaDbClient(settings, ['-e', 'SELECT 1;'], host, password, clientPath, 5000)
      return true
    } catch { /* try the next host */ }
  }
  return false
}

export async function waitUntilPasswordWorks(
  settings: RuntimeSettings,
  password: string,
  clientPath = join(settings.runtimeRoot, 'mariadb', 'bin', 'mariadb.exe'),
  attempts = 30
): Promise<boolean> {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    if (await pingMariaDb(settings, password, clientPath)) return true
    await new Promise((resolve) => setTimeout(resolve, 400))
  }
  return false
}

export async function syncStoredMariaDbPassword(
  settings: RuntimeSettings,
  save: (password: string) => Promise<RuntimeSettings>
): Promise<RuntimeSettings> {
  if (await pingMariaDb(settings, settings.mariadbPassword)) return settings
  if (await pingMariaDb(settings, '')) return settings.mariadbPassword ? save('') : settings
  return settings
}

export async function changeMariaDbPassword(
  settings: RuntimeSettings,
  nextPassword: string,
  currentPassword?: string,
  clientPath = join(settings.runtimeRoot, 'mariadb', 'bin', 'mariadb.exe'),
  running = true
): Promise<void> {
  if (!running) throw new Error(mariaDbPasswordError('', false))
  const password = assertMariaDbPassword(nextPassword)
  try { await access(clientPath) } catch { throw new Error('MariaDB client is not installed.') }
  const sql = rootPasswordSql(password)
  let lastError = ''
  for (const host of ['127.0.0.1', 'localhost']) {
    for (const current of passwordCandidates(currentPassword, settings.mariadbPassword, password, '')) {
      try {
        await runMariaDbClient(settings, ['-e', 'SELECT 1;'], host, current, clientPath)
        if (current === password) return
        await runMariaDbClient(settings, ['-f', '-e', sql], host, current, clientPath)
        return
      } catch (error) {
        lastError = error instanceof Error ? error.message : String(error)
        if (!/access denied/i.test(lastError)) await new Promise((resolve) => setTimeout(resolve, 250))
      }
    }
  }
  throw new Error(mariaDbPasswordError(lastError, true))
}

export async function freeLoopbackPort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer()
    server.once('error', reject)
    server.listen({ host: '127.0.0.1', port: 0 }, () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      server.close(() => port ? resolve(port) : reject(new Error('No free local port is available.')))
    })
  })
}

export async function recoverMariaDbPassword(
  settings: RuntimeSettings,
  nextPassword: string,
  clientPath = join(settings.runtimeRoot, 'mariadb', 'bin', 'mariadb.exe'),
  daemonPath = join(settings.runtimeRoot, 'mariadb', 'bin', 'mariadbd.exe'),
  confPath = join(settings.runtimeRoot, 'mariadb', 'my.ini')
): Promise<void> {
  const password = assertMariaDbPassword(nextPassword)
  try { await access(clientPath); await access(daemonPath) } catch { throw new Error('MariaDB is not installed.') }
  await stopRuntimeProcesses(settings.runtimeRoot, MARIADB_PROCESSES)
  // Recover on a private port. On the configured one, another MySQL (XAMPP, for example) could
  // answer instead, and its root password would be changed rather than WeebX's.
  const recovery = { ...settings, mariadbPort: await freeLoopbackPort() }
  const child = spawn(daemonPath, [
    `--defaults-file=${confPath}`,
    '--skip-grant-tables',
    '--bind-address=127.0.0.1',
    `--port=${recovery.mariadbPort}`,
    '--console'
  ], { windowsHide: true, stdio: 'ignore' })
  try {
    await waitForRecoveryDaemon(clientPath, recovery)
    // FLUSH PRIVILEGES turns grant checking back on. Keep it and every account
    // update in the same authenticated recovery session; a second client
    // connection would immediately be rejected by the old password.
    await runMariaDbClient(recovery, ['-e', rootPasswordSql(password)], '127.0.0.1', '', clientPath, 30000)
  } catch (error) {
    throw new Error(mariaDbPasswordError(error instanceof Error ? error.message : String(error), true))
  } finally {
    await stopChild(child)
    await stopRuntimeProcesses(settings.runtimeRoot, MARIADB_PROCESSES)
  }
}

async function waitForRecoveryDaemon(clientPath: string, settings: RuntimeSettings): Promise<void> {
  let lastError = 'MariaDB recovery did not start.'
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      await runMariaDbClient(settings, ['-e', 'SELECT 1;'], '127.0.0.1', '', clientPath, 4000)
      return
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error)
      await new Promise((resolve) => setTimeout(resolve, 400))
    }
  }
  throw new Error(mariaDbPasswordError(lastError, true))
}

async function stopChild(child: ChildProcess): Promise<void> {
  await new Promise<void>((resolve) => {
    let settled = false
    const done = () => { if (!settled) { settled = true; resolve() } }
    child.once('exit', done)
    if (process.platform === 'win32' && child.pid) {
      spawn('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true }).once('exit', () => setTimeout(done, 200))
    } else child.kill('SIGKILL')
    setTimeout(done, 4000)
  })
}
