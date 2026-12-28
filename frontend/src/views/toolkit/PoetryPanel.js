/**
 * Poetry tools panel (for the Inspector).
 * Mounts Syllable Counter, Rhyme Finder, Rhyme Scheme in a compact layout.
 * If an editor is open, Rhyme Finder can read the word/line at the cursor.
 */

import {
  countWordSyllables,
  countLineSyllables,
  classifyVerse,
  computeRhymeScheme,
  findRhymes,
} from '../../toolkit/poetry.js'
import rhymesData from '../../toolkit/data/rhymes.json' with { type: 'json' }
import { t } from '../../i18n/index.js'

const SUB_TABS = [
  { id: 'syllables', label: () => t('poetry.panel.subtab.syllables') },
  { id: 'rhymes', label: () => t('poetry.panel.subtab.rhymes') },
  { id: 'scheme', label: () => t('poetry.panel.subtab.scheme') },
]

const ACTIVE_SUBTAB_KEY = 'writecraft-poetry-panel-subtab'
const CUSTOM_WORDS_KEY = 'writecraft-custom-words'

export function renderPoetryPanel(container) {
  const activeId = localStorage.getItem(ACTIVE_SUBTAB_KEY) || 'syllables'

  container.innerHTML = `
    <div class="poetry-panel">
      <div class="poetry-panel-tabs" id="poetry-panel-tabs">
        ${SUB_TABS.map(
          (tab) => `
          <button type="button" class="poetry-panel-tab ${tab.id === activeId ? 'active' : ''}" data-subtab="${tab.id}">
            ${tab.label()}
          </button>
        `,
        ).join('')}
      </div>
      <div class="poetry-panel-content" id="poetry-panel-content"></div>
    </div>
  `

  const tabsEl = container.querySelector('#poetry-panel-tabs')
  const contentEl = container.querySelector('#poetry-panel-content')

  function showSubtab(id) {
    const tab = SUB_TABS.find((x) => x.id === id) || SUB_TABS[0]
    localStorage.setItem(ACTIVE_SUBTAB_KEY, tab.id)
    tabsEl.querySelectorAll('.poetry-panel-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.subtab === tab.id)
    })
    if (tab.id === 'syllables') renderSyllables(contentEl)
    else if (tab.id === 'rhymes') renderRhymes(contentEl)
    else if (tab.id === 'scheme') renderScheme(contentEl)
  }

  tabsEl.querySelectorAll('.poetry-panel-tab').forEach((b) => {
    b.addEventListener('click', () => showSubtab(b.dataset.subtab))
  })

  showSubtab(activeId)
}

// ---------- Editor helpers ----------

function getEditor() {
  return window.__writecraftEditor || null
}

function getWordAtCursor() {
  const editor = getEditor()
  if (!editor) return null
  const { from, to } = editor.state.selection
  if (from !== to) {
    return editor.state.doc.textBetween(from, to, ' ').trim()
  }
  const $pos = editor.state.doc.resolve(from)
  const text = $pos.parent.textContent || ''
  const localPos = $pos.parentOffset
  let start = localPos
  let end = localPos
  while (start > 0 && /[a-záéíóúüñ]/i.test(text[start - 1])) start--
  while (end < text.length && /[a-záéíóúüñ]/i.test(text[end])) end++
  return text.slice(start, end) || null
}

function getLineAtCursor() {
  const editor = getEditor()
  if (!editor) return null
  const { from } = editor.state.selection
  const $pos = editor.state.doc.resolve(from)
  return $pos.parent.textContent || null
}

function lastWordOf(line) {
  const words = (line || '').trim().split(/\s+/).filter(Boolean)
  return words.length ? words[words.length - 1].replace(/[.,;:!?¡¿"']/g, '') : ''
}

// ---------- Syllable Counter ----------

function renderSyllables(container) {
  container.innerHTML = `
    <textarea class="settings-input poetry-input" id="syllables-input" rows="2" placeholder="${t('poetry.panel.syllables.placeholder')}"></textarea>
    <div class="poetry-result" id="syllables-result"></div>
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
      result.innerHTML = `<div class="poetry-stat">${wordText}</div>`
    } else {
      result.innerHTML = lines
        .map((line) => {
          const { syllables, appliedSinalefas } = countLineSyllables(line)
          const kind = classifyVerse(syllables)
          const sinalefa = appliedSinalefas ? ` · ${t('poetry.panel.syllables.sinalefaShort', { count: appliedSinalefas })}` : ''
          return `
            <div class="poetry-line-result">
              <div class="poetry-line-text">${escapeHtml(line)}</div>
              <div class="poetry-stat">${t('poetry.panel.syllables.lineStat', { count: syllables, kind })}${sinalefa}</div>
            </div>
          `
        })
        .join('')
    }
  }
  input.addEventListener('input', update)
}

// ---------- Rhyme Finder ----------

function renderRhymes(container) {
  container.innerHTML = `
    <div class="poetry-row">
      <input type="text" class="settings-input" id="rhyme-input" placeholder="${t('poetry.rhymes.placeholder')}">
      <select class="settings-select" id="rhyme-mode">
        <option value="consonant">${t('poetry.rhymes.mode.consonant')}</option>
        <option value="assonant">${t('poetry.rhymes.mode.assonant')}</option>
      </select>
    </div>
    <div class="poetry-row" style="margin-top: var(--space-1);">
      <button type="button" class="btn btn-ghost btn-sm" id="use-word-cursor">${t('poetry.panel.rhymes.useWordAtCursor')}</button>
      <button type="button" class="btn btn-ghost btn-sm" id="use-line-cursor">${t('poetry.panel.rhymes.useLine')}</button>
    </div>
    <div class="poetry-result" id="rhyme-result"></div>
  `
  const input = container.querySelector('#rhyme-input')
  const modeSel = container.querySelector('#rhyme-mode')
  const result = container.querySelector('#rhyme-result')
  const useWordBtn = container.querySelector('#use-word-cursor')
  const useLineBtn = container.querySelector('#use-line-cursor')

  function update() {
    const raw = input.value.trim()
    if (!raw) {
      result.innerHTML = ''
      return
    }
    const word = lastWordOf(raw) || raw.split(/\s+/).pop().replace(/[.,;:!?¡¿"']/g, '')
    const mode = modeSel.value
    const matches = findRhymes(word, rhymesData, { mode, limit: 20 })
    if (matches.length === 0) {
      result.innerHTML = `<div class="poetry-hint">${t('poetry.panel.rhymes.notFound', { word: escapeHtml(word) })}</div>`
      return
    }
    result.innerHTML = `
      <div class="poetry-hint">${t('poetry.panel.rhymes.foundHeader', { word: escapeHtml(word), mode })}</div>
      <div class="poetry-rhyme-list">
        ${matches.map((w) => `<span class="poetry-rhyme-item">${escapeHtml(w)}</span>`).join('')}
      </div>
    `
  }

  input.addEventListener('input', update)
  modeSel.addEventListener('change', update)

  useWordBtn.addEventListener('click', () => {
    const word = getWordAtCursor()
    if (word) {
      input.value = word
      update()
    }
  })
  useLineBtn.addEventListener('click', () => {
    const line = getLineAtCursor()
    if (line) {
      input.value = line
      update()
    }
  })
}

// ---------- Rhyme Scheme ----------

function renderScheme(container) {
  container.innerHTML = `
    <textarea class="settings-input poetry-input" id="scheme-input" rows="5" placeholder="${t('poetry.panel.scheme.placeholder')}"></textarea>
    <div class="poetry-row" style="margin-top: var(--space-1);">
      <select class="settings-select" id="scheme-mode">
        <option value="consonant">${t('poetry.rhymes.mode.consonant')}</option>
        <option value="assonant">${t('poetry.rhymes.mode.assonant')}</option>
      </select>
      <button type="button" class="btn btn-ghost btn-sm" id="use-selection">${t('poetry.panel.scheme.useSelection')}</button>
    </div>
    <div class="poetry-result" id="scheme-result"></div>
  `
  const input = container.querySelector('#scheme-input')
  const modeSel = container.querySelector('#scheme-mode')
  const result = container.querySelector('#scheme-result')
  const useSelectionBtn = container.querySelector('#use-selection')

  function update() {
    const lines = input.value.split('\n').filter((l) => l.trim())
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

  useSelectionBtn.addEventListener('click', () => {
    const editor = getEditor()
    if (!editor) return
    const { from, to } = editor.state.selection
    if (from === to) return
    const text = editor.state.doc.textBetween(from, to, '\n')
    input.value = text
    update()
  })
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}