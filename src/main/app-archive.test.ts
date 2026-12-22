import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { extractAppArchive } from './preinstalled-apps'

describe.runIf(process.platform === 'win32')('app archive extraction', () => {
  const archive = () => {
    const root = mkdtempSync(join(tmpdir(), 'weebx-zip-'))
    mkdirSync(join(root, 'src', 'app'), { recursive: true })
    writeFileSync(join(root, 'src', 'app', 'index.php'), '<?php echo 1;')
    writeFileSync(join(root, 'src', 'app', 'locked.php'), '<?php echo 2;')
    execFileSync(join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe'), ['-a', '-cf', join(root, 'app.zip'), '-C', join(root, 'src'), 'app'])
    return root
  }

  it('extracts every file', async () => {
    const root = archive()
    await extractAppArchive(join(root, 'app.zip'), join(root, 'out'))
    expect(readFileSync(join(root, 'out', 'app', 'index.php'), 'utf8')).toBe('<?php echo 1;')
  }, 30_000)

  it('fails instead of leaving a partly extracted application', async () => {
    const root = archive()
    // A folder in place of a file makes exactly one entry unwritable.
    mkdirSync(join(root, 'out', 'app', 'locked.php'), { recursive: true })
    await expect(extractAppArchive(join(root, 'app.zip'), join(root, 'out'))).rejects.toThrow()
  }, 30_000)
})
