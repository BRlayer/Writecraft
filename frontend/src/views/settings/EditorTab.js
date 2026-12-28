import { t } from '../../i18n/index.js'

export function renderEditorTab(container) {
  const saveMode = localStorage.getItem('writecraft-save-mode') || 'hybrid'
  const saveInterval = localStorage.getItem('writecraft-save-interval') || '30'
  const readingWidth = localStorage.getItem('writecraft-reading-width') || 'normal'
  const spellcheckEnabled = localStorage.getItem('writecraft-spellcheck') !== '0'

  container.innerHTML = `
    <h2>${t('settings.editor.title')}</h2>

    <div class="settings-field">
      <label class="settings-label">${t('settings.editor.saveMode')}</label>
      <select class="settings-select" id="save-mode">
        <option value="manual" ${saveMode === 'manual' ? 'selected' : ''}>${t('settings.editor.saveModeManual')}</option>
        <option value="auto" ${saveMode === 'auto' ? 'selected' : ''}>${t('settings.editor.saveModeAuto')}</option>
        <option value="hybrid" ${saveMode === 'hybrid' ? 'selected' : ''}>${t('settings.editor.saveModeHybrid')}</option>
      </select>
      <p class="settings-hint">${t('settings.editor.saveModeHint')}</p>
    </div>

    <div class="settings-field">
      <label class="settings-label">${t('settings.editor.saveInterval')}</label>
      <input type="number" class="settings-input" id="save-interval" min="10" max="300" value="${saveInterval}">
    </div>

    <div class="settings-field">
      <label class="settings-label">${t('settings.editor.readingWidth')}</label>
      <select class="settings-select" id="reading-width">
        <option value="narrow" ${readingWidth === 'narrow' ? 'selected' : ''}>${t('settings.editor.readingWidthNarrow')}</option>
        <option value="normal" ${readingWidth === 'normal' ? 'selected' : ''}>${t('settings.editor.readingWidthNormal')}</option>
        <option value="wide" ${readingWidth === 'wide' ? 'selected' : ''}>${t('settings.editor.readingWidthWide')}</option>
      </select>
    </div>

    <div class="settings-field">
      <label class="settings-toggle">
        <input type="checkbox" id="spellcheck-toggle" ${spellcheckEnabled ? 'checked' : ''}>
        <span>${t('settings.editor.spellcheck')}</span>
      </label>
      <p class="settings-hint">${t('settings.editor.spellcheckHint')}</p>
    </div>

    <p class="settings-hint">${t('settings.editor.storageHint')}</p>
  `

  container.querySelector('#save-mode').addEventListener('change', (e) => {
    localStorage.setItem('writecraft-save-mode', e.target.value)
  })
  container.querySelector('#save-interval').addEventListener('change', (e) => {
    const v = Math.max(10, Math.min(300, Number(e.target.value) || 30))
    e.target.value = v
    localStorage.setItem('writecraft-save-interval', String(v))
  })
  container.querySelector('#reading-width').addEventListener('change', (e) => {
    localStorage.setItem('writecraft-reading-width', e.target.value)
  })

  container.querySelector('#spellcheck-toggle').addEventListener('change', (e) => {
    const enabled = e.target.checked
    localStorage.setItem('writecraft-spellcheck', enabled ? '1' : '0')
    window.dispatchEvent(
      new CustomEvent('writecraft-spellcheck-changed', { detail: { enabled } }),
    )
  })
}