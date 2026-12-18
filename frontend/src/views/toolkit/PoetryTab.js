import { api } from '../../api/client.js'
import {
  countWordSyllables,
  countLineSyllables,
  classifyVerse,
  computeRhymeScheme,
  findRhymes,
  rhymesConsonant,
  rhymesAssonant,
} from '../../toolkit/poetry.js'
import rhymesData from '../../toolkit/data/rhymes.json' with { type: 'json' }

const SUB_TABS = [
  { id: 'syllables', label: 'Syllable Counter' },
  { id: 'rhymes', label: 'Rhyme Finder' },
  { id: 'scheme', label: 'Rhyme Scheme' },
]

const ACTIVE_SUBTAB_KEY = 'writecraft-poetry-subtab'

export async function renderPoetryTab(container) {
  const activeId = localStorage.getItem(ACTIVE_SUBTAB_KEY) || 'syllables'

  container.innerHTML = `
    <div class="toolkit-subtabs" id="poetry-subtabs">
      ${SUB_TABS.map(
        (t) => `
        <button type="button" class="toolkit-subtab ${t.id === activeId ? 'active' : ''}" data-subtab="${t.id}">
          ${t.label}
        </button>
      `,
      ).join('')}
    </div>
    <div id="poetry-content"></div>
  `

  const subtabsEl = container.querySelector('#poetry-subtabs')
  const contentEl = container.querySelector('#poetry-content')

  function showSubtab(id) {
    const tab = SUB_TABS.find((t) => t.id === id) || SUB_TABS[0]
    localStorage.setItem(ACTIVE_SUBTAB_KEY, tab.id)
    subtabsEl.querySelectorAll('.toolkit-subtab').forEach((b) => {
      b.classList.toggle('active', b.dataset.subtab === tab.id)
    })
    if (tab.id === 'syllables') renderSyllables(contentEl)
    else if (tab.id === 'rhymes') renderRhymes(contentEl)
    else if (tab.id === 'scheme') renderScheme(contentEl)
  }

  subtabsEl.querySelectorAll('.toolkit-subtab').forEach((b) => {
    b.addEventListener('click', () => showSubtab(b.dataset.subtab))
  })

  showSubtab(activeId)
}

// ---------- Syllable Counter ----------

function renderSyllables(container) {
  container.innerHTML = `
    <div class="poetry-section">
      <label class="settings-label">Enter a word or a verse line</label>
      <textarea class="settings-input" id="syllables-input" rows="3" plFaceholder="Escribe un verso o una palabra…"></textarea>
      <div class="poetry-result" id="syllables-result"></div>
    </div>
  `

  const input = container.querySelector('#syllables-input')
  const result = container.querySelector('#syllables-result')

  function update() {
    const text = input.value.trim()
    if (!text) {
      result.innerHTML = ''
      return
    }
    const lines = text.split('\n').filter((l) => l.trim())
    if (lines.length === 1 && !text.includes(' ')) {
      // Single word.
      const syllables = countWordSyllables(text)
      result.innerHTML = `
        <div class="poetry-stat">${syllables} syllable${syllables === 1 ? '' : 's'}</div>
        <div class="poetry-hint">Word: ${escapeHtml(text)}</div>
      `
    } else {
      // Verse line(s).
      const html = lines
        .map((line) => {
          const { syllables, appliedSinalefas } = countLineSyllables(line)
          const kind = classifyVerse(syllables)
          return `
            <div class="poetry-line-result">
              <div class="poetry-line-text">${escapeHtml(line)}</div>
              <div class="poetry-stat">${syllables} syllables · ${kind}</div>
              ${appliedSinalefas > 0 ? `<div class="poetry-hint">${appliedSinalefas} sinalefa${appliedSinalefas === 1 ? '' : 's'} applied</div>` : ''}
            </div>
          `
        })
        .join('')
      result.innerHTML = html
    }
  }

  input.addEventListener('input', update)
}

// ---------- Rhyme Finder ----------

function renderRhymes(container) {
  container.innerHTML = `
    <div class="poetry-section">
      <div class="poetry-row">
        <input type="text" class="settings-input" id="rhyme-input" placeholder="Word or verse…">
        <select class="settings-select" id="rhyme-mode">
          <option value="consonant">Consonant</option>
          <option value="assonant">Assonant</option>
        </select>
      </div>
      <div class="poetry-result" id="rhyme-result"></div>
    </div>
  `

  const input = container.querySelector('#rhyme-input')
  const modeSel = container.querySelector('#rhyme-mode')
  const result = container.querySelector('#rhyme-result')

  function update() {
    const raw = input.value.trim()
    if (!raw) {
      result.innerHTML = ''
      return
    }
    // Last word of the input.
    const words = raw.split(/\s+/)
    const word = words[words.length - 1].replace(/[.,;:!?¡¿"']/g, '')
    const mode = modeSel.value
    const matches = findRhymes(word, rhymesData, { mode, limit: 20 })
    if (matches.length === 0) {
      result.innerHTML = `<div class="poetry-hint">No rhymes found in the dictionary for "${escapeHtml(word)}".</div>`
      return
    }
    result.innerHTML = `
      <div class="poetry-hint">Words rhyming with <strong>${escapeHtml(word)}</strong> (${mode}):</div>
      <div class="poetry-rhyme-list">
        ${matches.map((w) => `<span class="poetry-rhyme-item">${escapeHtml(w)}</span>`).join('')}
      </div>
    `
  }

  input.addEventListener('input', update)
  modeSel.addEventListener('change', update)
}

// ---------- Rhyme Scheme ----------

function renderScheme(container) {
  container.innerHTML = `
    <div class="poetry-section">
      <label class="settings-label">Paste a stanza (one verse per line)</label>
      <textarea class="settings-input" id="scheme-input" rows="6" placeholder="Escribe cada verso en una línea…"></textarea>
      <div class="poetry-row" style="margin-top: var(--space-2);">
        <select class="settings-select" id="scheme-mode">
          <option value="consonant">Consonant rhyme</option>
          <option value="assonant">Assonant rhyme</option>
        </select>
      </div>
      <div class="poetry-result" id="scheme-result"></div>
    </div>
  `

  const input = container.querySelector('#scheme-input')
  const modeSel = container.querySelector('#scheme-mode')
  const result = container.querySelector('#scheme-result')

  function update() {
    const text = input.value
    const lines = text.split('\n').filter((l) => l.trim())
    if (lines.length === 0) {
      result.innerHTML = ''
      return
    }
    const scheme = computeRhymeScheme(lines, { mode: modeSel.value })
    result.innerHTML = `
      <div class="poetry-scheme">
        ${lines
          .map(
            (line, i) => `
          <div class="poetry-scheme-line">
            <span class="poetry-scheme-letter">${scheme[i]}</span>
            <span class="poetry-scheme-text">${escapeHtml(line)}</span>
          </div>
        `,
          )
          .join('')}
      </div>
      <div class="poetry-stat" style="margin-top: var(--space-2);">Scheme: <strong>${scheme.join('')}</strong></div>
    `
  }

  input.addEventListener('input', update)
  modeSel.addEventListener('change', update)
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}