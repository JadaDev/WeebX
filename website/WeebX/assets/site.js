(() => {
  const dialog = document.querySelector('#download-consent')
  const fileName = document.querySelector('#consent-file')
  const terms = document.querySelector('#accept-terms')
  const privacy = document.querySelector('#accept-privacy')
  const downloadButton = document.querySelector('.consent-download')
  let pendingDownload = null

  const formatCount = (value) => new Intl.NumberFormat().format(Math.max(0, Number(value) || 0))
  const refreshDownloadCounts = async () => {
    try {
      const response = await fetch('download.php?stats=1', { cache: 'no-store', credentials: 'same-origin' })
      if (!response.ok) return
      const stats = await response.json()
      document.querySelectorAll('[data-download-count]').forEach((element) => { element.textContent = formatCount(stats.uniqueDownloads) })
      document.querySelectorAll('[data-file-download-count]').forEach((element) => {
        const name = element.dataset.fileDownloadCount
        element.textContent = formatCount(stats.files?.[name]?.downloads)
      })
    } catch {
      // The server-rendered total remains visible when the live refresh is unavailable.
    }
  }

  void refreshDownloadCounts()

  if (!(dialog instanceof HTMLDialogElement) || !(terms instanceof HTMLInputElement) || !(privacy instanceof HTMLInputElement) || !(downloadButton instanceof HTMLButtonElement)) return

  const syncConsent = () => { downloadButton.disabled = !(terms.checked && privacy.checked) }
  const resetConsent = () => {
    terms.checked = false
    privacy.checked = false
    downloadButton.disabled = true
  }
  const closeDialog = () => {
    if (!dialog.open || dialog.classList.contains('closing')) return
    dialog.classList.add('closing')
    window.setTimeout(() => {
      dialog.close()
      dialog.classList.remove('closing')
      pendingDownload = null
      resetConsent()
    }, 240)
  }

  document.querySelectorAll('.download-trigger').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault()
      pendingDownload = { href: link.href, name: link.dataset.file || 'WeebX' }
      if (fileName) fileName.textContent = pendingDownload.name
      resetConsent()
      try {
        dialog.showModal()
      } catch {
        window.location.assign(pendingDownload.href)
      }
    })
  })

  terms.addEventListener('change', syncConsent)
  privacy.addEventListener('change', syncConsent)
  dialog.querySelector('.dialog-close')?.addEventListener('click', closeDialog)
  dialog.querySelector('.dialog-cancel')?.addEventListener('click', closeDialog)
  dialog.querySelectorAll('[data-close-consent]').forEach((link) => link.addEventListener('click', closeDialog))
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); closeDialog() })
  dialog.addEventListener('click', (event) => {
    const bounds = dialog.getBoundingClientRect()
    const outside = event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom
    if (outside) closeDialog()
  })
  downloadButton.addEventListener('click', () => {
    if (!pendingDownload || !terms.checked || !privacy.checked) return
    const anchor = document.createElement('a')
    anchor.href = pendingDownload.href
    anchor.download = pendingDownload.name
    document.body.append(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => { void refreshDownloadCounts() }, 1200)
    closeDialog()
  })
})()

// Scroll to top button – v2026.12.17
;(function() {
  var scrollTopBtn = document.getElementById('wxb-scroll-top');
  if (!scrollTopBtn) return;

  function toggleScrollButton() {
    if (document.body.scrollTop > 200 || document.documentElement.scrollTop > 200) {
      scrollTopBtn.classList.add('visible');
    } else {
      scrollTopBtn.classList.remove('visible');
    }
  }

  // Show/hide button on scroll
  window.addEventListener('scroll', toggleScrollButton, { passive: true });
  // Check on load in case page already scrolled
  toggleScrollButton();

  // Handle click to scroll to top
  scrollTopBtn.addEventListener('click', function(e) {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
})();

