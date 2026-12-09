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
    <h2>Writer's Toolkit</h2>

    <section class="settings-section">
      <h3>Text analysis</h3>

      <div class="settings-field">
        <label class="settings-toggle">
          <input type="checkbox" id="tk-analysis-enabled" ${showAnalysis ? 'checked' : ''}>
          <span>Show text analysis panel in the editor inspector</span>
        </label>
        <p class="settings-hint">
          When enabled, the inspector shows lexical diversity, repeated words,
          adverbs, and longest sentences for the open document.
        </p>
      </div>

      <div class="settings-field">
        <label class="settings-toggle">
          <input type="checkbox" id="tk-ignore-stopwords" ${ignoreStopwords ? 'checked' : ''}>
          <span>Ignore common words in repetitions</span>
        </label>
        <p class="settings-hint">
          Skips words like "que", "de", "la", "el", etc. when detecting repetitions.
        </p>
      </div>

      <div class="settings-field">
        <label class="settings-label">Minimum word length for repetitions</label>
        <input type="number" class="settings-input" id="tk-min-word-length"
               min="1" max="20" value="${minWordLength}">
        <p class="settings-hint">Words shorter than this are not considered repetitions.</p>
      </div>

      <div class="settings-field">
        <label class="settings-label">Minimum count for repetitions</label>
        <input type="number" class="settings-input" id="tk-min-count"
               min="2" max="50" value="${minCount}">
        <p class="settings-hint">A word must appear at least this many times to be listed.</p>
      </div>

      <div class="settings-field">
        <label class="settings-label">Longest sentences to show</label>
        <input type="number" class="settings-input" id="tk-top-longest"
               min="1" max="20" value="${topLongest}">
        <p class="settings-hint">How many of the longest sentences to list.</p>
      </div>
    </section>

    <section class="settings-section">
      <h3>Other tools</h3>
      <p class="settings-hint">
        Writing prompts, random generator, snippets and exercises are available
        from the Writer's Toolkit page (coming soon).
      </p>
      <p class="settings-hint">
        A local dictionary for advanced spellcheck is planned for a future version.
      </p>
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