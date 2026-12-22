<?php
declare(strict_types=1);

require_once __DIR__ . DIRECTORY_SEPARATOR . '_internal' . DIRECTORY_SEPARATOR . 'http-security.php';
require_once __DIR__ . DIRECTORY_SEPARATOR . '_internal' . DIRECTORY_SEPARATOR . 'download-stats.php';

$cspNonce = base64_encode(random_bytes(18));
sendBrowserSecurityHeaders("default-src 'self'; script-src 'self' 'nonce-{$cspNonce}'; script-src-attr 'none'; style-src 'self' https://fonts.googleapis.com; style-src-attr 'none'; img-src 'self' data:; connect-src 'self'; font-src 'self' https://fonts.gstatic.com; media-src 'none'; object-src 'none'; child-src 'none'; worker-src 'none'; manifest-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests", 'strict-origin-when-cross-origin');
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-store, max-age=0');
$method = enforceReadOnlyRequestMethod();

function e(?string $value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function pickDownload(string $dir, array $allowedNames): ?array
{
    if (!is_dir($dir)) {
        return null;
    }
    foreach ($allowedNames as $name) {
        $path = $dir . DIRECTORY_SEPARATOR . $name;
        if (is_file($path)) {
            return describeDownload($path);
        }
    }
    return null;
}

function describeDownload(string $path): array
{
    return [
        'name' => basename($path),
        'href' => 'download.php?file=' . rawurlencode(basename($path)),
        'size' => formatSize((int) filesize($path)),
        'mtime' => date('Y-m-d', (int) filemtime($path)),
    ];
}

function formatSize(int $bytes): string
{
    if ($bytes < 1024) return $bytes . ' B';
    if ($bytes < 1048576) return number_format($bytes / 1024, 1) . ' KB';
    if ($bytes < 1073741824) return number_format($bytes / 1048576, 1) . ' MB';
    return number_format($bytes / 1073741824, 2) . ' GB';
}

function assetUrl(string $relativePath): string
{
    $fullPath = __DIR__ . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $relativePath);
    $version = is_file($fullPath) ? (string) filemtime($fullPath) : '1';
    return $relativePath . '?v=' . rawurlencode($version);
}

$version = '2.3.0';
$filesDir = __DIR__ . DIRECTORY_SEPARATOR . 'Files';
$msi = pickDownload($filesDir, ['WeebX-Installer-x64.msi']);
$zip = pickDownload($filesDir, ['WeebX.zip', 'WeebX-Portable.zip']);
$downloadStats = publicDownloadStats();
$uniqueDownloads = (int) $downloadStats['uniqueDownloads'];
?>
<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>WeebX — Modern XAMPP Alternative for Windows</title>
    <meta name="description" content="Download WeebX <?= e($version) ?>, a modern XAMPP alternative for Windows with Apache, MariaDB, patched PHP 8.2–8.6, and one-click apps such as WordPress, Drupal, and Moodle.">
    <meta name="keywords" content="WeebX, local web hosting stack manager, XAMPP alternative, Windows web server, Apache, PHP, MariaDB, phpMyAdmin, WordPress, one-click apps">
    <meta name="author" content="JadaDev">
    <meta name="application-name" content="WeebX">
    <meta name="robots" content="index, follow, max-image-preview:large">
    <meta name="theme-color" content="#06080d">
    <meta name="color-scheme" content="dark">
    <link rel="canonical" href="https://weebx.jadadev.com/">
    <link rel="icon" type="image/png" href="assets/weebx-logo.png">
    <link rel="apple-touch-icon" href="assets/weebx-logo.png">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700;800&family=Inter:wght@400;500;600&display=swap">
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700;800&family=Inter:wght@400;500;600&display=swap" media="print" id="weebx-fonts">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="WeebX">
    <meta property="og:title" content="WeebX — Local Web Hosting Stack Manager">
    <meta property="og:description" content="A polished XAMPP alternative with five current PHP branches, Apache, MariaDB, one-click open-source apps, and crash recovery.">
    <meta property="og:url" content="https://weebx.jadadev.com/">
    <meta property="og:image" content="https://weebx.jadadev.com/assets/weebx-logo.png">
    <meta property="og:image:alt" content="WeebX blue and violet logo">
    <meta property="og:image:width" content="1280">
    <meta property="og:image:height" content="1280">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="WeebX — Modern XAMPP Alternative for Windows">
    <meta name="twitter:description" content="Apache, MariaDB, patched PHP 8.2–8.6, and one-click apps such as WordPress and Drupal.">
    <meta name="twitter:image" content="https://weebx.jadadev.com/assets/weebx-logo.png">
    <link rel="stylesheet" href="<?= e(assetUrl('assets/style.css')) ?>">
    <script type="application/ld+json" nonce="<?= e($cspNonce) ?>">
    {"@context":"https://schema.org","@type":"SoftwareApplication","name":"WeebX","applicationCategory":"DeveloperApplication","operatingSystem":"Windows 10, Windows 11","softwareVersion":"<?= e($version) ?>","description":"A local web hosting stack manager with Apache, PHP, MariaDB, and one-click open-source apps for Windows.","url":"https://weebx.jadadev.com/","image":"https://weebx.jadadev.com/assets/weebx-logo.png","author":{"@type":"Organization","name":"JadaDev"},"offers":{"@type":"Offer","price":"0","priceCurrency":"USD"}}
    </script>
    <script src="<?= e(assetUrl('assets/site.js')) ?>" defer nonce="<?= e($cspNonce) ?>"></script>
</head>
<body>
<header class="topbar">
    <a class="brand" href="/" aria-label="WeebX home">
        <img src="assets/weebx-logo.png" alt="WeebX logo">
        <span><strong>WeebX</strong><small>Hosting Stack Manager</small></span>
    </a>
    <nav aria-label="Primary navigation">
        <a href="#features">Features</a>
        <a href="#apps">Apps</a>
        <a href="#stack">Stack</a>
        <a href="#security">Security</a>
        <a href="#download">Download</a>
        <a href="#legal">Legal</a>
    </nav>
    <a class="nav-github" href="https://github.com/JadaDev/WeebX" rel="noopener noreferrer">View on GitHub <span>↗</span></a>
</header>

<main id="top">
    <section class="hero section-shell">
        <div class="hero-copy">
            <span class="eyebrow"><i></i> BUILT FOR WINDOWS HOSTING</span>
            <h1>Local Web Hosting<br><em>Stack Manager.</em></h1>
            <p class="lead">Run Apache, PHP, MariaDB and phpMyAdmin from one focused control panel—with one-click apps, isolated per-site runtimes, least-privilege database identities, a hardened Live / Production profile, safer updates, and automatic crash recovery.</p>
            <div class="hero-actions">
                <?php if ($msi): ?>
                    <a class="button primary download-trigger" href="<?= e($msi['href']) ?>" data-file="<?= e($msi['name']) ?>">Download for Windows <span>↓</span></a>
                <?php else: ?>
                    <span class="button primary disabled">Installer coming soon</span>
                <?php endif; ?>
                <a class="button ghost" href="#features">Explore features</a>
            </div>
            <div class="trust-row"><span>✓ Free &amp; open source</span><span>✓ Windows 10/11 x64</span><span>✓ Version <?= e($version) ?></span><span class="download-proof"><b data-download-count><?= number_format($uniqueDownloads) ?></b> developers downloaded WeebX</span></div>
        </div>

        <figure class="product-preview" aria-label="WeebX dashboard preview">
                    <div class="preview-window">
                        <div class="preview-bar"><div class="dots"><i></i><i></i><i></i></div><span class="title">WeebX Control Panel</span></div>
                        <img class="preview-screenshot" src="<?= e(assetUrl('assets/dashboard-preview.jpg')) ?>" width="1600" height="860" alt="WeebX Control Panel dashboard showing Apache and MariaDB services running, PHP version selector, and site management interface">
                    </div>
                    <figcaption>One calm control plane for your complete hosting stack.</figcaption>
                </figure>
    </section>

    <section class="signal-strip" aria-label="Included technologies">
        <span>Apache 2.4.72</span><i></i><span>PHP 8.2 – 8.6</span><i></i><span>MariaDB 12.3.4</span><i></i><span>16 one-click apps</span><i></i><span>phpMyAdmin 5.2.3</span><i></i><span>Virtual Hosts</span>
    </section>

    <section id="features" class="section-shell content-section">
        <div class="section-heading"><span>EVERYTHING IN ONE PLACE</span><h2>Web hosting without the friction.</h2><p>Develop locally, then run production websites from the same focused Windows control plane.</p></div>
        <div class="feature-grid">
            <article class="feature-card featured"><div class="feature-icon">◫</div><span>CONTROL</span><h3>Start, stop, recover.</h3><p>Manage Apache and MariaDB independently or together. Optional crash recovery restarts either service after the delay you choose.</p><div class="mini-service-pair"><div class="mini-status"><i></i><b>Apache is running</b><small>2.4.72 · Auto-restart on</small></div><div class="mini-status"><i></i><b>MariaDB is running</b><small>12.3.4 · Loopback only</small></div></div></article>
            <article class="feature-card"><div class="feature-icon">▣</div><span>APPS</span><h3>One-click applications.</h3><p>Install WordPress, Drupal, Moodle, GitList, PrivateBin, and 11 more official open-source apps into dated folders with clean subdomains. localhost keeps serving the main site. Point DNS at this host and Apache matches that virtual host.</p></article>
            <article class="feature-card"><div class="feature-icon">&lt;/&gt;</div><span>PHP</span><h3>Switch versions cleanly.</h3><p>Use bundled builds, move your server and sites to a newer patch in one step, or validate and import your own PHP ZIP.</p></article>
            <article class="feature-card"><div class="feature-icon">⌂</div><span>ISOLATED SITES</span><h3>One policy per website.</h3><p>Give every host its own PHP version, extensions, php.ini, sessions, temporary storage, upload limits, logs, database user, and NTFS permission policy.</p></article>
            <article class="feature-card"><div class="feature-icon">⌁</div><span>PORTABLE</span><h3>Your projects stay yours.</h3><p>Keep websites, MariaDB data, and your own configuration through updates, or pack the whole environment when you need to move it.</p></article>
            <article class="feature-card"><div class="feature-icon">⚙</div><span>MODULES</span><h3>Configure visually.</h3><p>Search and toggle PHP and Apache modules, edit core configuration, and validate changes before they go live.</p></article>
            <article class="feature-card"><div class="feature-icon">◎</div><span>REMOTE HOSTS</span><h3>At home over RDP and VNC.</h3><p>The panel adapts to small remote desktops down to 720 × 520 and draws in software on Remote Desktop. Ports and detailed service logs stay one click away.</p></article>
            <article class="feature-card"><div class="feature-icon">⌾</div><span>SECURITY</span><h3>Safe defaults, visible choices.</h3><p>Switch from Development to Live / Production, see password severity by environment, and apply guided NTFS permission presets.</p></article>
        </div>
    </section>

    <section id="apps" class="section-shell apps-showcase" aria-label="WeebX pre-installed applications">
        <div class="apps-intro">
            <div class="section-heading">
                <span>ONE-CLICK APPLICATIONS</span>
                <h2>Your next site,<br>ready in minutes.</h2>
                <p>Browse a curated library of 16 official open-source apps. WeebX downloads the package, creates the website, PHP profile, HTTPS certificate, and least-privilege database identity, then keeps a persistent audit trail.</p>
            </div>
            <ul class="apps-points">
                <li><b>Official sources only</b><span>SHA-256-pinned archives from each project’s own distribution host. Path traversal and oversized extracts are rejected; failed installs roll back.</span></li>
                <li><b>Matching runtime, already chosen</b><span>Compatible PHP versions, required modules locked on, optional modules selectable, and Production or Development policy per app.</span></li>
                <li><b>Isolated by default</b><span>Side sites get a reserved <code>.localhost</code> DNS host. Thirteen apps finish automatically, including GitList and PrivateBin. Matomo, ProcessWire, MyBB, and Piwigo open at their own local setup screen.</span></li>
            </ul>
        </div>
        <figure class="apps-preview-shot">
                    <div class="preview-bar"><div class="dots"><i></i><i></i><i></i></div><span class="title">WeebX · Pre-installed apps</span></div>
                    <img src="<?= e(assetUrl('assets/apps-preview.jpg')) ?>" width="1600" height="862" alt="WeebX Pre-installed apps library showing WordPress, Joomla, Drupal, MediaWiki, Moodle, PrestaShop and 11 more apps ready to install">
                    <figcaption>The in-app library: search, filter by category, then install into localhost or a separate local domain.</figcaption>
                </figure>
        <div class="apps-catalog-strip" aria-label="Applications included with WeebX">
            <article><b>WP</b><span>WordPress</span><small>CMS · auto setup</small></article>
            <article><b>J!</b><span>Joomla!</span><small>CMS · auto setup</small></article>
            <article><b>Dr</b><span>Drupal</span><small>CMS · auto setup</small></article>
            <article><b>Gr</b><span>Grav</span><small>CMS · auto setup</small></article>
            <article><b>PW</b><span>ProcessWire</span><small>CMS · manual finish</small></article>
            <article><b>MB</b><span>MyBB</span><small>Community · manual finish</small></article>
            <article><b>BB</b><span>phpBB</span><small>Community · auto setup</small></article>
            <article><b>MW</b><span>MediaWiki</span><small>Collaboration · auto setup</small></article>
            <article><b>Ma</b><span>Matomo</span><small>Analytics · manual finish</small></article>
            <article><b>Md</b><span>Moodle</span><small>Learning · auto setup</small></article>
            <article><b>OC</b><span>OpenCart</span><small>Commerce · auto setup</small></article>
            <article><b>PS</b><span>PrestaShop</span><small>Commerce · auto setup</small></article>
            <article><b>FR</b><span>FreshRSS</span><small>Collaboration · auto setup</small></article>
            <article><b>Pi</b><span>Piwigo</span><small>Gallery · manual finish</small></article>
            <article><b>GL</b><span>GitList</span><small>Developer · auto setup</small></article>
            <article><b>PB</b><span>PrivateBin</span><small>Developer · auto setup</small></article>
        </div>
        <ol class="apps-flow">
            <li><small>01</small><b>Choose the website</b><span>Dedicated virtual host, or the main site in htdocs\main-site. Optionally empty the main site first; otherwise matching files are replaced.</span></li>
            <li><small>02</small><b>Match PHP and the database</b><span>Required modules stay on. WeebX creates a unique MariaDB login scoped to one database, with a Windows-encrypted password.</span></li>
            <li><small>03</small><b>Install, then open</b><span>Automatic apps finish through their official installer. Guided apps stay local-only until setup files exist, then the installer is removed. Installed apps can reveal DNS and database details.</span></li>
        </ol>
    </section>

    <section class="section-shell php-manager-showcase" aria-label="WeebX PHP version manager preview">
        <div class="section-heading"><span>PHP VERSION CONTROL</span><h2>Install, validate, and switch<br>without rebuilding your stack.</h2><p>The preview mirrors the real WeebX <?= e($version) ?> PHP manager: isolated versions, environment profiles, official release discovery, and guided manual import.</p></div>
        <figure class="php-manager-window">
                    <div class="preview-bar"><div class="dots"><i></i><i></i><i></i></div><span class="title">WeebX · PHP Version Manager</span></div>
                    <img class="preview-screenshot" src="<?= e(assetUrl('assets/php-versions-preview.jpg')) ?>" width="1600" height="855" alt="WeebX PHP Version Manager showing PHP 8.2 through 8.6 installed with version switching and environment profiles">
                    <figcaption><span>Automatic</span> reads official PHP Windows metadata and verifies SHA-256. <span>Manual / advanced</span> validates PHP 8.2+, x64, NTS, CGI, and extensions before installation.</figcaption>
                </figure>
    </section>

    <section class="section-shell isolation-showcase" aria-label="WeebX isolated site profile preview">
        <div class="section-heading"><span>ISOLATED SITE PROFILES</span><h2>Each website gets<br>its own operating policy.</h2><p>Choose exactly how one site runs without changing every other project in the stack.</p></div>
        <figure class="isolation-window">
                    <div class="preview-bar"><div class="dots"><i></i><i></i><i></i></div><span class="title">WeebX · Isolated Site Profile</span></div>
                    <img class="preview-screenshot" src="<?= e(assetUrl('assets/isolation-preview.jpg')) ?>" width="980" height="890" alt="WeebX Isolated Site Profile showing PHP version selection, environment profiles, extensions, and security boundaries for a site">
                    <figcaption>Advanced when you need it, safe by default. Credentials are Windows-encrypted, reveal only after confirmation, and never travel inside a Portal export.</figcaption>
                </figure>
    </section>

    <section id="stack" class="section-shell stack-section">
        <div class="stack-copy"><span class="eyebrow"><i></i> CURRENT RUNTIME</span><h2>A complete stack.<br><em>Ready when you are.</em></h2><p>WeebX brings the familiar local-server pieces together without hiding their configuration files or locking your work into a proprietary format. MariaDB is the community-developed open-source fork of MySQL; it keeps the familiar protocol and PHP drivers while WeebX uses the accurate MariaDB name throughout the interface.</p><ul><li>Multiple supported PHP versions</li><li>One-click open-source apps with isolated PHP and database identities</li><li>Per-site PHP, extensions, storage, logs, and limits</li><li>Least-privilege MariaDB users per site</li><li>Apache module, php.ini, and NTFS permission controls</li><li>Built-in local-only phpMyAdmin access</li></ul></div>
        <div class="stack-grid">
            <article><small>WEB SERVER</small><b>Apache</b><strong>2.4.72</strong></article>
            <article><small>DATABASE</small><b>MariaDB</b><strong>12.3.4</strong></article>
            <article><small>DATABASE UI</small><b>phpMyAdmin</b><strong>5.2.3</strong></article>
            <article class="php-stack-card"><small>LANGUAGE RUNTIMES</small><b>PHP</b><strong>8.2.37 / 8.3.38 / 8.4.29<br>8.5.14 / 8.6.1</strong><span>The latest patch release of every maintained branch, including the December 2026 security fixes.</span></article>
        </div>
    </section>

    <section id="security" class="section-shell security-section">
        <div class="security-spotlight">
            <div class="security-copy">
                <span class="eyebrow"><i></i> SECURITY-FIRST PHP RUNTIME</span>
                <div class="security-kicker"><span>PATCHED</span><small>WeebX <?= e($version) ?></small></div>
                <h2>Do not build on<br><em>yesterday's PHP.</em></h2>
                <p>WeebX <?= e($version) ?> bundles the December 2026 PHP releases, which also carry the November fix for memory corruption in PHP-CGI. Pick the branch your project needs without falling back to an older, unpatched build.</p>
                <div class="security-actions">
                    <a class="button primary" href="#download">Get the patched stack <span>&darr;</span></a>
                    <a class="security-source" href="https://www.php.net/ChangeLog-8.php" target="_blank" rel="noopener noreferrer">Read the official PHP changelog <span>&nearr;</span></a>
                </div>
            </div>
            <div class="php-version-panel" aria-label="PHP versions included with WeebX">
                <div class="version-panel-head"><span>INCLUDED PHP BUILDS</span><b>Windows x64 NTS</b></div>
                <div class="php-version-grid">
                    <article><small>PHP 8.2</small><strong>8.2.37</strong><span><i></i> Patched</span></article>
                    <article><small>PHP 8.3</small><strong>8.3.38</strong><span><i></i> Patched</span></article>
                    <article><small>PHP 8.4</small><strong>8.4.29</strong><span><i></i> Patched</span></article>
                    <article><small>PHP 8.5</small><strong>8.5.14</strong><span><i></i> Patched</span></article>
                    <article><small>PHP 8.6</small><strong>8.6.1</strong><span><i></i> New branch</span></article>
                </div>
                <div class="cve-row">
                    <a href="https://github.com/php/php-src/security/advisories/GHSA-5j3f-64r7-f564" target="_blank" rel="noopener noreferrer"><small>FIX INCLUDED</small><b>CVE-2026-129538</b><span>PHP-CGI PATH_INFO memory corruption &nearr;</span></a>
                    <a href="https://github.com/php/php-src/security/advisories/GHSA-8w5p-3fr7-83xp" target="_blank" rel="noopener noreferrer"><small>FIX INCLUDED</small><b>CVE-2026-128988</b><span>Shell escaping bypass &nearr;</span></a>
                </div>
            </div>
        </div>
        <aside class="php-risk-note">
            <div class="risk-icon" aria-hidden="true">!</div>
            <div><span>THE RISK OF OLD PHP</span><h3>An outdated web server can become an attack path.</h3><p>Unpatched affected PHP workers serving web requests may allow an unauthenticated attacker to execute code, access data available to that worker, or cause denial of service. PHP identifies Apache <code>mod_php</code> as the highest-risk setup. PHP 8.1 and older are no longer supported upstream, and PHP 8.2 security support ends on December 31, 2026; a vendor may provide backports, but moving to a supported patched branch is the safer default.</p></div>
            <a href="#download">Upgrade with WeebX <span>&rarr;</span></a>
        </aside>
        <p class="security-footnote">WeebX starts in Development, lets the user choose an empty or non-empty MariaDB password, and makes the risk visible with environment-aware warnings. Isolated site profiles separate PHP configuration, writable storage, logs, limits, permissions, and database identities; credentials are Windows-encrypted and never exported. Before public hosting, switch each site to Live / Production and resolve every password warning. MariaDB stays on loopback, phpMyAdmin and diagnostics remain local-only, directory listings are disabled, and PHP session upload progress is disabled. Site profiles are defense in depth under one Windows account—hostile multi-tenant workloads still require separate accounts, containers, VMs, or hosts. Public hosting also requires trusted TLS, firewall policy, application hardening, backups, monitoring, and prompt updates.</p>
    </section>

    <section id="download" class="section-shell download-section">
        <div class="section-heading"><span>GET WEEBX <?= e($version) ?></span><h2>Choose how you want to run it.</h2><p>Every download requires acceptance of the Terms of Use and Privacy Policy.</p><div class="community-count"><strong data-download-count><?= number_format($uniqueDownloads) ?></strong><span>anonymous browser<?= $uniqueDownloads === 1 ? '' : 's' ?> downloaded WeebX</span></div></div>
        <div class="download-grid">
            <article class="download-card recommended">
                <span class="recommendation">RECOMMENDED</span><div class="package-icon">▣</div><small>WINDOWS INSTALLER</small><h3>MSI package</h3><p>A branded WeebX wizard: accept the license, choose the install folder, then Next through matching setup pages with Start menu and desktop shortcuts.</p>
                <?php if ($msi): ?><div class="file-meta"><span><?= e($msi['size']) ?></span><span>Updated <?= e($msi['mtime']) ?></span><span><b data-file-download-count="<?= e($msi['name']) ?>"><?= number_format((int) ($downloadStats['files'][$msi['name']]['downloads'] ?? 0)) ?></b> downloads</span></div><a class="button primary download-trigger" href="<?= e($msi['href']) ?>" data-file="<?= e($msi['name']) ?>">Download MSI <span>↓</span></a><?php else: ?><span class="button disabled">MSI not uploaded yet</span><?php endif; ?>
            </article>
            <article class="download-card">
                <div class="package-icon">◇</div><small>PORTABLE ARCHIVE</small><h3>ZIP package</h3><p>Unpack to a folder and run without a normal installer. Ideal for portable environments.</p>
                <?php if ($zip): ?><div class="file-meta"><span><?= e($zip['size']) ?></span><span>Updated <?= e($zip['mtime']) ?></span><span><b data-file-download-count="<?= e($zip['name']) ?>"><?= number_format((int) ($downloadStats['files'][$zip['name']]['downloads'] ?? 0)) ?></b> downloads</span></div><a class="button download-trigger" href="<?= e($zip['href']) ?>" data-file="<?= e($zip['name']) ?>">Download ZIP <span>↓</span></a><?php else: ?><span class="button disabled">ZIP not uploaded yet</span><?php endif; ?>
            </article>
        </div>
        <p class="download-note">Before installing or updating, back up important projects and databases. WeebX is provided without warranty.</p>
    </section>

    <section id="legal" class="section-shell legal-section">
        <div class="section-heading"><span>POLICIES &amp; TERMS</span><h2>Clear terms, in plain language.</h2><p>Effective October 25, 2026. Please review these terms before downloading or using WeebX.</p></div>
        <div class="legal-list">
            <details id="terms" open><summary><span>01</span><div><b>Terms of Use</b><small>License, responsibility, warranties, and limitations</small></div><i>+</i></summary><div class="legal-copy"><p>By downloading, installing, or using WeebX, you agree to these terms. If you do not agree, do not download or use the software.</p><p>WeebX source code is offered under the MIT License. You may use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies subject to that license and its copyright notice. Components bundled with or downloaded by WeebX remain subject to their own licenses.</p><p>You are responsible for your projects, databases, passwords, backups, firewall rules, port exposure, hosts-file changes, and compliance with laws that apply to your use. Do not use WeebX to host or distribute unlawful, harmful, infringing, or unauthorized material, or to interfere with systems you do not own or have permission to test.</p><p>The software is provided “as is,” without warranties of any kind. To the maximum extent permitted by law, the authors and contributors are not liable for data loss, downtime, lost profits, security incidents, or other damages arising from use or inability to use WeebX. Some jurisdictions do not allow every exclusion, so those limits apply only as far as legally permitted.</p></div></details>
            <details id="privacy"><summary><span>02</span><div><b>Privacy Policy</b><small>Website logs, local data, and network requests</small></div><i>+</i></summary><div class="legal-copy"><p>This website does not include account registration, advertising trackers, analytics scripts, or marketing cookies. The download-consent choice is handled in your browser and is not submitted to us by this page.</p><p>When a download begins, WeebX sets one strictly necessary, HTTP-only identifier cookie for up to one year. The server stores only a one-way hash of that random identifier so repeat downloads from the same browser do not inflate the public “people downloaded” count. The counter does not use the identifier to track browsing activity, and it does not store an IP address in its counter data. Clearing cookies or using another browser or device may create another anonymous count.</p><p>Like most hosted websites, the web server or hosting provider may separately process standard request data such as IP address, browser type, requested URL, referrer, timestamp, and download activity for delivery, security, and operational logging. Retention and access may also be governed by the hosting provider.</p><p>WeebX is designed to keep project files, configuration, credentials, and database content on your Windows device. It does not intentionally upload that content to JadaDev. When you request a component install or open an external documentation link, your device may connect to the relevant third-party provider, whose privacy terms then apply.</p><p>Do not place sensitive data in a publicly reachable document root. Protect database credentials, review enabled modules, and restrict network access according to your environment.</p></div></details>
            <details id="download-policy"><summary><span>03</span><div><b>Download &amp; Update Policy</b><small>Backups, compatibility, and release files</small></div><i>+</i></summary><div class="legal-copy"><p>Release files are provided for supported 64-bit Windows environments. Compatibility can vary with Windows updates, security software, occupied ports, permissions, and third-party runtime changes.</p><p>Normal WeebX updates are designed to preserve websites and MariaDB data, but no update process can replace a verified backup. Back up important data before installing, updating, relocating, repairing, or uninstalling a runtime. Download files only from the official WeebX site or repository.</p><p>Versions, included components, release availability, and support may change. Preview runtimes may be less stable and should not be used for critical work.</p></div></details>
            <details id="third-party"><summary><span>04</span><div><b>Third-Party Software &amp; Trademarks</b><small>Independent projects and licenses</small></div><i>+</i></summary><div class="legal-copy"><p>Apache HTTP Server, PHP, MariaDB, phpMyAdmin, Windows, XAMPP, and other named products belong to their respective owners and are governed by their respective licenses and policies. Their inclusion or mention does not imply endorsement.</p><p>WeebX is an independent hosting stack manager and is not affiliated with, sponsored by, or endorsed by Apache Friends or the XAMPP project. “XAMPP” is used only to describe product category and compatibility expectations.</p></div></details>
        </div>
    </section>
</main>

<footer>
    <div class="footer-main section-shell"><div class="footer-brand"><img src="assets/weebx-logo.png" alt=""><div><strong>WeebX</strong><p>A local web hosting stack manager for Windows.</p></div></div><div class="footer-links"><div><b>Product</b><a href="#features">Features</a><a href="#apps">Pre-installed apps</a><a href="#stack">Included stack</a><a href="#security">PHP security</a><a href="#download">Downloads</a></div><div><b>Legal</b><a href="#terms">Terms of Use</a><a href="#privacy">Privacy Policy</a><a href="#download-policy">Download Policy</a></div><div><b>Community</b><a href="https://github.com/JadaDev/WeebX" rel="noopener noreferrer">GitHub</a><a href="https://github.com/JadaDev/WeebX/issues" rel="noopener noreferrer">Report an issue</a><a href="https://github.com/JadaDev/WeebX/blob/main/LICENSE" rel="noopener noreferrer">MIT License</a></div></div></div>
    <div class="footer-bottom section-shell"><span>© <?= date('Y') ?> JadaDev. WeebX <?= e($version) ?>.</span><small>WeebX is an independent XAMPP alternative for Windows and is not affiliated with Apache Friends or the XAMPP project.</small></div>
</footer>

<dialog class="consent-dialog" id="download-consent" aria-labelledby="consent-title">
    <div class="consent-head"><div class="consent-logo"><img src="assets/weebx-logo.png" alt=""></div><div><span>ONE LAST STEP</span><h2 id="consent-title">Review before downloading</h2></div><button type="button" class="dialog-close" aria-label="Close download dialog">×</button></div>
    <p class="consent-intro">You are about to download <strong id="consent-file">WeebX</strong>. Please confirm that you understand the usage terms.</p>
    <div class="consent-summary"><div><b>Hosting and development software</b><span>Back up important projects and databases before making runtime changes.</span></div><div><b>Provided without warranty</b><span>You are responsible for configuration, credentials, security, and lawful use.</span></div></div>
    <label class="consent-check"><input type="checkbox" id="accept-terms"><span><i>✓</i></span><b>I have read and agree to the <a href="#terms" data-close-consent>Terms of Use</a>.</b></label>
    <label class="consent-check"><input type="checkbox" id="accept-privacy"><span><i>✓</i></span><b>I have read and acknowledge the <a href="#privacy" data-close-consent>Privacy Policy</a>.</b></label>
    <div class="consent-actions"><button type="button" class="button ghost dialog-cancel">Cancel</button><button type="button" class="button primary consent-download" disabled>Agree &amp; download <span>↓</span></button></div>
    <small class="consent-note">Your acceptance is used only to continue this download and is not sent by this page.</small>
</dialog>

<a id="wxb-scroll-top" class="wxb-scroll-top" href="#top" aria-label="Back to top">&#8593;</a>
<script nonce="<?= e($cspNonce) ?>">
(function(){
  // Applied here because the security policy blocks inline onload attributes.
  var fonts=document.getElementById('weebx-fonts');
  if(fonts)fonts.media='all';
  var el=document.getElementById('wxb-scroll-top');
  if(!el)return;
  el.addEventListener('click',function(e){
    e.preventDefault();
    window.scrollTo({top:0,behavior:'smooth'});
  });
})();
</script>
</body>
</html>
