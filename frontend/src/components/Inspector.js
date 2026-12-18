/**
 * Inspector panel: metadata + text analysis + poetry tools.
 */

import { renderPoetryPanel } from '../views/toolkit/PoetryPanel.js'

const ANALYSIS_OPEN_KEY = 'writecraft-toolkit-analysis-open'
const ADVERB_HIGHLIGHT_KEY = 'writecraft-toolkit-highlight-adverbs'
const INSPECTOR_TAB_KEY = 'writecraft-inspector-tab'

export function renderInspector(container, { document: doc, analysis = null }) {
  if (!doc) {
    container.innerHTML = `
      <div class="panel-header"><span>Inspector</span></div>
      <div class="panel-body">
        <div class="empty-state small">No document open.</div>
      </div>
    `
    return
  }

  const activeTab = localStorage.getItem(INSPECTOR_TAB_KEY) || 'info'

  container.innerHTML = `
    <div class="panel-header"><span>Inspector</span></div>
    <div class="inspector-tabs">
      <button type="button" class="inspector-tab ${activeTab === 'info' ? 'active' : ''}" data-tab="info">Info</button>
      <button type="button" class="inspector-tab ${activeTab === 'poetry' ? 'active' : ''}" data-tab="poetry">Poetry</button>
    </div>
    <div class="panel-body inspector-tab-content" id="inspector-tab-content"></div>
  `

  const tabsEl = container.querySelector('.inspector-tabs')
  const contentEl = container.querySelector('#inspector-tab-content')

  function showTab(tabId) {
    localStorage.setItem(INSPECTOR_TAB_KEY, tabId)
    tabsEl.querySelectorAll('.inspector-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === tabId)
    })
    contentEl.innerHTML = ''
    if (tabId === 'poetry') {
      renderPoetryPanel(contentEl)
    } else {
      renderInfoTab(contentEl, { doc, analysis })
    }
  }

  tabsEl.querySelectorAll('.inspector-tab').forEach((b) => {
    b.addEventListener('click', () => showTab(b.dataset.tab))
  })

  showTab(activeTab)
}

function renderInfoTab(container, { doc, analysis }) {
  const analysisEnabled = localStorage.getItem('writecraft-toolkit-analysis-enabled') !== '0'
  const analysisOpen = localStorage.getItem(ANALYSIS_OPEN_KEY) !== '0'
  const adverbHighlight = localStorage.getItem(ADVERB_HIGHLIGHT_KEY) === '1'

  container.innerHTML = `
    <dl class="inspector-list">
      <dt>Title</dt><dd>${escapeHtml(doc.title)}</dd>
      <dt>Path</dt><dd><code>${escapeHtml(doc.path)}</code></dd>
      <dt>Words</dt><dd>${doc.word_count}</dd>
      <dt>Format</dt><dd>${escapeHtml(doc.format)}</dd>
      <dt>Updated</dt><dd>${escapeHtml(doc.updated_at)}</dd>
      <dt>UUID</dt><dd><code>${escapeHtml(doc.uuid)}</code></dd>
    </dl>

    <div class="inspector-toolbar">
      <label class="inspector-toggle">
        <input type="checkbox" id="highlight-adverbs-toggle" ${adverbHighlight ? 'checked' : ''}>
        <span>Highlight adverbs (-mente)</span>
      </label>
      <button type="button" class="inspector-clear-btn" id="clear-adverb-highlights" title="Remove highlights">✕</button>
    </div>

    ${
      analysisEnabled
        ? `
      <div class="analysis-panel" id="analysis-panel">
        <button type="button" class="analysis-toggle" id="analysis-toggle" aria-expanded="${analysisOpen}">
          <span>Text analysis</span>
          <span class="analysis-toggle-icon">${analysisOpen ? '▾' : '▸'}</span>
        </button>
        <div class="analysis-content" id="analysis-content" ${analysisOpen ? '' : 'hidden'}>
          <div class="empty-state small" id="analysis-empty">Loading…</div>
          <div id="analysis-data" hidden></div>
        </div>
      </div>
    `
        : ''
    }
  `

  const adverbToggle = container.querySelector('#highlight-adverbs-toggle')
  const clearBtn = container.querySelector('#clear-adverb-highlights')

  adverbToggle.addEventListener('change', (e) => {
    const enabled = e.target.checked
    localStorage.setItem(ADVERB_HIGHLIGHT_KEY, enabled ? '1' : '0')
    window.dispatchEvent(
      new CustomEvent('writecraft-adverb-highlight-changed', { detail: { enabled } }),
    )
  })
  clearBtn.addEventListener('click', () => {
    adverbToggle.checked = false
    localStorage.setItem(ADVERB_HIGHLIGHT_KEY, '0')
    window.dispatchEvent(
      new CustomEvent('writecraft-adverb-highlight-changed', { detail: { enabled: false } }),
    )
  })

  if (analysisEnabled) {
    const toggle = container.querySelector('#analysis-toggle')
    const content = container.querySelector('#analysis-content')
    toggle.addEventListener('click', () => {
      const open = content.hidden
      content.hidden = !open
      toggle.setAttribute('aria-expanded', String(open))
      toggle.querySelector('.analysis-toggle-icon').textContent = open ? '▾' : '▸'
      localStorage.setItem(ANALYSIS_OPEN_KEY, open ? '1' : '0')
    })
    if (analysis) {
      renderAnalysis(container, analysis)
    }
  }
}

export function renderAnalysis(container, analysis) {
  const emptyEl = container.querySelector('#analysis-empty')
  const dataEl = container.querySelector('#analysis-data')
  if (!dataEl) return

  if (emptyEl) emptyEl.hidden = true
  dataEl.hidden = false

  const { repetitions, adverbs, diversity, avgSentenceLength, longestSentences } = analysis

  dataEl.innerHTML = `
    <div class="analysis-block">
      <div class="analysis-label">Lexical diversity</div>
      <div class="analysis-value">
        ${diversity.unique} unique / ${diversity.total} words
        (${(diversity.ratio * 100).toFixed(1)}%)
      </div>
    </div>

    <div class="analysis-block">
      <div class="analysis-label">Average sentence length</div>
      <div class="analysis-value">${avgSentenceLength.toFixed(1)} words</div>
    </div>

    <div class="analysis-block">
      <div class="analysis-label">Repeated words (≥ 4)</div>
      ${
        repetitions.length === 0
          ? `<div class="analysis-empty">None</div>`
          : `<ul class="analysis-list">
              ${repetitions
                .slice(0, 10)
                .map((r) => `<li><span>${escapeHtml(r.word)}</span><span class="analysis-count">${r.count}</span></li>`)
                .join('')}
            </ul>`
      }
    </div>

    <div class="analysis-block">
      <div class="analysis-label">Adverbs (-mente)</div>
      ${
        adverbs.length === 0
          ? `<div class="analysis-empty">None</div>`
          : `<ul class="analysis-list">
              ${adverbs
                .slice(0, 10)
                .map((a) => `<li><span>${escapeHtml(a.word)}</span><span class="analysis-count">${a.count}</span></li>`)
                .join('')}
            </ul>`
      }
    </div>

    <div class="analysis-block">
      <div class="analysis-label">Longest sentences</div>
      ${
        longestSentences.length === 0
          ? `<div class="analysis-empty">None</div>`
          : `<ul class="analysis-list analysis-list-sentences">
              ${longestSentences
                .map(
                  (s) => `<li title="${escapeAttr(s.text)}">
                    <span class="analysis-sentence">${escapeHtml(truncate(s.text, 60))}</span>
                    <span class="analysis-count">${s.words}w</span>
                  </li>`,
                )
                .join('')}
            </ul>`
      }
    </div>
  `
}

function truncate(s, n) {
  return s.length > n ? s.slice(0, n - 1) + '…' : s
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function escapeAttr(s) {
  return String(s).replace(/"/g, '&quot;')
}