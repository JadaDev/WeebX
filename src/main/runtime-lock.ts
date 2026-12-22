import { spawn } from 'node:child_process'
import { resolve, sep } from 'node:path'

/**
 * Stop processes whose executable lives inside this WeebX runtime. Matching by
 * path matters on shared hosts: another product's httpd.exe or mysqld.exe must
 * never be killed because it has the same image name.
 */
export function stopRuntimeProcesses(runtimeRoot: string, names: string[] = []): Promise<void> {
  if (process.platform !== 'win32' || !runtimeRoot) return Promise.resolve()
  const root = resolve(runtimeRoot)
  const script = [
    '$names=@($env:WEEBX_PROCESS_NAMES -split "," | Where-Object { $_ });',
    '$items=@(Get-CimInstance Win32_Process | Where-Object { $_.ExecutablePath -and $_.ExecutablePath.StartsWith($env:WEEBX_RUNTIME_ROOT, [StringComparison]::OrdinalIgnoreCase) -and (-not $names.Count -or $names -contains $_.Name) });',
    'foreach($item in $items){ Stop-Process -Id $item.ProcessId -Force -ErrorAction SilentlyContinue };',
    'foreach($item in $items){ Wait-Process -Id $item.ProcessId -Timeout 5 -ErrorAction SilentlyContinue }'
  ].join(' ')
  return new Promise((done) => {
    const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], {
      windowsHide: true,
      env: { ...process.env, WEEBX_RUNTIME_ROOT: root.endsWith(sep) ? root : `${root}${sep}`, WEEBX_PROCESS_NAMES: names.join(',') }
    })
    const timer = setTimeout(() => { child.kill(); done() }, 12000)
    child.once('close', () => { clearTimeout(timer); done() })
    child.once('error', () => { clearTimeout(timer); done() })
  })
}
