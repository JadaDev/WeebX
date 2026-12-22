# WeebX 2.3.0

WeebX is a **Local Web Hosting Stack Manager for Windows**. It brings Apache, multiple PHP runtimes, MariaDB, phpMyAdmin, virtual hosts, configuration, permissions, logs, portability, and service recovery into one desktop control panel.

WeebX is designed for both local development and real website hosting. Development is the default environment; a hardened **Live / Production** profile is always one click away.

Website: [weebx.jadadev.com](https://weebx.jadadev.com/)  
Source code: [github.com/JadaDev/WeebX](https://github.com/JadaDev/WeebX)  
License: MIT

![WeebX screenshot](docs/screenshot.png)

## Video

### WeebX Walkthrough

Watch WeebX in action! See how to manage Apache, MariaDB (MySQL), PHP, virtual hosts, and more.

https://github.com/user-attachments/assets/a8205b58-199b-413c-bf54-ad81d04361f0

## What's new in 2.3.0

- **Remote desktops and small screens.** The panel no longer collapses into the sidebar when the window is narrower than 1120 pixels, which is what RDP and VNC sessions usually provide. The layout adapts down to 720 × 520, the window always fits the visible desktop, and WeebX draws in software on Remote Desktop. For VNC and virtual machines, turn on **Settings → Compatibility rendering** if the window looks wrong.
- **Updated stack.** Apache 2.4.72, MariaDB 12.3.4, PHP 8.2.37, 8.3.38, 8.4.29 and 8.5.14, plus the new PHP 8.6 branch. These include upstream security fixes for Apache, PHP, and MariaDB. Most apps in the library were updated too.
- **Updates from the dashboard.** WeebX tells you when a bundled component is newer than the installed one and updates it offline. A failed update puts the previous files back and restarts your services.
- **Your configuration is kept.** Updating WeebX, switching PHP, or saving Settings no longer resets `httpd.conf`, `httpd-vhosts.conf`, `my.ini`, or `php.ini`.
- **PHP upkeep.** Move the server and its isolated sites to a newer patch in one step, remove versions nothing uses, and see when a branch leaves security support.
- **Safe next to XAMPP.** First-run setup and password changes work on a private port, so another MySQL or MariaDB server on port 3306 is never modified, and setup finishes even when that port is taken. Pick a free port in Settings afterwards.
- **App library fixes.** Isolated sites report the correct script path to PHP, which current Drupal releases need. Nextcloud left the library because it does not support Windows servers. OpenCart is really installed instead of only being reported as installed, incomplete downloads and extractions are detected, and isolated sites write full Apache access logs.
- **HTTPS from PHP works.** Each bundled PHP version ships Mozilla's certificate list, so cURL requests from your sites no longer fail with error 60.
- **Changing the MariaDB port works.** Earlier versions damaged `my.ini` when the port changed, so MariaDB kept using 3306. WeebX repairs affected files on its next start, and the port saved in Settings then takes effect.
- **Safer service control.** Stopping WeebX services no longer touches other Apache or MariaDB servers on the same computer, MariaDB shuts down cleanly, and only one copy of WeebX runs at a time.

## Included stack

| Component | Included version |
| --- | --- |
| Apache HTTP Server | 2.4.72 |
| PHP x64 NTS | 8.2.37, 8.3.38, 8.4.29, 8.5.14 (default), 8.6.1 |
| MariaDB Server | 12.3.4 |
| phpMyAdmin | 5.2.3 |

MariaDB is the community-developed, open-source fork of MySQL used by WeebX. It is compatible with the MySQL protocol and PHP drivers, but the product and user interface call the database by its accurate name: **MariaDB**.

## Installation

WeebX supports Windows 10 and Windows 11 x64.

1. Run the versioned MSI (`WeebX-2.3.0-x64.msi`). The wizard shows WeebX-branded pages, requires license acceptance (I accept / I do not accept), and lets you choose the install folder.
2. Open WeebX and let it prepare the bundled runtime.
3. Complete first-run MariaDB setup:
   - keep the generated strong password;
   - use **Regenerate** whenever you want a different strong password;
   - enter a password of your own; or
   - explicitly choose an empty password for local development.
4. Start Apache and MariaDB from the dashboard.

The hosting runtime is installed to `C:\WeebX` by default. This keeps the familiar, predictable layout used by traditional Windows stack packages:

```text
C:\WeebX\
├─ apache\
├─ php\
│  ├─ 8.2.37\
│  ├─ 8.3.38\
│  ├─ 8.4.29\
│  ├─ 8.5.14\
│  └─ 8.6.1\
├─ mariadb\
│  └─ data\
├─ htdocs\
│  ├─ main-site\
│  ├─ phpmyadmin\
│  └─ wordpress10312026\   # catalog apps: name + MMDDYYYY, hostname stays wordpress.*
├─ certificates\
├─ logs\
└─ tmp\
```

Existing installations keep their configured runtime path. Settings can relocate or repair paths after the folder is moved.

## Environment profiles

### Development — default

- PHP errors are visible for debugging and also logged.
- PHP configuration changes are picked up immediately.
- The bundled `phpinfo()` diagnostics page is available only from the local machine.
- The welcome page exposes no credentials, environment variables, or private absolute paths.
- The dashboard reminds the operator to switch profiles before public exposure.

### Live / Production

- Displayed PHP errors and startup errors are disabled.
- Errors continue to be written to the protected PHP error log.
- `expose_php` is disabled.
- Exception arguments are hidden.
- Assertions are disabled and OPcache uses production behavior.
- Secure session settings are applied, including HTTPS-only session cookies.
- Detailed PHP diagnostics are unavailable.

## MariaDB password policy

WeebX allows flexibility during development without hiding the risk from the user.

| Password state | Development | Live / Production |
| --- | --- | --- |
| Empty | Warning | Critical warning |
| Weak | Warning | High-priority warning |
| Strong | Secure status | Secure status |

A strong password has at least 12 characters and includes uppercase, lowercase, a number, and a symbol. First-run setup and Settings can generate or regenerate a cryptographically random 24-character password. Empty and weak passwords remain allowed, but a compact dashboard notice stays visible until the password is strong. Non-empty credentials are encrypted with the current Windows account and are never written into phpMyAdmin configuration. Settings can reveal the saved password after an explicit local confirmation; it is decrypted only on demand, automatically hidden after 30 seconds or when WeebX loses focus, and is not included in normal dashboard snapshots.

MariaDB listens on `127.0.0.1` by default, `LOCAL INFILE` is disabled, anonymous accounts and the test database are removed during setup, and the root account is limited to local host identities. phpMyAdmin uses cookie authentication and is restricted to local requests. Passwordless phpMyAdmin login is enabled only when the operator explicitly chose an empty MariaDB password.

## Features

### Pre-installed apps

- Browse a searchable, categorized library of 16 open-source applications, including WordPress, Joomla, Drupal, MyBB, phpBB, MediaWiki, Matomo, Moodle, OpenCart, PrestaShop, Grav, ProcessWire, FreshRSS, Piwigo, GitList, and PrivateBin.
- Choose a dedicated dated folder such as `htdocs\wordpress10312026` with its own Apache virtual host, or install onto the main website in `htdocs\main-site`. Dedicated installs keep a clean editable hostname (`wordpress.localhost` or `wordpress.example.com`) — the date is only in the folder name. A main-site install is served at `localhost` / `127.0.0.1`, so the dashboard Website button opens that app. You can empty `htdocs\main-site` first, or replace matching files and leave extra files in place. Only one catalog app can occupy the main site; phpMyAdmin stays at `/phpmyadmin`. Reserved `.localhost` names resolve automatically; other names can be mapped in the Windows hosts file or pointed at this machine with a DNS A record, then edited later from the app, Sites, or `C:\Windows\System32\drivers\etc\hosts`.
- Select a compatible installed PHP version, inspect required modules, and add optional modules before installation. Required modules cannot be accidentally disabled.
- Choose HTTP, local HTTPS, HTTP-to-HTTPS redirection, Windows hosts-file mapping, Production or Development PHP behavior, process-function blocking, and `.user.ini` policy from the wizard, then change those access settings later from Installed apps or Sites.
- Generate editable database and username defaults while WeebX creates a random encrypted password and a least-privilege MariaDB identity.
- Complete WordPress, Joomla, Drupal, Grav, phpBB, MediaWiki, Moodle, OpenCart, PrestaShop, FreshRSS, GitList, and PrivateBin automatically through each project’s official CLI, install API, or local configuration, including site title and an administrator account when the app needs one. GitList writes a local Git browser with a sample repository when Git is installed. PrivateBin writes a no-account encrypted pastebin. Matomo, ProcessWire, MyBB, and Piwigo keep their own browser installers, labeled **Manual finish**, and open at the correct local setup page with the server already prepared.
- Download SHA-256-pinned releases only from an explicit allowlist of official distribution hosts, retry a checksum-pinned mirror when an official host returns HTTP 403 or 404, reject redirects to other hosts, and reject excessive archive entries, files, compression ratios, expanded sizes, and path traversal.
- Keep browser installers local-only until their generated configuration is verified, then remove known installer folders and enable normal site access.
- Track validation, download, extraction, provisioning, configuration, completion, rollback, and uninstall events in a persistent application audit trail.
- Open installed websites and folders, and reveal DNS, site and admin URLs (forum, store, wiki, dashboard, and login links), document root, PHP runtime, administrator username, email, and password, and managed database host, port, name, username, and password through the existing protected confirmation flow. Administrator and database passwords are encrypted with Windows credentials. Optionally preserve files or database data while uninstall always removes the virtual host, database login, hosts-file entry, certificate, PHP profile, and generated logs. Uninstalling WeebX itself also strips leftover `# BEGIN WEEBX HOST` blocks from the Windows hosts file.
- Verify a private ownership marker and the configured `htdocs` boundary before deleting application files. Leftover apps that accidentally occupied the htdocs root or localhost are moved onto a dedicated virtual host on first launch. An app you installed onto `htdocs\main-site` stays there; uninstalling it can restore the WeebX welcome page.

### Dashboard and service control

- Start, stop, or restart Apache and MariaDB independently.
- Start or stop the complete stack with one action.
- See service state, PID, port, uptime, and crash-recovery configuration.
- Inspect port ownership and recent activity.
- Open `htdocs`, the main website at `localhost` (`htdocs\main-site`), or local-only phpMyAdmin.
- Use the live service nucleus: quiet with no orbit at 0, one multi-node glowing path at 1, and two independently animated paths with smooth, staggered service particles when both services are running. Reduced-motion preferences are respected.
- Receive environment-aware password and Development-mode security notices.
- Keep the Development security notice icon and message vertically aligned at every window size.
- Refresh Apache security defaults without losing the configured `DocumentRoot`, `.htaccess` support, or the explicit website access grant.
- Finish first-run runtime preparation reliably even when Windows security software temporarily locks a new file; WeebX retries recoverable writes until they succeed or the operator cancels.
- Repair runtime access automatically if an older permission pass left files unreadable, while showing the active recovery step instead of leaving preparation at `0 / 0`.

### PHP version management

- Switch instantly among installed PHP versions; Apache restarts automatically when needed.
- Keep a separate `php.ini` and extension set for every version.
- Search and toggle PHP extensions and Apache modules.
- Tune memory, uploads, post size, execution time, input time, file count, and input variables.
- Move the server and isolated sites from an older patch to the newest one in the same branch, and remove PHP versions nothing uses.
- Discover current releases from PHP's official Windows release metadata.
- Automatically select the correct Windows **x64 NTS** build used by WeebX's CGI integration.
- Verify every automatic PHP download against PHP's published SHA-256 checksum before extraction.
- Import a manual PHP ZIP through the Advanced flow. WeebX rejects path traversal and excessive expanded contents, then validates PHP 8.2+, 64-bit architecture, Non-Thread-Safe mode, `php-cgi.exe`, and the extension folder before installation.
- Only enable managed extensions whose DLLs exist in the selected build.

For a manual import, download the x64 **Non Thread Safe (NTS)** ZIP from the official Windows PHP page. Do not choose the source, debug, development, x86, or Thread Safe package. Keep the file zipped, select it in **PHP versions → Add PHP version → Manual / advanced**, then activate it after validation. Manual validation executes the selected `php.exe`, so never import an archive you do not trust.

### Virtual hosts

- Create a project folder and hostname from one form.
- Add aliases, HTTP, and optional HTTPS.
- Generate self-signed development certificates.
- Add local Windows hosts-file mappings when WeebX is elevated.
- Enable or disable a host without deleting its files.
- Preserve custom configuration outside WeebX-managed markers.

Self-signed certificates are for local testing. Public websites require a certificate trusted by browsers.

### Isolated site profiles

Every virtual host can use a dedicated profile instead of inheriting the global PHP runtime. The profile editor provides both safe defaults and full advanced controls:

- Select an installed PHP version and a Development or Live / Production policy per site.
- Enable only the PHP extension DLLs that actually exist in that selected runtime.
- Generate a dedicated `php.ini` with independent memory, execution, input, upload, POST, and file-count limits.
- Keep sessions, temporary files, upload staging, PHP errors, Apache errors, and Apache access logs in that site's private profile folder outside the public document root.
- Apply `open_basedir`, optionally disable PHP process-execution functions, and keep `.user.ini` overrides disabled unless explicitly enabled.
- Apply a Private, Owner writable, or Windows inherited NTFS permission policy to both the project and its profile storage.
- Provision a unique, strong-password MariaDB user with read/write or read-only access to exactly one database. The application never receives the MariaDB root credential.
- Reveal the site credential only after a local confirmation; WeebX decrypts it through Windows protection and hides it after 30 seconds or when the app loses focus.
- Read each site's PHP, Apache error, and Apache access logs directly in the profile editor.

New sites start with isolation enabled. WeebX rejects duplicate project/profile names, prevents a document root from escaping `htdocs`, validates persisted host and database identifiers before generating configuration, and will not overwrite a pre-existing unrelated MariaDB account. Disabling or deleting a profile removes only its WeebX-managed database login; project files and the database itself are preserved.

Profiles are stored under `C:\WeebX\site-profiles\<project>` by default. Portal exports retain profile settings but deliberately omit all credentials, so the destination must generate a replacement site password.

This is strong process-level defense in depth, not hostile multi-tenant operating-system isolation: Apache and PHP processes still run under the same Windows account. Untrusted customers or mutually hostile applications require separate Windows service accounts, containers, virtual machines, or separate hosts.

### Windows file permissions

Settings provides guided NTFS presets for `htdocs`, MariaDB data, or the complete runtime:

- **Private:** current Windows user, SYSTEM, and administrators only. Recommended for database data and live sites.
- **Owner writable:** inherits Windows permissions and grants the current owner Modify access. Convenient during development.
- **Windows defaults:** resets the selected tree to inherited Windows ACLs.

WeebX briefly stops affected services, applies the selected permissions with the native Windows ACL system, and restarts the services. Private permissions are applied to the root and safely inherited by every descendant, keeping files readable by the owner instead of creating inherit-only file entries. Advanced users can open the target folder and use Windows Security properties for a dedicated service account or custom group policy.

NTFS permissions protect files from other Windows accounts; they do not sandbox unsafe PHP code running as the same account. Applications must still validate uploads, keep secrets outside public folders, and follow their framework's production guidance.

### Configuration, logs, and recovery

- Edit `php.ini`, `httpd.conf`, `httpd-vhosts.conf`, and `my.ini`.
- Validate Apache, PHP, and MariaDB configuration before relying on it.
- Review categorized Apache, MariaDB, and system logs.
- Preserve MariaDB's own Note, Warning, and Error severity instead of treating every stderr line containing words such as `failed` as an error.
- Configure independent Apache and MariaDB crash recovery with selectable delays.
- Detect occupied HTTP, HTTPS, and MariaDB ports.
- Start WeebX with Windows and optionally start the stack when the panel opens.

### Portability and data safety

- Pack Apache, PHP, configuration, virtual hosts, websites, and optional MariaDB data into a WeebX Portal.
- Unpack a Portal on another disk or machine and rebase its paths.
- Repair paths after moving an installation.
- Preserve websites during uninstall by copying them to `Documents\WeebX Sites`. Confirming uninstall then starts Windows Installer (`msiexec`) so the MSI product is actually removed from Apps, not only the WeebX confirmation window.
- Preserve websites and MariaDB data during normal component updates.
- Never export root or per-site MariaDB credentials in a Portal; the destination returns to security setup and generates replacement site credentials.

## Security defaults

- The Electron renderer uses sandboxing, context isolation, no Node.js integration, a restrictive Content Security Policy, denied permission requests, and a narrow IPC bridge.
- A crashed renderer is reloaded with backoff without disabling Chromium's sandbox. The unused Chromium crash-reporting helper is disabled to reduce first-run native process activity.
- Component downloads use HTTPS allowlists, validate redirects, enforce size limits, and require SHA-256 checksums.
- Apache denies filesystem access by default, disables directory indexes and TRACE, blocks dotfiles and common secret/config/backup extensions, limits request timeouts, and reduces version disclosure.
- MariaDB and phpMyAdmin remain loopback-only by default.
- MariaDB's optional feedback plugin is explicitly disabled.
- phpMyAdmin uses cookie authentication with no stored database password and a short login-cookie lifetime.
- PHP diagnostics are local-only and redact private paths; environment variables are never printed.
- Session upload progress is disabled in both profiles, following PHP's current defense-in-depth guidance for the bundled security releases.
- The bundled public welcome page contains no credentials, database errors, private paths, or detailed server versions in Live / Production.
- New runtime files receive the Private NTFS preset automatically when Windows permits it.

These controls provide a hardened platform baseline; they cannot make arbitrary website code fully secure.

## Before hosting a public website

1. Switch PHP to **Live / Production**.
2. Resolve every password warning and enable a managed least-privilege database identity for each isolated site. Do not use `root` in application code.
3. Install a trusted TLS certificate and redirect public HTTP traffic to HTTPS.
4. Allow only required inbound ports in Windows Firewall and the provider firewall. Never expose MariaDB port 3306 publicly.
5. Keep phpMyAdmin local-only; use the server console, a VPN, or an SSH tunnel for administration.
6. Patch Windows, WeebX, Apache, PHP, MariaDB, phpMyAdmin, frameworks, plugins, and application dependencies promptly.
7. Store secrets outside `htdocs`, restrict uploads, disable script execution in upload folders, and validate every uploaded file.
8. Maintain tested, encrypted, off-machine backups of websites, databases, certificates, and configuration.
9. Add monitoring, log rotation, rate limiting, and a reverse proxy or edge security service appropriate to the expected traffic.
10. Run the public host under a dedicated non-administrator Windows account where practical.

## Build from source

Requirements: Node.js 22+ and Windows x64.

```powershell
npm install
npm run typecheck
npm test
npm run build
```

Prepare the offline stack and build the installer:

```powershell
npm run prepare:runtime
$env:CSC_LINK = 'C:\secure\path\weebx-signing-certificate.pfx'
$env:CSC_KEY_PASSWORD = '<provided securely outside the repository>'
npm run dist
```

`npm run dist` is the production release path. It requires a trusted Windows code-signing certificate, signs WeebX.exe, the no-admin NSIS Setup EXE, and the enterprise MSI, then rejects the release unless every signature is valid and uses the same certificate. Release artifacts are assembled in `release\WeebX` only after these checks. Third-party packages come from the official PHP for Windows, Apache Lounge, MariaDB, and phpMyAdmin distribution channels and are verified with pinned SHA-256 hashes.

For isolated local development only, `npm run dist:unsigned` creates unsigned test packages. Never upload or distribute that output. Any unsigned 2.3.0 artifacts must be replaced by a signed production rebuild before public use; source-level retry logic cannot establish publisher trust for an unsigned executable.

The public website is in `website\WeebX`. Release files belong in `website\WeebX\Files`; direct access to that directory is denied and downloads pass through the validated endpoint.

## License and responsibility

WeebX is released under the MIT License. Apache, PHP, MariaDB, phpMyAdmin, Windows, XAMPP, and other names belong to their respective owners and follow their own licenses. WeebX is independent from Apache Friends and the XAMPP project.

The operator remains responsible for DNS, trusted TLS, firewall rules, operating-system security, application vulnerabilities, backups, monitoring, abuse prevention, privacy, and incident response.
