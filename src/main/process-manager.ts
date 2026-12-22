import { execFile, spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { promisify } from 'node:util'
import { access } from 'node:fs/promises'
import { connect } from 'node:net'
import { join } from 'node:path'
import type { AutoRestartDelayMs, ServiceId, ServiceStatus } from '../shared/types'
import type { JsonStore } from './store'
import type { LogBuffer } from './logs'
import { inspectPort } from './ports'
import { runtimePaths } from './paths'
import type { ConfigManager } from './config-manager'
import { isHarmlessMariaDbLine } from './mariadb-output'
import { runMariaDbClient } from './mariadb-password'
import { stopRuntimeProcesses } from './runtime-lock'

const execFileAsync = promisify(execFile)

type StatusListener = (status: ServiceStatus) => void

const delayLabel = (delay: AutoRestartDelayMs): string => delay >= 60000
  ? `${delay / 60000} minute${delay === 60000 ? '' : 's'}`
  : `${delay / 1000} seconds`

export function describeProcessExit(label: string, code: number | null, intentional: boolean, diagnostic = ''): { level: 'info' | 'error'; state: 'stopped' | 'error'; log: string; message?: string } {
  if (intentional) return { level: 'info', state: 'stopped', log: `${label} stopped.` }
  const reason = code === null ? 'without an exit code' : `with exit code ${code}`
  const detail = diagnostic.trim() ? ` Details: ${diagnostic.trim()}` : ''
  const message = `${label} stopped unexpectedly ${reason}.${detail}`
  return { level: 'error', state: 'error', log: message, message }
}

export function classifyServiceOutput(output: string, stopping = false): 'info' | 'warn' | 'error' {
  if (stopping) return 'info'
  let result: 'info' | 'warn' | 'error' = 'info'
  for (const line of output.split(/\r?\n/).filter(Boolean)) {
    if (isHarmlessMariaDbLine(line)) continue
    const explicitError = /\[(?:error|fatal)\]|:(?:emerg|alert|crit|error)\]/i.test(line)
    const explicitWarning = /\[(?:warning|warn)\]|:warn\]/i.test(line)
    const explicitInformation = /\[(?:note|system|info|notice)\]|:(?:notice|info)\]/i.test(line)
    const level = explicitError ? 'error'
      : explicitWarning ? 'warn'
        : explicitInformation ? 'info'
          : /error|fatal|failed|exception/i.test(line) ? 'error' : 'warn'
    if (level === 'error') return 'error'
    if (level === 'warn') result = 'warn'
  }
  return result
}

/** php.exe exits 0 even when php.ini is broken, so the verdict has to come from its output. */
export function phpValidationResult(code: number | null, output: string): { ok: boolean; output: string } {
  const problems = output.split(/\r?\n/).map((line) => line.trim())
    .filter((line) => /syntax error|(?:PHP )?(?:Warning|Fatal error|Parse error):|unable to load/i.test(line))
  if (problems.length) return { ok: false, output: [...new Set(problems)].join('\n') }
  return code === 0
    ? { ok: true, output: output.split(/\r?\n/)[0]?.trim() ? `Configuration is valid. ${output.split(/\r?\n/)[0].trim()}` : 'Configuration is valid.' }
    : { ok: false, output: output.trim() || `Exited with code ${code}.` }
}

/** mariadbd --help --verbose prints several hundred lines; keep only what matters. */
export function mariaDbValidationResult(code: number | null, output: string): { ok: boolean; output: string } {
  const problems = output.split(/\r?\n/).map((line) => line.trim())
    .filter((line) => /\[ERROR\]|unknown (?:variable|option)|error while setting value/i.test(line))
  if (problems.length) return { ok: false, output: [...new Set(problems)].join('\n') }
  return code === 0 ? { ok: true, output: 'Configuration is valid.' } : { ok: false, output: output.trim().slice(-2000) || `Exited with code ${code}.` }
}

function acceptsConnections(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = connect({ host: '127.0.0.1', port })
    const finish = (ok: boolean) => { socket.destroy(); resolve(ok) }
    socket.setTimeout(500, () => finish(false))
    socket.once('connect', () => finish(true))
    socket.once('error', () => finish(false))
  })
}

export class ProcessManager {
  private children = new Map<ServiceId, ChildProcessWithoutNullStreams>()
  private statuses = new Map<ServiceId, ServiceStatus>()
  private listeners = new Set<StatusListener>()
  private intentionalStops = new Set<ServiceId>()
  private restartTimers = new Map<ServiceId, ReturnType<typeof setTimeout>>()
  private diagnostics = new Map<ServiceId, string[]>()
  private started = new Set<ServiceId>()

  constructor(
    private readonly store: JsonStore,
    private readonly logs: LogBuffer,
    private readonly configs: ConfigManager
  ) {}

  async initialize(): Promise<void> {
    const settings = await this.store.getSettings()
    const paths = runtimePaths(settings)
    this.statuses.set('apache', this.baseStatus('apache', settings.apachePort))
    this.statuses.set('mariadb', { ...this.baseStatus('mariadb', settings.mariadbPort), version: await this.readMariaDbVersion(paths.mariadbExe) })
  }

  list(): ServiceStatus[] {
    return ['apache', 'mariadb'].map((id) => ({ ...this.statuses.get(id as ServiceId)! }))
  }

  status(id: ServiceId): ServiceStatus {
    return { ...this.statuses.get(id)! }
  }

  /** Show newly saved ports on services that are not running yet. */
  async refreshPorts(): Promise<void> {
    const settings = await this.store.getSettings()
    for (const [id, port] of [['apache', settings.apachePort], ['mariadb', settings.mariadbPort]] as const) {
      const state = this.statuses.get(id)?.state
      if (state === 'stopped' || state === 'error') this.update(id, { port })
    }
  }

  /** Re-read the MariaDB version after its files were updated. */
  async refreshVersions(): Promise<void> {
    const paths = runtimePaths(await this.store.getSettings())
    this.update('mariadb', { version: await this.readMariaDbVersion(paths.mariadbExe) })
  }

  subscribe(listener: StatusListener): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  async start(id: ServiceId, allowBeforeSetup = false): Promise<ServiceStatus> {
    this.cancelRestart(id)
    this.intentionalStops.delete(id)
    const current = this.statuses.get(id)!
    if (current.state === 'running' || current.state === 'starting') return { ...current }
    const settings = await this.store.getSettings()
    if (!settings.setupComplete && !allowBeforeSetup) {
      return this.update(id, { state: 'error', message: 'Complete first-run security setup before starting public services.' })
    }
    const paths = runtimePaths(settings)
    const executable = id === 'apache' ? paths.apacheExe : paths.mariadbExe
    const port = id === 'apache' ? settings.apachePort : settings.mariadbPort

    try { await access(executable) } catch {
      return this.update(id, { state: 'error', message: `${id === 'apache' ? 'Apache' : 'MariaDB'} is not installed.` })
    }
    if (settings.checkPortsBeforeStart) {
      // Apache also binds the HTTPS port and exits when either one is taken.
      const required = id === 'apache' ? [...new Set([port, settings.apacheSslPort])] : [port]
      for (const candidate of required) {
        const portState = await inspectPort(candidate)
        if (portState.available) continue
        const owner = portState.processName ? ` by ${portState.processName} (PID ${portState.pid})` : ''
        return this.update(id, { state: 'error', port, message: `Port ${candidate} is already in use${owner}. Stop that program or choose another port in Settings.` })
      }
    }

    if (id === 'apache') {
      try {
        await this.configs.ensureApacheRuntime()
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error)
        return this.update(id, { state: 'error', message: `Apache log files are not writable. ${detail}` })
      }
      const validation = await this.validate('apache')
      if (!validation.ok) return this.update(id, { state: 'error', message: validation.output })
    }
    this.update(id, { state: 'starting', message: undefined })
    const args = id === 'apache'
      ? ['-f', paths.apacheConf]
      : [`--defaults-file=${paths.mariadbConf}`, '--console']
    const cwd = id === 'apache' ? paths.apache : paths.mariadb
    const child = spawn(executable, args, { cwd, windowsHide: true, stdio: 'pipe' })
    this.children.set(id, child)
    this.started.add(id)
    this.diagnostics.set(id, [])
    child.stdout.on('data', (data) => this.logs.add(id, 'info', data.toString()))
    child.stderr.on('data', (data) => {
      const output = data.toString().trim()
      if (!output) return
      const recent = this.diagnostics.get(id) ?? []
      recent.push(output)
      if (recent.length > 8) recent.splice(0, recent.length - 8)
      this.diagnostics.set(id, recent)
      const stopping = this.intentionalStops.has(id) || this.statuses.get(id)?.state === 'stopping'
      this.logs.add(id, classifyServiceOutput(output, stopping), output)
    })
    child.once('error', (error) => {
      this.logs.add(id, 'error', `${this.label(id)} could not start: ${error.message}`)
      this.update(id, { state: 'error', pid: null, startedAt: null, message: error.message })
    })
    child.once('exit', (code) => {
      if (this.children.get(id) === child) this.children.delete(id)
      const intentional = this.intentionalStops.delete(id) || this.statuses.get(id)?.state === 'stopping'
      const diagnostic = this.summarizeDiagnostic(id)
      void this.handleExit(id, code, intentional, diagnostic)
    })
    await new Promise((resolve) => setTimeout(resolve, 350))
    // Report "running" once connections are accepted, so opening a site right away works.
    for (let attempt = 0; id === 'apache' && attempt < 40 && child.exitCode === null && !this.intentionalStops.has(id) && !(await acceptsConnections(port)); attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 150))
    }
    if (child.exitCode === null && !this.intentionalStops.has(id)) {
      this.logs.add(id, 'info', `${this.label(id)} started on port ${port} (PID ${child.pid}).`)
      return this.update(id, { state: 'running', pid: child.pid ?? null, port, startedAt: new Date().toISOString() })
    }
    return this.status(id)
  }

  async stop(id: ServiceId): Promise<ServiceStatus> {
    this.cancelRestart(id)
    const child = this.children.get(id)
    if (child) {
      this.intentionalStops.add(id)
      this.update(id, { state: 'stopping' })
      if (id === 'mariadb' && await this.shutdownMariaDb(child)) {
        // Clean shutdown: InnoDB flushed its data and no crash recovery is needed.
      } else if (process.platform === 'win32' && child.pid) {
        spawn('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true })
      } else child.kill('SIGTERM')
      await this.waitForExit(child, 4000)
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL')
      this.children.delete(id)
    }
    // Clear orphans left by an earlier WeebX session. Only executables inside
    // this runtime qualify; other Apache or MySQL installations are untouched.
    if (this.started.has(id) || await this.portBusy(id)) {
      const settings = await this.store.getSettings()
      await stopRuntimeProcesses(settings.runtimeRoot, id === 'apache' ? ['httpd.exe'] : ['mariadbd.exe', 'mysqld.exe'])
      this.started.delete(id)
    }
    return this.update(id, { state: 'stopped', pid: null, startedAt: null, message: undefined })
  }

  async restart(id: ServiceId): Promise<ServiceStatus> {
    await this.stop(id)
    return this.start(id)
  }

  async stopAll(): Promise<ServiceStatus[]> {
    await Promise.all((['apache', 'mariadb'] as ServiceId[]).map((id) => this.stop(id)))
    return this.list()
  }

  async validate(kind: 'php' | 'apache' | 'mariadb'): Promise<{ ok: boolean; output: string }> {
    const settings = await this.store.getSettings()
    const paths = runtimePaths(settings)
    const command = kind === 'apache' ? paths.apacheExe : kind === 'php' ? paths.phpExe : paths.mariadbExe
    const args = kind === 'apache' ? ['-t', '-f', paths.apacheConf] : kind === 'php' ? ['-c', paths.phpIni, '-v'] : [`--defaults-file=${paths.mariadbConf}`, '--help', '--verbose']
    try { await access(command) } catch { return { ok: false, output: `${kind} executable is not installed.` } }
    return new Promise((resolve) => {
      const child = spawn(command, args, { windowsHide: true })
      let output = ''
      child.stdout.on('data', (data) => { output += data })
      child.stderr.on('data', (data) => { output += data })
      child.once('error', (error) => resolve({ ok: false, output: error.message }))
      child.once('close', (code) => resolve(kind === 'php'
        ? phpValidationResult(code, output)
        : kind === 'mariadb'
          ? mariaDbValidationResult(code, output)
          : { ok: code === 0, output: output.trim() || (code === 0 ? 'Configuration is valid.' : `Exited with code ${code}.`) }))
    })
  }

  private waitForExit(child: ChildProcessWithoutNullStreams, timeout: number): Promise<void> {
    if (child.exitCode !== null || child.signalCode !== null) return Promise.resolve()
    return new Promise((resolve) => {
      const timer = setTimeout(resolve, timeout)
      child.once('exit', () => { clearTimeout(timer); resolve() })
    })
  }

  /** Ask MariaDB to stop itself. Returns false when it must be terminated instead. */
  private async shutdownMariaDb(child: ChildProcessWithoutNullStreams): Promise<boolean> {
    try {
      const settings = await this.store.getSettings()
      const admin = join(runtimePaths(settings).mariadb, 'bin', 'mariadb-admin.exe')
      await access(admin)
      await runMariaDbClient(settings, ['shutdown'], '127.0.0.1', settings.mariadbPassword, admin, 8000)
      await this.waitForExit(child, 20000)
      return child.exitCode !== null
    } catch {
      return false
    }
  }

  private async portBusy(id: ServiceId): Promise<boolean> {
    const settings = await this.store.getSettings()
    return !(await inspectPort(id === 'apache' ? settings.apachePort : settings.mariadbPort)).available
  }

  private update(id: ServiceId, patch: Partial<ServiceStatus>): ServiceStatus {
    const next = { ...this.statuses.get(id)!, ...patch }
    this.statuses.set(id, next)
    this.listeners.forEach((listener) => listener({ ...next }))
    return { ...next }
  }

  private baseStatus(id: ServiceId, port: number): ServiceStatus {
    return { id, name: this.label(id), state: 'stopped', pid: null, port, version: null, startedAt: null }
  }

  private label(id: ServiceId): string { return id === 'apache' ? 'Apache' : 'MariaDB' }

  private async handleExit(id: ServiceId, code: number | null, intentional: boolean, diagnostic: string): Promise<void> {
    const result = describeProcessExit(this.label(id), code, intentional, diagnostic)
    this.logs.add(id, result.level, result.log)
    if (intentional) {
      this.update(id, { state: 'stopped', pid: null, startedAt: null, message: undefined })
      return
    }

    this.update(id, { state: 'error', pid: null, startedAt: null, message: result.message })
    const settings = await this.store.getSettings()
    if (this.statuses.get(id)?.state === 'stopped') return
    const enabled = id === 'apache' ? settings.autoRestartApache : settings.autoRestartMariaDb
    const delay = settings.autoRestartDelayMs
    const restartMessage = enabled ? ` Automatic restart in ${delayLabel(delay)}.` : ''
    this.update(id, { state: 'error', pid: null, startedAt: null, message: `${result.message}${restartMessage}` })
    if (!enabled) return

    this.logs.add(id, 'info', `${this.label(id)} auto-restart scheduled in ${delayLabel(delay)}.`)
    const timer = setTimeout(() => {
      this.restartTimers.delete(id)
      this.logs.add(id, 'info', `Attempting automatic restart of ${this.label(id)}.`)
      void this.start(id)
    }, delay)
    this.restartTimers.set(id, timer)
  }

  private summarizeDiagnostic(id: ServiceId): string {
    const output = (this.diagnostics.get(id) ?? [])
      .slice(-4)
      .join(' | ')
      .replace(/\s+/g, ' ')
      .trim()
    this.diagnostics.delete(id)
    return output.length > 700 ? `${output.slice(0, 697)}...` : output
  }

  private cancelRestart(id: ServiceId): void {
    const timer = this.restartTimers.get(id)
    if (timer) clearTimeout(timer)
    this.restartTimers.delete(id)
  }

  private async readMariaDbVersion(executable: string): Promise<string | null> {
    try {
      const { stdout, stderr } = await execFileAsync(executable, ['--version'], { windowsHide: true, timeout: 4000 })
      return `${stdout}\n${stderr}`.match(/(\d+\.\d+\.\d+)/)?.[1] ?? null
    } catch {
      return null
    }
  }
}
