import { t, getLocale, setLocale, SUPPORTED_LOCALES } from '../../i18n/index.js'


const THEMES = [
  { id: 'paper', label: 'Paper' },
  { id: 'ivory', label: 'Ivory' },
  { id: 'sage', label: 'Sage' },
  { id: 'midnight', label: 'Midnight' },
  { id: 'sand', label: 'Sand' },
  { id: 'forest', label: 'Forest' },
  { id: 'dusk', label: 'Dusk' },
  { id: 'ocean', label: 'Ocean' },
]

const ACCENTS = [
  { id: 'olive', label: 'Olive', color: '#6b7f5e' },
  { id: 'terracotta', label: 'Terracotta', color: '#b5654a' },
  { id: 'slate', label: 'Slate', color: '#5e6b7f' },
  { id: 'plum', label: 'Plum', color: '#7f5e7a' },
  { id: 'mustard', label: 'Mustard', color: '#a8863a' },
]

export function renderAppearanceTab(container) {
  const currentTheme = document.documentElement.getAttribute('data-theme') || 'paper'
  const currentAccent = localStorage.getItem('writecraft-accent') || document.documentElement.getAttribute('data-accent') || 'olive'

  container.innerHTML = `
    <h2>Appearance</h2>

    <div class="settings-field">
      <label class="settings-label">Theme</label>
      <div class="settings-theme-grid">
        ${THEMES.map(
          (t) => `
          <button type="button" class="theme-swatch ${t.id === currentTheme ? 'active' : ''}" data-theme-id="${t.id}">
            <span class="theme-preview theme-preview-${t.id}"></span>
            <span class="theme-label">${t.label}</span>
          </button>
        `,
        ).join('')}
      </div>
    </div>

    <div class="settings-field">
      <label class="settings-label">Accent color</label>
      <div class="settings-accent-grid">
        ${ACCENTS.map(
          (a) => `
          <button type="button" class="accent-swatch ${a.id === currentAccent ? 'active' : ''}"
                  data-accent-id="${a.id}" style="background:${a.color}" title="${a.label}"></button>
        `,
        ).join('')}
      </div>
    </div>

    <p class="settings-hint">
      Font size for the editor is adjusted from the toolbar of the editor itself.
      Theme and accent are saved in your browser.
    </p>

    <div class="settings-field">
      <label class="settings-label" for="language-select">${t('settings.appearance.language')}</label>
      <select id="language-select" class="settings-select">
        ${SUPPORTED_LOCALES.map(
          (loc) =>
            `<option value="${loc}" ${loc === getLocale() ? 'selected' : ''}>${t(
              `settings.appearance.language${loc === 'en' ? 'En' : 'Es'}`
            )}</option>`
        ).join('')}
      </select>
      <p class="settings-hint">${t('settings.appearance.languageHint')}</p>
    </div>
  `

  container.querySelectorAll('.theme-swatch').forEach((b) => {
    b.addEventListener('click', () => {
      const id = b.dataset.themeId
      document.documentElement.setAttribute('data-theme', id)
      localStorage.setItem('writecraft-theme', id)
      container.querySelectorAll('.theme-swatch').forEach((x) => {
        x.classList.toggle('active', x.dataset.themeId === id)
      })
    })
  })

  container.querySelectorAll('.accent-swatch').forEach((b) => {
    b.addEventListener('click', () => {
      const id = b.dataset.accentId
      localStorage.setItem('writecraft-accent', id)
      document.documentElement.setAttribute('data-accent', id)
      container.querySelectorAll('.accent-swatch').forEach((x) => {
        x.classList.toggle('active', x.dataset.accentId === id)
      })
    })
  })

  container.querySelector('#language-select')?.addEventListener('change', (e) => {
  setLocale(e.target.value)
  })
}