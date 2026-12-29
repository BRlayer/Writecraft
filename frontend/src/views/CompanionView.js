import { t } from '../i18n/index.js'

export async function renderCompanion(container) {
  container.innerHTML = `
    <div class="view companion-view" style="display: flex; flex-direction: column; align-items: center;">
      <header class="view-header" style="width: 100%; max-width: 900px; text-align: center;">
        <h1>${t('companion.title')}</h1>
        <p>${t('companion.subtitle')}</p>
      </header>

      <iframe
        id="companion-iframe"
        src="/companion/index.html"
        title="Writecraft Companion"
        style="
          width: 100%;
          max-width: 900px;
          height: 900px;
          border: 1px solid var(--border);
          border-radius: 12px;
          background: #171B21;
        "
      ></iframe>
    </div>
  `

  // Expose the companion API globally once the iframe has loaded, so
  // `window.companionAPI.*` works from the parent console and from other
  // modules.
  const iframe = container.querySelector('#companion-iframe')
  iframe.addEventListener('load', () => {
    const api = iframe.contentWindow?.companionAPI
    if (api) {
      window.companionAPI = api
    } else {
      console.warn('[companion] iframe loaded but companionAPI not found')
    }
  })
}