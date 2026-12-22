import type { PreinstalledAppCatalogItem } from '../shared/types'

export interface InternalPreinstalledApp extends Omit<PreinstalledAppCatalogItem, 'setupSummary'> {
  downloadUrl: string
  /** Extra HTTPS URLs tried after the primary archive host returns 403/404 or a checksum mismatch. Each URL must match expectedSha256. */
  downloadFallbacks?: string[]
  /** SHA-256 of the exact release archive. Dynamic upstream URLs must not be marked pinned. */
  expectedSha256?: string
  payloadHints: string[]
  /** Public web-root child inside the extracted application folder. */
  webRoot?: string
  setupPath?: string
  /** Files created by a successful upstream browser installer. */
  completionFiles?: string[]
  /** Directories that must contain at least one matching generated file. */
  completionDirectories?: Array<{ path: string; suffix: string }>
  /** Upstream installer entry points that are safe to remove after completion. */
  cleanupPaths?: string[]
  /** Inner distribution zip that must be expanded after the outer archive is copied. */
  nestedArchive?: string
  /** Public link label shown in Installed app details, for example Forum or Store. */
  siteLabel?: string
  /** Admin or login path relative to the public site URL. */
  adminPath?: string
  adminLabel?: string
}

const php = (
  minimum: string,
  recommended: string,
  requiredExtensions: string[],
  recommendedExtensions: string[] = [],
  // PHP 8.6 is new; none of these projects list it as supported yet.
  maximum = '8.5'
): PreinstalledAppCatalogItem['php'] => ({ minimum, recommended, requiredExtensions, recommendedExtensions, maximum })

// Distribution archives only: source-code snapshots that need Composer/npm are intentionally excluded.
export const PREINSTALLED_APP_CATALOG: readonly InternalPreinstalledApp[] = [
  {
    id: 'wordpress', name: 'WordPress', category: 'cms', version: '7.2', license: 'GPL-2.0-or-later',
    description: 'The world’s most popular publishing and website platform.', website: 'https://wordpress.org/', setup: 'automatic', database: true,
    php: php('8.1', '8.4', ['curl', 'fileinfo', 'mysqli', 'openssl'], ['exif', 'gd', 'intl', 'mbstring', 'sodium', 'zip']),
    downloadUrl: 'https://downloads.wordpress.org/release/wordpress-7.2.zip', expectedSha256: '1c2cc8b25bf47aedc0bf5efcdd3188280cadab326ef40f2f90f84940517889a7', payloadHints: ['wordpress'],
    adminPath: 'wp-admin/', adminLabel: 'Admin dashboard'
  },
  {
    id: 'joomla', name: 'Joomla!', category: 'cms', version: '6.2.2', license: 'GPL-2.0-or-later',
    description: 'A flexible CMS for portals, multilingual sites, and web applications.', website: 'https://www.joomla.org/', setup: 'automatic', database: true,
    php: php('8.3', '8.4', ['fileinfo', 'mysqli', 'openssl'], ['curl', 'gd', 'intl', 'mbstring', 'zip']),
    downloadUrl: 'https://downloads.joomla.org/cms/joomla6/6-2-2/Joomla_6-2-2-Stable-Full_Package.zip?format=zip', expectedSha256: '1866010a481cd5c089ab14c839849dcc345427343f0b372ad402a92a23ef6263', payloadHints: [], setupPath: 'installation/index.php', completionFiles: ['configuration.php'], cleanupPaths: ['installation'],
    adminPath: 'administrator/', adminLabel: 'Admin'
  },
  {
    id: 'drupal', name: 'Drupal', category: 'cms', version: '11.5.1', license: 'GPL-2.0-or-later',
    description: 'A structured, extensible CMS for ambitious digital experiences.', website: 'https://www.drupal.org/', setup: 'automatic', database: true,
    php: php('8.3', '8.4', ['curl', 'fileinfo', 'gd', 'mbstring', 'openssl', 'pdo_mysql'], ['intl', 'opcache', 'sodium', 'zip']),
    downloadUrl: 'https://ftp.drupal.org/files/projects/drupal-11.5.1.zip', expectedSha256: 'b5fd91403436e377d96fd0969b32931cd921815bbc1abc56585dbf87271e9419', payloadHints: ['drupal-11.5.1'], setupPath: 'core/install.php', completionFiles: ['sites/default/settings.php'],
    adminPath: 'user/login', adminLabel: 'Admin login'
  },
  {
    id: 'grav', name: 'Grav', category: 'cms', version: '2.2.48', license: 'MIT',
    description: 'A fast flat-file CMS with no database to maintain.', website: 'https://getgrav.org/', setup: 'automatic', database: false,
    php: php('8.2', '8.4', ['curl', 'gd', 'mbstring', 'openssl', 'zip'], ['opcache']),
    downloadUrl: 'https://github.com/getgrav/grav/releases/download/2.2.48/grav-admin-v2.2.48.zip', expectedSha256: 'f31309f217b042c85db563cd0c0cb47cd42db5f3a066422952902b18c2a82e5a', payloadHints: ['grav-admin'], completionDirectories: [{ path: 'user/accounts', suffix: '.yaml' }],
    adminPath: 'admin', adminLabel: 'Admin'
  },
  {
    id: 'processwire', name: 'ProcessWire', category: 'cms', version: '3.0.261', license: 'MPL-2.0',
    description: 'A friendly CMS and content-management framework with a powerful API.', website: 'https://processwire.com/', setup: 'browser', database: true,
    php: php('8.1', '8.4', ['fileinfo', 'gd', 'mysqli'], ['curl', 'mbstring', 'openssl', 'zip']),
    downloadUrl: 'https://github.com/processwire/processwire/archive/refs/tags/3.0.261.zip', expectedSha256: 'b3539b97a46a1dc4a8a0fdb44a047815547a21c4c533460c832c714a626e3c32', payloadHints: ['processwire-3.0.261'], setupPath: 'install.php', completionFiles: ['site/config.php'], cleanupPaths: ['install.php', 'site/install'],
    adminPath: 'processwire/', adminLabel: 'Admin'
  },
  {
    id: 'mybb', name: 'MyBB', category: 'community', version: '1.8.41', license: 'LGPL-3.0-or-later',
    description: 'A mature, extensible discussion-board platform.', website: 'https://mybb.com/', setup: 'browser', database: true,
    php: php('8.1', '8.3', ['mysqli'], ['curl', 'gd', 'mbstring', 'openssl', 'zip'], '8.4'),
    downloadUrl: 'https://github.com/mybb/mybb/releases/download/mybb_1841/mybb_1841.zip', expectedSha256: '48cc76e9e1146ea052756575991f43f51a634f125eea06d05ce9041b03eedeaa', payloadHints: ['Upload'], setupPath: 'install/index.php', completionFiles: ['inc/config.php'], cleanupPaths: ['install'],
    siteLabel: 'Forum', adminPath: 'admin/', adminLabel: 'Admin'
  },
  {
    id: 'phpbb', name: 'phpBB', category: 'community', version: '3.3.20', license: 'GPL-2.0-only',
    description: 'A feature-rich forum with a large extension and style ecosystem.', website: 'https://www.phpbb.com/', setup: 'automatic', database: true,
    php: php('8.1', '8.3', ['mysqli'], ['curl', 'fileinfo', 'gd', 'intl', 'mbstring', 'openssl', 'zip'], '8.4'),
    downloadUrl: 'https://download.phpbb.com/pub/release/3.3/3.3.20/phpBB-3.3.20.zip',
    downloadFallbacks: ['https://ftp.phpbb-fr.com/public/downloads/3.3/3.3.20/phpBB-3.3.20.zip'],
    expectedSha256: '8542a2ac407051ebaa21546902baa8c6dda67736a5315eec0c2561a95dd68689', payloadHints: ['phpBB3'], setupPath: 'install/app.php', completionFiles: ['config.php'], cleanupPaths: ['install'],
    siteLabel: 'Forum', adminPath: 'adm/', adminLabel: 'Admin control panel'
  },
  {
    id: 'mediawiki', name: 'MediaWiki', category: 'collaboration', version: '1.47.1', license: 'GPL-2.0-or-later',
    description: 'The battle-tested wiki engine that powers Wikipedia.', website: 'https://www.mediawiki.org/', setup: 'automatic', database: true,
    php: php('8.3', '8.4', ['fileinfo', 'intl', 'mbstring', 'mysqli'], ['curl', 'gd', 'openssl', 'sodium', 'zip'], '8.5'),
    downloadUrl: 'https://releases.wikimedia.org/mediawiki/1.47/mediawiki-1.47.1.zip', expectedSha256: 'a4dda091f9fd5fb909b10fda5b24af250d8f9640e72c934e2bcfc98f304bc711', payloadHints: ['mediawiki-1.47.1'], setupPath: 'mw-config/index.php', completionFiles: ['LocalSettings.php'], cleanupPaths: ['mw-config'],
    siteLabel: 'Wiki', adminPath: 'index.php?title=Special:UserLogin', adminLabel: 'Admin login'
  },
  {
    id: 'matomo', name: 'Matomo', category: 'analytics', version: '5.14.4', license: 'GPL-3.0-or-later',
    description: 'Privacy-first, self-hosted web analytics with full data ownership.', website: 'https://matomo.org/', setup: 'browser', database: true,
    php: php('8.1', '8.4', ['curl', 'gd', 'mbstring', 'mysqli', 'openssl', 'pdo_mysql'], ['fileinfo', 'intl', 'sodium', 'zip'], '8.4'),
    downloadUrl: 'https://builds.matomo.org/matomo-5.14.4.zip', expectedSha256: 'a19d1c470d64909dadd5d81f15ff9b76588e5284afde469f2b206e8e13ef8503', payloadHints: ['matomo'], completionFiles: ['config/config.ini.php'],
    siteLabel: 'Analytics'
  },
  {
    id: 'moodle', name: 'Moodle', category: 'learning', version: '5.3.2', license: 'GPL-3.0-or-later',
    description: 'A complete learning-management system for courses and classrooms.', website: 'https://moodle.org/', setup: 'automatic', database: true,
    php: php('8.3', '8.4', ['curl', 'fileinfo', 'gd', 'intl', 'mbstring', 'mysqli', 'openssl', 'sodium', 'zip'], ['opcache'], '8.4'),
    downloadUrl: 'https://packaging.moodle.org/stable503/moodle-5.3.2.zip', expectedSha256: 'aa9450af7b1d17c352b177f2bade6a52d525fcfde3c2d98be781240757b6effb', payloadHints: ['moodle'], webRoot: 'public', setupPath: 'install.php', completionFiles: ['config.php'],
    adminPath: 'login/index.php', adminLabel: 'Admin login'
  },
  {
    id: 'opencart', name: 'OpenCart', category: 'commerce', version: '4.1.0.4', license: 'GPL-3.0-or-later',
    description: 'A lightweight online-store platform with a broad extension market.', website: 'https://www.opencart.com/', setup: 'automatic', database: true,
    php: php('8.1', '8.3', ['curl', 'fileinfo', 'gd', 'mbstring', 'mysqli', 'openssl', 'zip'], ['intl', 'sodium'], '8.4'),
    downloadUrl: 'https://github.com/opencart/opencart/releases/download/4.1.0.4/opencart-4.1.0.4.zip', expectedSha256: 'cdef537f5a0a7e1b4ddbe16f589dd2e80b10150a09bfbe93ce76ef2d5c3218c0', payloadHints: ['upload'], setupPath: 'install/index.php', completionFiles: ['config.php', 'admin/config.php'], cleanupPaths: ['install'],
    siteLabel: 'Store', adminPath: 'admin/', adminLabel: 'Admin'
  },
  {
    id: 'prestashop', name: 'PrestaShop', category: 'commerce', version: '9.2.2', license: 'OSL-3.0',
    description: 'A full-featured open-source ecommerce platform.', website: 'https://www.prestashop-project.org/', setup: 'automatic', database: true,
    php: php('8.1', '8.4', ['curl', 'fileinfo', 'gd', 'intl', 'mbstring', 'mysqli', 'openssl', 'pdo_mysql', 'zip'], ['opcache']),
    downloadUrl: 'https://assets.prestashop3.com/dst/edition/corporate/9.2.2-7.0/prestashop_edition_classic_version_9.2.2-7.0.zip', expectedSha256: '05bc1506ff79b280ee25c4f30e995521354d865042054ebb64235b916fc9ba6b', payloadHints: [], nestedArchive: 'prestashop.zip', setupPath: 'index.php', completionFiles: ['app/config/parameters.php'], cleanupPaths: ['install'],
    siteLabel: 'Store', adminPath: 'admin-dev/', adminLabel: 'Admin'
  },
  {
    id: 'freshrss', name: 'FreshRSS', category: 'collaboration', version: '1.31.0', license: 'AGPL-3.0-or-later',
    description: 'A fast, privacy-friendly feed reader for your own server.', website: 'https://freshrss.org/', setup: 'automatic', database: true,
    php: php('8.2', '8.4', ['curl', 'fileinfo', 'mbstring', 'pdo_mysql'], ['gd', 'intl', 'zip']),
    downloadUrl: 'https://github.com/FreshRSS/FreshRSS/archive/refs/tags/1.31.0.zip', expectedSha256: '33db641bec0127c7b71b0378de36eb540ddb8fa53eca4fe3a56d053e564fe08d', payloadHints: ['FreshRSS-1.31.0'], webRoot: 'p', setupPath: 'i/index.php', completionFiles: ['data/config.php'],
    siteLabel: 'Reader'
  },
  {
    id: 'piwigo', name: 'Piwigo', category: 'gallery', version: '16.5.0', license: 'GPL-2.0-or-later',
    description: 'A polished photo-gallery manager for personal and professional libraries.', website: 'https://piwigo.org/', setup: 'browser', database: true,
    php: php('8.1', '8.3', ['gd', 'mbstring', 'mysqli'], ['curl', 'exif', 'fileinfo', 'openssl', 'zip'], '8.4'),
    downloadUrl: 'https://piwigo.org/download/dlcounter.php?code=16.5.0', expectedSha256: '09bffe6274c19fdfe007ce52af9a09e9f453ac86ee965a9bb58df4ed86a1e1fa', payloadHints: ['piwigo'], setupPath: 'install.php', completionFiles: ['local/config/database.inc.php'],
    siteLabel: 'Gallery', adminPath: 'admin.php', adminLabel: 'Admin'
  },
  {
    id: 'gitlist', name: 'GitList', category: 'developer', version: '2.0.0', license: 'BSD-3-Clause',
    description: 'An elegant Git repository browser for local projects — the easy PHP stand-in for a GitHub-style code host.', website: 'https://github.com/klaussilveira/gitlist', setup: 'automatic', account: false, database: false,
    php: php('8.1', '8.4', ['mbstring', 'openssl', 'fileinfo'], ['intl', 'zip']),
    downloadUrl: 'https://github.com/klaussilveira/gitlist/releases/download/2.0.0/gitlist-2.0.0.zip', expectedSha256: '06df38598c7e6f8ceb62e09efc0849960dc8f8e4a8a6f4719624c82e5a21fdf7', payloadHints: [], webRoot: 'public', completionFiles: ['config/config.yml'],
    siteLabel: 'Repositories'
  },
  {
    id: 'privatebin', name: 'PrivateBin', category: 'developer', version: '2.1.1', license: 'Zlib',
    description: 'A minimalist encrypted pastebin. No database and no accounts — share notes locally like Pastebin, privately.', website: 'https://privatebin.info/', setup: 'automatic', account: false, database: false,
    php: php('8.1', '8.4', ['mbstring', 'openssl'], ['gd']),
    downloadUrl: 'https://github.com/PrivateBin/PrivateBin/archive/refs/tags/2.1.1.zip', expectedSha256: '146a2dc0742b9772860a645000f2d1f4198aa1757a298c47844991d0ff457985', payloadHints: ['PrivateBin-2.1.1'], completionFiles: ['cfg/conf.php'],
    siteLabel: 'Pastes'
  }
]

export function catalogDownloadUrls(app: Pick<InternalPreinstalledApp, 'downloadUrl' | 'downloadFallbacks'>): string[] {
  return [...new Set([app.downloadUrl, ...(app.downloadFallbacks ?? [])].map((url) => url.trim()).filter(Boolean))]
}

export function joinSiteUrl(base: string, path = ''): string {
  const root = base.endsWith('/') ? base : `${base}/`
  if (!path) return root
  return new URL(path.replace(/^\//, ''), root).toString()
}

export function catalogConnectionLinks(
  app: Pick<InternalPreinstalledApp, 'siteLabel' | 'adminPath' | 'adminLabel'> | undefined,
  siteUrl: string,
  extras?: { adminPath?: string; setupUrl?: string }
): Array<{ label: string; url: string }> {
  const site = joinSiteUrl(siteUrl)
  const links: Array<{ label: string; url: string }> = [{ label: app?.siteLabel || 'Website', url: site }]
  const adminPath = extras?.adminPath || app?.adminPath
  if (adminPath) {
    const adminUrl = joinSiteUrl(siteUrl, adminPath)
    if (adminUrl !== site) links.push({ label: app?.adminLabel || 'Admin', url: adminUrl })
  }
  if (extras?.setupUrl && !links.some((item) => item.url === extras.setupUrl)) {
    links.push({ label: 'Setup', url: extras.setupUrl })
  }
  return links
}

export function publicPreinstalledAppCatalog(): PreinstalledAppCatalogItem[] {
  return PREINSTALLED_APP_CATALOG.map(({ downloadUrl: _downloadUrl, downloadFallbacks: _downloadFallbacks, expectedSha256: _expectedSha256, payloadHints: _payloadHints, webRoot: _webRoot, setupPath: _setupPath, completionFiles: _completionFiles, completionDirectories: _completionDirectories, cleanupPaths: _cleanupPaths, nestedArchive: _nestedArchive, siteLabel: _siteLabel, adminPath: _adminPath, adminLabel: _adminLabel, ...item }) => ({
    ...item,
    setupSummary: item.setup === 'automatic'
      ? 'WeebX completes the official installer automatically.'
      : 'WeebX prepares the server, then you finish the app’s own installer in the browser.',
    php: { ...item.php, requiredExtensions: [...item.php.requiredExtensions], recommendedExtensions: [...item.php.recommendedExtensions] }
  }))
}

export function findPreinstalledApp(id: string): InternalPreinstalledApp | undefined {
  return PREINSTALLED_APP_CATALOG.find((item) => item.id === id)
}

/** GitList shells out to git.exe and the official zip ships an incomplete Symfony vendor tree. */
export function catalogRuntimePolicy(id: string): { openBasedir: boolean; disableDangerousFunctions: boolean; customIni: string } {
  if (id === 'gitlist') {
    return {
      openBasedir: false,
      disableDangerousFunctions: false,
      customIni: 'error_reporting=E_ALL & ~E_DEPRECATED'
    }
  }
  return { openBasedir: true, disableDangerousFunctions: true, customIni: '' }
}
