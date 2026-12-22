param([switch]$Force)

$ErrorActionPreference = 'Stop'
$repo = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$appVersion = (Get-Content -LiteralPath (Join-Path $repo 'package.json') -Raw | ConvertFrom-Json).version
$runtime = Join-Path $repo 'resources\runtime'
$downloads = Join-Path $repo 'build\downloads'
$stagingRoot = Join-Path $repo 'build\runtime-staging'

function Assert-UnderRepo([string]$Path) {
    $full = [IO.Path]::GetFullPath($Path)
    if (-not $full.StartsWith($repo + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
        throw "Unsafe path outside repository: $full"
    }
    return $full
}

function Reset-Directory([string]$Path) {
    $full = Assert-UnderRepo $Path
    if (Test-Path -LiteralPath $full) { Remove-Item -LiteralPath $full -Recurse -Force }
    New-Item -ItemType Directory -Path $full -Force | Out-Null
}

function Get-VerifiedArchive($Package) {
    $archive = Join-Path $downloads $Package.File
    if (-not (Test-Path -LiteralPath $archive)) {
        Write-Host "Downloading $($Package.Name) $($Package.Version)..." -ForegroundColor Cyan
        $headers = @{ 'User-Agent' = "Mozilla/5.0 WeebX/$appVersion" }
        if ($Package.Name -eq 'apache') { $headers['Referer'] = 'https://www.apachelounge.com/download/' }
        Invoke-WebRequest -UseBasicParsing -Uri $Package.Url -Headers $headers -OutFile $archive
    }
    $actual = (Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($actual -ne $Package.Sha256) {
        [IO.File]::Delete($archive)
        throw "Checksum mismatch for $($Package.File). Expected $($Package.Sha256), got $actual."
    }
    Write-Host "Verified $($Package.File)" -ForegroundColor Green
    return $archive
}

function Expand-Package($Package, [string]$Destination, [string]$Marker) {
    $stamp = Join-Path $stagingRoot "$($Package.Name)-$(Split-Path -Leaf $Destination).version"
    $prepared = if (Test-Path -LiteralPath $stamp) { (Get-Content -LiteralPath $stamp -Raw).Trim() } else { '' }
    if ((Test-Path -LiteralPath (Join-Path $Destination $Marker)) -and $prepared -eq $Package.Sha256 -and -not $Force) {
        Write-Host "Using prepared $($Package.Name) $($Package.Version)"
        return
    }
    $archive = Get-VerifiedArchive $Package
    $staging = Join-Path $stagingRoot "$($Package.Name)-$($Package.Version)"
    Reset-Directory $staging
    Expand-Archive -LiteralPath $archive -DestinationPath $staging -Force
    $source = $staging
    if (-not (Test-Path -LiteralPath (Join-Path $source $Marker))) {
        $source = Get-ChildItem -LiteralPath $staging -Directory | Where-Object { Test-Path -LiteralPath (Join-Path $_.FullName $Marker) } | Select-Object -First 1 -ExpandProperty FullName
    }
    if (-not $source) { throw "Archive $($Package.File) does not contain $Marker." }
    Reset-Directory $Destination
    Copy-Item -Path (Join-Path $source '*') -Destination $Destination -Recurse -Force
    Reset-Directory $staging
    [IO.File]::WriteAllText($stamp, $Package.Sha256)
}

$packages = @(
    [pscustomobject]@{ Name='php'; Version='8.2.37'; File='php-8.2.37-nts-Win32-vs16-x64.zip'; Url='https://downloads.php.net/~windows/releases/php-8.2.37-nts-Win32-vs16-x64.zip'; Sha256='bd1a97d7330c7d4561a20cd632b8b52241570d63e191015451549062f724d4e7' },
    [pscustomobject]@{ Name='php'; Version='8.3.38'; File='php-8.3.38-nts-Win32-vs16-x64.zip'; Url='https://downloads.php.net/~windows/releases/php-8.3.38-nts-Win32-vs16-x64.zip'; Sha256='609140c75d5a7af995ab350be3f5a0013940b9c36bfb5d7396ce11c94a50ca03' },
    [pscustomobject]@{ Name='php'; Version='8.4.29'; File='php-8.4.29-nts-Win32-vs17-x64.zip'; Url='https://downloads.php.net/~windows/releases/php-8.4.29-nts-Win32-vs17-x64.zip'; Sha256='ed349675f2a8d34dd19867285465ee594e24157c4969c1fe7538366892f0eaa6' },
    [pscustomobject]@{ Name='php'; Version='8.5.14'; File='php-8.5.14-nts-Win32-vs17-x64.zip'; Url='https://downloads.php.net/~windows/releases/php-8.5.14-nts-Win32-vs17-x64.zip'; Sha256='4cebe0d74f4945e2713062466d5d7cd32c50868ea38bc5606fe95360d582d8ae' },
    [pscustomobject]@{ Name='php'; Version='8.6.1'; File='php-8.6.1-nts-Win32-vs18-x64.zip'; Url='https://downloads.php.net/~windows/releases/php-8.6.1-nts-Win32-vs18-x64.zip'; Sha256='48dc7691fd204713785e348f1556abf799524ef53694d5b237de388342dbe397' },
    [pscustomobject]@{ Name='apache'; Version='2.4.72'; File='httpd-2.4.72-261209-Win64-VS18.zip'; Url='https://www.apachelounge.com/download/VS18/binaries/httpd-2.4.72-261209-Win64-VS18.zip'; Sha256='12940ba85884332b3cbf6c0e3b03dd74819087df6bc42032b4105b7d847c61a2' },
    [pscustomobject]@{ Name='mariadb'; Version='12.3.4'; File='mariadb-12.3.4-winx64.zip'; Url='https://mirror.mariadb.org/mariadb-12.3.4/winx64-packages/mariadb-12.3.4-winx64.zip'; Sha256='178020ae8ff7d0caf77b5a3ad7e33e574e13001352d31b02503f97224e4b1f77' },
    [pscustomobject]@{ Name='phpmyadmin'; Version='5.2.3'; File='phpMyAdmin-5.2.3-all-languages.zip'; Url='https://files.phpmyadmin.net/phpMyAdmin/5.2.3/phpMyAdmin-5.2.3-all-languages.zip'; Sha256='2d2e13c735366d318425c78e4ee2cc8fc648d77faba3ddea2cd516e43885733f' }
)

New-Item -ItemType Directory -Path $downloads,$stagingRoot,$runtime -Force | Out-Null
# Drop PHP builds that are no longer part of this bundle.
$phpRoot = Join-Path $runtime 'php'
$bundledPhp = @($packages | Where-Object Name -eq 'php' | ForEach-Object Version)
if (Test-Path -LiteralPath $phpRoot) {
    Get-ChildItem -LiteralPath $phpRoot -Directory | Where-Object { $_.Name -notin $bundledPhp } | ForEach-Object { Remove-Item -LiteralPath (Assert-UnderRepo $_.FullName) -Recurse -Force }
}
# Mozilla's certificate list, published by the curl project. PHP for Windows ships none, so cURL cannot verify HTTPS without it.
$certificates = Get-VerifiedArchive ([pscustomobject]@{ Name='certificates'; Version='2026-12-03'; File='cacert-2026-12-03.pem'; Url='https://curl.se/ca/cacert-2026-12-03.pem'; Sha256='e356a5219f234da64b8589947e3a6f1ed9fc0906358c8d354d804bf3c0ff2f12' })
foreach ($package in $packages | Where-Object Name -eq 'php') {
    $destination = Join-Path $runtime "php\$($package.Version)"
    Expand-Package $package $destination 'php.exe'
    New-Item -ItemType Directory -Path (Join-Path $destination 'extras\ssl') -Force | Out-Null
    Copy-Item -LiteralPath $certificates -Destination (Join-Path $destination 'extras\ssl\cacert.pem') -Force
    Get-ChildItem -LiteralPath (Join-Path $destination 'ext') -Filter 'php_*.dll' | Sort-Object Name | ForEach-Object Name | Set-Content -LiteralPath (Join-Path $destination 'available-extensions.txt') -Encoding utf8
}
Expand-Package ($packages | Where-Object Name -eq 'apache') (Join-Path $runtime 'apache') 'bin\httpd.exe'
$apacheLogs = Join-Path $runtime 'apache\logs'
if (Test-Path -LiteralPath $apacheLogs) {
    Get-ChildItem -LiteralPath $apacheLogs -File -Force | Remove-Item -Force
}
Expand-Package ($packages | Where-Object Name -eq 'mariadb') (Join-Path $runtime 'mariadb') 'bin\mariadbd.exe'
Expand-Package ($packages | Where-Object Name -eq 'phpmyadmin') (Join-Path $runtime 'htdocs\phpmyadmin') 'index.php'

$siteSource = Join-Path $repo 'resources\site'
$htdocs = Join-Path $runtime 'htdocs'
$mainSite = Join-Path $htdocs 'main-site'
New-Item -ItemType Directory -Path (Join-Path $mainSite 'assets') -Force | Out-Null
Copy-Item -Path (Join-Path $siteSource '*') -Destination $mainSite -Recurse -Force
Copy-Item -LiteralPath (Join-Path $repo 'build\assets\weebx-logo.png') -Destination (Join-Path $mainSite 'assets\weebx-logo.png') -Force
Get-ChildItem -LiteralPath $htdocs -File -Force | Where-Object { $_.Name -in @('index.php','phpinfo.php') } | Remove-Item -Force
$rootAssets = Join-Path $htdocs 'assets'
if (Test-Path -LiteralPath $rootAssets) {
    Get-ChildItem -LiteralPath $rootAssets -File -Force | Where-Object { $_.Name -like 'weebx*' } | Remove-Item -Force
    if (-not (Get-ChildItem -LiteralPath $rootAssets -Force | Select-Object -First 1)) { Remove-Item -LiteralPath $rootAssets -Force }
}

$manifest = [ordered]@{
    version = '2026.12.22.2'
    apache = '2.4.72'
    mariadb = '12.3.4'
    phpMyAdmin = '5.2.3'
    phpVersions = @('8.2.37','8.3.38','8.4.29','8.5.14','8.6.1')
    architecture = 'x64'
}
$manifestJson = $manifest | ConvertTo-Json
[System.IO.File]::WriteAllText((Join-Path $runtime 'bundle-manifest.json'), $manifestJson, [System.Text.UTF8Encoding]::new($false))
Write-Host "Offline runtime prepared at $runtime" -ForegroundColor Green
