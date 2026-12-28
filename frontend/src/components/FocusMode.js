/**
 * Focus Mode: hides sidebar, Explorer and Inspector, centers the editor,
 * and shows a minimal floating topbar with word count, reading width and exit.
 *
 * Persisted in localStorage. Only applies inside the editor view.
 *
 * Keyboard:
 *   - Ctrl/Cmd + Shift + F : toggle
 *   - Esc                  : exit (only when active)
 */

import { t } from '../i18n/index.js'

const LS_ACTIVE = 'writecraft-focus-active'
const LS_WIDTH = 'writecraft-focus-width'
const LS_WORDS = 'writecraft-focus-show-words'

const WIDTHS = [
  { key: 'narrow', label: () => t('focus.widthNarrow'), token: '--reading-width-narrow' },
  { key: 'normal', label: () => t('focus.widthNormal'), token: '--reading-width' },
  { key: 'wide', label: () => t('focus.widthWide'), token: '--reading-width-wide' },
]

let active = false
let widthKey = 'normal'
let showWords = true
let editorGetter = null
let floatingBar = null
let keyHandler = null
let escHandler = null
let wordCountInterval = null
let initialized = false

export function initFocusMode({ getEditor }) {
  if (initialized) {
    editorGetter = getEditor
    return
  }
  initialized = true

  // Restore persisted state.
  active = localStorage.getItem(LS_ACTIVE) === '1'
  const savedWidth = localStorage.getItem(LS_WIDTH)
  if (savedWidth && WIDTHS.some((w) => w.key === savedWidth)) widthKey = savedWidth
  showWords = localStorage.getItem(LS_WORDS) !== '0'

  keyHandler = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'f') {
      e.preventDefault()
      toggle()
    }
  }
  escHandler = (e) => {
    if (e.key === 'Escape' && active) {
      e.preventDefault()
      exit()
    }
  }
  document.addEventListener('keydown', keyHandler)
  document.addEventListener('keydown', escHandler)

  if (active) applyActiveUI()
}

export function destroyFocusMode() {
  if (keyHandler) document.removeEventListener('keydown', keyHandler)
  if (escHandler) document.removeEventListener('keydown', escHandler)
  if (wordCountInterval) clearInterval(wordCountInterval)
  wordCountInterval = null
  keyHandler = null
  escHandler = null
  removeFloatingBar()
  document.body.classList.remove('focus-mode')
  active = false
  initialized = false
}

export function toggle() {
  if (active) exit()
  else enter()
}

export function enter() {
  active = true
  localStorage.setItem(LS_ACTIVE, '1')
  applyActiveUI()
}

export function exit() {
  active = false
  localStorage.setItem(LS_ACTIVE, '0')
  removeFloatingBar()
  document.body.classList.remove('focus-mode')
  applyReadingWidth()
}

export function isActive() {
  return active
}

// ---------- internals ----------

function applyActiveUI() {
  document.body.classList.add('focus-mode')
  applyReadingWidth()
  mountFloatingBar()
}

function applyReadingWidth() {
  const width = WIDTHS.find((w) => w.key === widthKey) || WIDTHS[1]
  const value = getComputedStyle(document.documentElement).getPropertyValue(width.token).trim()
  document.documentElement.style.setProperty('--reading-width-current', value || '68ch')
}

function cycleWidth() {
  const idx = WIDTHS.findIndex((w) => w.key === widthKey)
  widthKey = WIDTHS[(idx + 1) % WIDTHS.length].key
  localStorage.setItem(LS_WIDTH, widthKey)
  applyReadingWidth()
  updateFloatingBarLabels()
}

function toggleWords() {
  showWords = !showWords
  localStorage.setItem(LS_WORDS, showWords ? '1' : '0')
  updateFloatingBarLabels()
}

function mountFloatingBar() {
  removeFloatingBar()
  floatingBar = document.createElement('div')
  floatingBar.className = 'focus-bar'
  floatingBar.innerHTML = `
    <span class="focus-words" id="focus-words"></span>
    <button type="button" class="focus-btn" data-action="width" title="${t('focus.width')}"></button>
    <button type="button" class="focus-btn" data-action="words" title="${t('focus.toggleWords')}"></button>
    <button type="button" class="focus-btn focus-exit" data-action="exit" title="${t('focus.exitTitle')}">${t('focus.exit')}</button>
  `
  document.body.appendChild(floatingBar)

  floatingBar.querySelector('[data-action="width"]').addEventListener('click', cycleWidth)
  floatingBar.querySelector('[data-action="words"]').addEventListener('click', toggleWords)
  floatingBar.querySelector('[data-action="exit"]').addEventListener('click', exit)

  updateFloatingBarLabels()
  updateWordCount()
  wordCountInterval = setInterval(updateWordCount, 500)
}

function removeFloatingBar() {
  if (floatingBar) {
    floatingBar.remove()
    floatingBar = null
  }
  if (wordCountInterval) {
    clearInterval(wordCountInterval)
    wordCountInterval = null
  }
}

function updateFloatingBarLabels() {
  if (!floatingBar) return
  const widthBtn = floatingBar.querySelector('[data-action="width"]')
  const wordsBtn = floatingBar.querySelector('[data-action="words"]')
  const width = WIDTHS.find((w) => w.key === widthKey) || WIDTHS[1]
  widthBtn.textContent = width.label()
  wordsBtn.textContent = showWords ? t('focus.wordsOn') : t('focus.wordsOff')
  const wordsEl = floatingBar.querySelector('#focus-words')
  if (wordsEl) wordsEl.style.display = showWords ? '' : 'none'
}

function updateWordCount() {
  if (!floatingBar) return
  const editor = editorGetter ? editorGetter() : null
  if (!editor) return
  const wordsEl = floatingBar.querySelector('#focus-words')
  if (!wordsEl) return
  const text = editor.getText() || ''
  const count = text.trim() ? text.trim().split(/\s+/).length : 0
  wordsEl.textContent = t('focus.wordCount', { count })
}