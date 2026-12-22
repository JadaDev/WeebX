<?php
declare(strict_types=1);
// WEEBX_HOME_PAGE

header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header('X-Frame-Options: DENY');
header("Permissions-Policy: camera=(), microphone=(), geolocation=()");
header("Content-Security-Policy: default-src 'self'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");

function e(?string $value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

$runtime = ['phpProfile' => 'production'];
$runtimeFile = __DIR__ . '/assets/.weebx-runtime.json';
if (is_file($runtimeFile)) {
    $decoded = json_decode((string) file_get_contents($runtimeFile), true);
    if (is_array($decoded)) $runtime = array_merge($runtime, $decoded);
}

$remoteAddress = (string) ($_SERVER['REMOTE_ADDR'] ?? '');
$localRequest = in_array($remoteAddress, ['127.0.0.1', '::1', '::ffff:127.0.0.1'], true);
$development = ($runtime['phpProfile'] ?? 'production') === 'development' && $localRequest;
// phpMyAdmin sits next to main-site and is published through an Apache alias.
$phpMyAdmin = is_file(dirname(__DIR__) . '/phpmyadmin/index.php') || is_file(__DIR__ . '/phpmyadmin/index.php');
$website = 'https://weebx.jadadev.com/';
$repository = 'https://github.com/JadaDev/WeebX';
$extensions = $development ? get_loaded_extensions() : [];
sort($extensions, SORT_NATURAL | SORT_FLAG_CASE);
$featured = ['mysqli', 'pdo_mysql', 'openssl', 'curl', 'mbstring', 'sodium'];
?>
<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow, noarchive">
    <title>WeebX <?= $development ? 'development environment' : 'hosting service' ?></title>
    <link rel="icon" href="assets/weebx-logo.png">
    <link rel="stylesheet" href="assets/weebx.css">
</head>
<body>
<main>
    <header class="hero">
        <img src="assets/weebx-logo.png" alt="WeebX">
        <div>
            <span class="eyebrow"><?= $development ? 'DEVELOPMENT ENVIRONMENT' : 'PRODUCTION ENVIRONMENT' ?></span>
            <h1>WeebX is running</h1>
            <?php if ($development): ?>
                <p>Apache and PHP are serving this page. Put your project in <code>htdocs/main-site</code> to replace it, or add a website from the WeebX panel.</p>
                <div class="actions">
                    <?php if ($phpMyAdmin): ?><a class="btn primary" href="/phpmyadmin/">Open phpMyAdmin</a><?php endif; ?>
                    <a class="btn" href="phpinfo.php">PHP info</a>
                </div>
            <?php else: ?>
                <p>This host is online with WeebX production defaults. The website owner can replace this page at any time.</p>
                <div class="actions">
                    <a class="btn primary" href="<?= e($website) ?>" rel="noopener noreferrer">Visit the WeebX website</a>
                    <a class="btn" href="<?= e($repository) ?>" rel="noopener noreferrer">View source on GitHub</a>
                </div>
            <?php endif; ?>
        </div>
    </header>

    <?php if ($development): ?>
        <section class="status-grid">
            <article><small>WEB SERVER</small><h2>Apache</h2><b class="good">Running</b></article>
            <article><small>PHP RUNTIME</small><h2><?= e(PHP_MAJOR_VERSION . '.' . PHP_MINOR_VERSION) ?></h2><b>Development profile</b></article>
            <article><small>DATABASE</small><h2>MariaDB</h2><b class="good"><?= !empty($runtime['passwordSet']) ? 'Protected' : 'Security setup required' ?></b></article>
            <article><small>PHPMYADMIN</small><h2><?= $phpMyAdmin ? 'Installed' : 'Missing' ?></h2><b><?= $phpMyAdmin ? 'Local access only' : 'Not installed' ?></b></article>
        </section>

        <section class="steps" aria-labelledby="next-steps">
            <h2 id="next-steps">Get your first project online</h2>
            <ol>
                <li><b>Add a website</b><span>Open <strong>Virtual hosts</strong> in WeebX to create a project folder with its own hostname, HTTPS, and PHP version.</span></li>
                <li><b>Or install an app</b><span>Pick WordPress, Drupal, Moodle, and more from <strong>Pre-installed apps</strong>.</span></li>
                <li><b>Going public?</b><span>Switch PHP to <strong>Live / Production</strong> and set a strong MariaDB password first.</span></li>
            </ol>
        </section>

        <section class="panel">
            <div class="panel-head"><h2>Loaded PHP modules</h2><small><?= count($extensions) ?> active</small></div>
            <div class="chips">
                <?php foreach ($extensions as $extension): ?>
                    <span class="<?= in_array($extension, $featured, true) ? 'hot' : '' ?>"><?= e($extension) ?></span>
                <?php endforeach; ?>
            </div>
        </section>
    <?php else: ?>
        <section class="status-grid">
            <article><small>STATUS</small><h2>Online</h2><b class="good">Production profile active</b></article>
            <article><small>DIRECTORY LISTING</small><h2>Disabled</h2><b>Protected by default</b></article>
            <article><small>DATABASE</small><h2>MariaDB</h2><b>Loopback access only</b></article>
            <article><small>DIAGNOSTICS</small><h2>Hidden</h2><b>Development only</b></article>
        </section>
    <?php endif; ?>

    <section class="links" aria-label="WeebX links">
        <a href="<?= e($website) ?>" rel="noopener noreferrer">
            <img src="assets/weebx-logo.png" alt="">
            <span><b>Official website</b><small>Downloads, features, and release news at weebx.jadadev.com</small></span>
        </a>
        <a href="<?= e($repository) ?>" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2.1c-3.3.7-4-1.6-4-1.6-.6-1.4-1.3-1.8-1.3-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.7 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5z"/></svg>
            <span><b>Open source on GitHub</b><small>Read the code, report an issue, or contribute at JadaDev/WeebX</small></span>
        </a>
    </section>

    <footer>WeebX is free, open-source software under the MIT License. This page contains no credentials, private paths, or detailed server versions.</footer>
</main>
</body>
</html>
