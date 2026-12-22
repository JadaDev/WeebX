/** Verified upstream packages offered by the panel. scripts/prepare-runtime.ps1 pins the same files. */
import type { PhpRelease, StackComponentId } from './types'
import { APACHE_VERSION, MARIADB_VERSION, PHPMYADMIN_VERSION } from './version'

export interface StackRelease {
  component: StackComponentId
  version: string
  name: string
  source: string
  url: string
  sha256: string
}

export const STACK_RELEASES: readonly StackRelease[] = [
  { component: 'apache', version: APACHE_VERSION, name: 'Apache HTTP Server', source: 'Apache Lounge · VS18 x64', url: 'https://www.apachelounge.com/download/VS18/binaries/httpd-2.4.72-261209-Win64-VS18.zip', sha256: '12940ba85884332b3cbf6c0e3b03dd74819087df6bc42032b4105b7d847c61a2' },
  { component: 'mariadb', version: MARIADB_VERSION, name: 'MariaDB Server', source: 'MariaDB Foundation · LTS x64', url: 'https://mirror.mariadb.org/mariadb-12.3.4/winx64-packages/mariadb-12.3.4-winx64.zip', sha256: '178020ae8ff7d0caf77b5a3ad7e33e574e13001352d31b02503f97224e4b1f77' },
  { component: 'phpmyadmin', version: PHPMYADMIN_VERSION, name: 'phpMyAdmin', source: 'Official all-languages build', url: 'https://files.phpmyadmin.net/phpMyAdmin/5.2.3/phpMyAdmin-5.2.3-all-languages.zip', sha256: '2d2e13c735366d318425c78e4ee2cc8fc648d77faba3ddea2cd516e43885733f' }
]

export const BUNDLED_PHP_RELEASES: readonly PhpRelease[] = [
  { version: '8.6.1', branch: '8.6', url: 'https://windows.php.net/downloads/releases/php-8.6.1-nts-Win32-vs18-x64.zip', sha256: '48dc7691fd204713785e348f1556abf799524ef53694d5b237de388342dbe397', size: '38 MB', compiler: 'VS18-X64', channel: 'stable' },
  { version: '8.5.14', branch: '8.5', url: 'https://windows.php.net/downloads/releases/php-8.5.14-nts-Win32-vs17-x64.zip', sha256: '4cebe0d74f4945e2713062466d5d7cd32c50868ea38bc5606fe95360d582d8ae', size: '35 MB', compiler: 'VS17-X64', channel: 'stable' },
  { version: '8.4.29', branch: '8.4', url: 'https://windows.php.net/downloads/releases/php-8.4.29-nts-Win32-vs17-x64.zip', sha256: 'ed349675f2a8d34dd19867285465ee594e24157c4969c1fe7538366892f0eaa6', size: '34 MB', compiler: 'VS17-X64', channel: 'stable' },
  { version: '8.3.38', branch: '8.3', url: 'https://windows.php.net/downloads/releases/php-8.3.38-nts-Win32-vs16-x64.zip', sha256: '609140c75d5a7af995ab350be3f5a0013940b9c36bfb5d7396ce11c94a50ca03', size: '33 MB', compiler: 'VS16-X64', channel: 'security' },
  { version: '8.2.37', branch: '8.2', url: 'https://windows.php.net/downloads/releases/php-8.2.37-nts-Win32-vs16-x64.zip', sha256: 'bd1a97d7330c7d4561a20cd632b8b52241570d63e191015451549062f724d4e7', size: '32 MB', compiler: 'VS16-X64', channel: 'security' }
]

/** Last day of upstream security fixes, from php.net/supported-versions.php. */
export const PHP_SECURITY_END: Readonly<Record<string, string>> = {
  '8.2': '2026-12-31', '8.3': '2027-12-31', '8.4': '2028-12-31', '8.5': '2029-12-31', '8.6': '2030-12-31'
}

export function phpBranch(version: string): string {
  return version.split('.').slice(0, 2).join('.')
}

export function compareVersions(left: string, right: string): number {
  return left.localeCompare(right, undefined, { numeric: true, sensitivity: 'base' })
}

/** Newest installed patch in the same branch, or null when `current` is already the newest. */
export function newerPatch(current: string, installed: readonly string[]): string | null {
  const newest = installed
    .filter((version) => phpBranch(version) === phpBranch(current))
    .sort(compareVersions)
    .at(-1)
  return newest && compareVersions(newest, current) > 0 ? newest : null
}

export function phpSupportNote(version: string, today = new Date()): { ended: boolean; text: string } | null {
  const end = PHP_SECURITY_END[phpBranch(version)]
  if (!end) return null
  const days = Math.ceil((Date.parse(`${end}T23:59:59Z`) - today.getTime()) / 86_400_000)
  if (days < 0) return { ended: true, text: 'End of life' }
  return days <= 90 ? { ended: false, text: `Security fixes end ${end}` } : null
}
