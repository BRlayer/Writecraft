import { t } from '../../i18n/index.js'

const LS_PREFIX = 'writecraft-toolkit-'

function getSetting(key, defaultValue) {
  const raw = localStorage.getItem(LS_PREFIX + key)
  if (raw === null) return defaultValue
  if (typeof defaultValue === 'boolean') return raw === '1'
  if (typeof defaultValue === 'number') return Number(raw)
  return raw
}

function setSetting(key, value) {
  const serialized =
    typeof value === 'boolean' ? (value ? '1' : '0') : String(value)
  localStorage.setItem(LS_PREFIX + key, serialized)
}

export function renderToolkitTab(container) {
  const showAnalysis = getSetting('analysis-enabled', true)
  const ignoreStopwords = getSetting('analysis-ignore-stopwords', true)
  const minWordLength = getSetting('analysis-min-word-length', 4)
  const minCount = getSetting('analysis-min-count', 4)
  const topLongest = getSetting('analysis-top-longest', 5)

  container.innerHTML = `
    <h2>${t('settings.toolkit.title')}</h2>

    <section class="settings-section">
      <h3>${t('settings.toolkit.textAnalysis')}</h3>

      <div class="settings-field">
        <label class="settings-toggle">
          <input type="checkbox" id="tk-analysis-enabled" ${showAnalysis ? 'checked' : ''}>
          <span>${t('settings.toolkit.showPanel')}</span>
        </label>
        <p class="settings-hint">${t('settings.toolkit.showPanelHint')}</p>
      </div>

      <div class="settings-field">
        <label class="settings-toggle">
          <input type="checkbox" id="tk-ignore-stopwords" ${ignoreStopwords ? 'checked' : ''}>
          <span>${t('settings.toolkit.ignoreStopwords')}</span>
        </label>
        <p class="settings-hint">${t('settings.toolkit.ignoreStopwordsHint')}</p>
      </div>

      <div class="settings-field">
        <label class="settings-label">${t('settings.toolkit.minWordLength')}</label>
        <input type="number" class="settings-input" id="tk-min-word-length"
               min="1" max="20" value="${minWordLength}">
        <p class="settings-hint">${t('settings.toolkit.minWordLengthHint')}</p>
      </div>

      <div class="settings-field">
        <label class="settings-label">${t('settings.toolkit.minCount')}</label>
        <input type="number" class="settings-input" id="tk-min-count"
               min="2" max="50" value="${minCount}">
        <p class="settings-hint">${t('settings.toolkit.minCountHint')}</p>
      </div>

      <div class="settings-field">
        <label class="settings-label">${t('settings.toolkit.topLongest')}</label>
        <input type="number" class="settings-input" id="tk-top-longest"
               min="1" max="20" value="${topLongest}">
        <p class="settings-hint">${t('settings.toolkit.topLongestHint')}</p>
      </div>
    </section>

    <section class="settings-section">
      <h3>${t('settings.toolkit.otherTools')}</h3>
      <p class="settings-hint">${t('settings.toolkit.otherToolsHint1')}</p>
      <p class="settings-hint">${t('settings.toolkit.otherToolsHint2')}</p>
    </section>
  `

  container.querySelector('#tk-analysis-enabled').addEventListener('change', (e) => {
    setSetting('analysis-enabled', e.target.checked)
  })
  container.querySelector('#tk-ignore-stopwords').addEventListener('change', (e) => {
    setSetting('analysis-ignore-stopwords', e.target.checked)
  })
  container.querySelector('#tk-min-word-length').addEventListener('change', (e) => {
    const v = Math.max(1, Math.min(20, Number(e.target.value) || 4))
    e.target.value = v
    setSetting('analysis-min-word-length', v)
  })
  container.querySelector('#tk-min-count').addEventListener('change', (e) => {
    const v = Math.max(2, Math.min(50, Number(e.target.value) || 4))
    e.target.value = v
    setSetting('analysis-min-count', v)
  })
  container.querySelector('#tk-top-longest').addEventListener('change', (e) => {
    const v = Math.max(1, Math.min(20, Number(e.target.value) || 5))
    e.target.value = v
    setSetting('analysis-top-longest', v)
  })
}