export function renderEditorTab(container) {
  const saveMode = localStorage.getItem('writecraft-save-mode') || 'hybrid'
  const saveInterval = localStorage.getItem('writecraft-save-interval') || '30'
  const readingWidth = localStorage.getItem('writecraft-reading-width') || 'normal'

  container.innerHTML = `
    <h2>Editor</h2>

    <div class="settings-field">
      <label class="settings-label">Save mode</label>
      <select class="settings-select" id="save-mode">
        <option value="manual" ${saveMode === 'manual' ? 'selected' : ''}>Manual</option>
        <option value="auto" ${saveMode === 'auto' ? 'selected' : ''}>Automatic</option>
        <option value="hybrid" ${saveMode === 'hybrid' ? 'selected' : ''}>Hybrid (recommended)</option>
      </select>
      <p class="settings-hint">Hybrid: manual save + safety save every N seconds.</p>
    </div>

    <div class="settings-field">
      <label class="settings-label">Safety save interval (seconds)</label>
      <input type="number" class="settings-input" id="save-interval" min="10" max="300" value="${saveInterval}">
    </div>

    <div class="settings-field">
      <label class="settings-label">Reading width</label>
      <select class="settings-select" id="reading-width">
        <option value="narrow" ${readingWidth === 'narrow' ? 'selected' : ''}>Narrow (60ch)</option>
        <option value="normal" ${readingWidth === 'normal' ? 'selected' : ''}>Normal (68ch)</option>
        <option value="wide" ${readingWidth === 'wide' ? 'selected' : ''}>Wide (80ch)</option>
      </select>
    </div>

    <p class="settings-hint">
      Save mode, interval and reading width are saved in your browser.
      In a future version they will move to a server-side settings file.
    </p>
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
}