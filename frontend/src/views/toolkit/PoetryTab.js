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
import { t } from '../../i18n/index.js'

const SUB_TABS = [
  { id: 'syllables', label: () => t('poetry.subtab.syllables') },
  { id: 'rhymes', label: () => t('poetry.subtab.rhymes') },
  { id: 'scheme', label: () => t('poetry.subtab.scheme') },
]

const ACTIVE_SUBTAB_KEY = 'writecraft-poetry-subtab'

export async function renderPoetryTab(container) {
  const activeId = localStorage.getItem(ACTIVE_SUBTAB_KEY) || 'syllables'

  container.innerHTML = `
    <div class="toolkit-subtabs" id="poetry-subtabs">
      ${SUB_TABS.map(
        (tab) => `
        <button type="button" class="toolkit-subtab ${tab.id === activeId ? 'active' : ''}" data-subtab="${tab.id}">
          ${tab.label()}
        </button>
      `,
      ).join('')}
    </div>
    <div id="poetry-content"></div>
  `

  const subtabsEl = container.querySelector('#poetry-subtabs')
  const contentEl = container.querySelector('#poetry-content')

  function showSubtab(id) {
    const tab = SUB_TABS.find((x) => x.id === id) || SUB_TABS[0]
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
      <label class="settings-label">${t('poetry.syllables.label')}</label>
      <textarea class="settings-input" id="syllables-input" rows="3" plFaceholder="${t('poetry.syllables.placeholder')}"></textarea>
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
      const syllables = countWordSyllables(text)
      const wordText = syllables === 1
        ? t('poetry.syllables.syllableCount', { count: syllables })
        : t('poetry.syllables.syllableCountPlural', { count: syllables })
      result.innerHTML = `
        <div class="poetry-stat">${wordText}</div>
        <div class="poetry-hint">${t('poetry.syllables.wordHint', { word: escapeHtml(text) })}</div>
      `
    } else {
      const html = lines
        .map((line) => {
          const { syllables, appliedSinalefas } = countLineSyllables(line)
          const kind = classifyVerse(syllables)
          const sinalefaText = appliedSinalefas === 1
            ? t('poetry.syllables.sinalefaApplied', { count: appliedSinalefas })
            : t('poetry.syllables.sinalefaAppliedPlural', { count: appliedSinalefas })
          return `
            <div class="poetry-line-result">
              <div class="poetry-line-text">${escapeHtml(line)}</div>
              <div class="poetry-stat">${t('poetry.syllables.lineStat', { count: syllables, kind })}</div>
              ${appliedSinalefas > 0 ? `<div class="poetry-hint">${sinalefaText}</div>` : ''}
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
        <input type="text" class="settings-input" id="rhyme-input" placeholder="${t('poetry.rhymes.placeholder')}">
        <select class="settings-select" id="rhyme-mode">
          <option value="consonant">${t('poetry.rhymes.mode.consonant')}</option>
          <option value="assonant">${t('poetry.rhymes.mode.assonant')}</option>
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
      result.innerHTML = `<div class="poetry-hint">${t('poetry.rhymes.notFound', { word: escapeHtml(word) })}</div>`
      return
    }
    result.innerHTML = `
      <div class="poetry-hint">${t('poetry.rhymes.foundHeader', { word: escapeHtml(word), mode })}</div>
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
      <label class="settings-label">${t('poetry.scheme.label')}</label>
      <textarea class="settings-input" id="scheme-input" rows="6" placeholder="${t('poetry.scheme.placeholder')}"></textarea>
      <div class="poetry-row" style="margin-top: var(--space-2);">
        <select class="settings-select" id="scheme-mode">
          <option value="consonant">${t('poetry.scheme.mode.consonant')}</option>
          <option value="assonant">${t('poetry.scheme.mode.assonant')}</option>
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
      <div class="poetry-stat" style="margin-top: var(--space-2);">${t('poetry.scheme.result', { scheme: scheme.join('') })}</div>
    `
  }

  input.addEventListener('input', update)
  modeSel.addEventListener('change', update)
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}