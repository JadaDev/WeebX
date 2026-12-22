import { access, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { InstallRequest } from '../shared/types'

export interface BundleManifest {
  version: string
  apache?: string
  mariadb?: string
  phpMyAdmin?: string
  phpVersions: string[]
}

export interface BundledRuntime { root: string; manifest: BundleManifest }

async function exists(path: string): Promise<boolean> {
  try { await access(path); return true } catch { return false }
}

export async function readBundledRuntime(roots: string[]): Promise<BundledRuntime | null> {
  for (const root of roots) {
    try {
      const text = (await readFile(join(root, 'bundle-manifest.json'), 'utf8')).replace(/^\uFEFF/, '')
      return { root, manifest: JSON.parse(text) as BundleManifest }
    } catch { /* try the next location */ }
  }
  return null
}

/** Folder inside the installed WeebX package that already holds this exact component version. */
export async function bundledComponent(bundle: BundledRuntime | null, component: InstallRequest['component'], version: string): Promise<string | null> {
  if (!bundle) return null
  const { root, manifest } = bundle
  const match = component === 'php'
    ? manifest.phpVersions.includes(version) && { folder: join(root, 'php', version), marker: 'php-cgi.exe' }
    : component === 'apache'
      ? manifest.apache === version && { folder: join(root, 'apache'), marker: join('bin', 'httpd.exe') }
      : component === 'mariadb'
        ? manifest.mariadb === version && { folder: join(root, 'mariadb'), marker: join('bin', 'mariadbd.exe') }
        : manifest.phpMyAdmin === version && { folder: join(root, 'htdocs', 'phpmyadmin'), marker: 'index.php' }
  return match && await exists(join(match.folder, match.marker)) ? match.folder : null
}
