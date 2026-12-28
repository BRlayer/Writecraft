import { createEditor, setEditorMarkdown, getEditorMarkdown } from '../editor/createEditor.js'
import { renderToolbar } from '../editor/toolbar.js'
import { renderExportMenu } from './ExportMenu.js'
import { Autosaver } from '../editor/autosave.js'
import { showConflictModal } from './ConflictModal.js'
import { api } from '../api/client.js'
import { safeFilename, toMarkdownBlob, downloadBlob } from '../export/formats.js'
import { initFocusMode, destroyFocusMode, toggle as toggleFocus } from './FocusMode.js'
import { analyze } from '../toolkit/analysis.js'
import { t } from '../i18n/index.js'

let editorInstance = null
let toolbarController = null
let autosaver = null
let currentContext = null
let saveButton = null
let statusEl = null
let onSavedCallback = null
let onReloadRequestedCallback = null
let onAnalysisCallback = null
let spellcheckListenerRef = null
let analysisTimer = null
let adverbHighlightListenerRef = null

export function mountWritingArea(container, { onSaved, onReloadRequested, onAnalysis } = {}) {
  onSavedCallback = onSaved
  onReloadRequestedCallback = onReloadRequested
  onAnalysisCallback = onAnalysis

  container.innerHTML = `
    <div class="writing-shell">
      <div class="writing-topbar">
        <div class="toolbar-host" id="toolbar-host"></div>
        <div class="writing-actions">
          <span class="save-status" id="save-status">${t('writingArea.noChanges')}</span>
          <div id="export-host"></div>
          <button type="button" class="btn btn-secondary btn-sm" id="focus-btn" title="${t('writingArea.focusTitle')}">${t('writingArea.focusButton')}</button>
          <button type="button" class="btn btn-primary btn-sm" id="save-btn" disabled>${t('writingArea.saveButton')}</button>
        </div>
      </div>
      <div class="writing-area">
        <div class="writing-doc" id="writing-doc"></div>
      </div>
    </div>
  `

  const target = document.getElementById('writing-doc')
  const toolbarHost = document.getElementById('toolbar-host')
  const exportHost = document.getElementById('export-host')
  const focusBtn = document.getElementById('focus-btn')
  saveButton = document.getElementById('save-btn')
  statusEl = document.getElementById('save-status')

  editorInstance = createEditor(target, '', {
    editable: true,
    onUpdate: () => {
      if (autosaver) autosaver.markDirty()
      if (saveButton) saveButton.disabled = false

      // Debounced analysis.
      if (analysisTimer) clearTimeout(analysisTimer)
      analysisTimer = setTimeout(() => {
        const text = editorInstance?.getText() || ''
        const result = analyze(text, getAnalysisOptions())
        if (typeof onAnalysisCallback === 'function') onAnalysisCallback(result)
      }, 500)
    },
  })

  window.__writecraftEditor = editorInstance

  // Single, named listener so destroyWritingArea can remove it.
  spellcheckListenerRef = (e) => {
    const enabled = e.detail.enabled
    const dom = editorInstance?.view?.dom
    if (dom) {
      dom.setAttribute('spellcheck', enabled ? 'true' : 'false')
      dom.setAttribute('lang', 'es')
    }
  }
  window.addEventListener('writecraft-spellcheck-changed', spellcheckListenerRef)

  adverbHighlightListenerRef = (e) => {
    const enabled = e.detail.enabled
    const extension = editorInstance?.extensionManager?.extensions?.find(
      (ext) => ext.name === 'adverbHighlight',
    )
    if (extension) {
      extension.options.enabled = enabled
      // Force a re-render of decorations.
      editorInstance.view.dispatch(editorInstance.state.tr)
      }
    }
  window.addEventListener('writecraft-adverb-highlight-changed', adverbHighlightListenerRef)


  toolbarController = renderToolbar(toolbarHost, () => editorInstance)
  editorInstance.on('selectionUpdate', () => toolbarController?.updateStates())
  editorInstance.on('transaction', () => toolbarController?.updateStates())

  renderExportMenu(exportHost, {
    getEditor: () => editorInstance,
    getTitle: () => currentContext?.title || t('writingArea.defaultDocumentTitle'),
  })

  saveButton.addEventListener('click', async () => {
    if (!autosaver) return
    saveButton.disabled = true
    await autosaver.saveNow()
  })

  focusBtn.addEventListener('click', () => toggleFocus())
  initFocusMode({ getEditor: () => editorInstance })

  // beforeunload: try to save with sendBeacon.
  window.addEventListener('beforeunload', () => {
    if (autosaver) autosaver.saveOnUnload()
  })

  return editorInstance
}

export function loadDocument({ projectUuid, docUuid, title, content, contentHash }) {
  currentContext = { projectUuid, docUuid, title, expectedHash: contentHash }

  if (autosaver) autosaver.stop()
  autosaver = new Autosaver({
    getContent: () => getEditorMarkdown(editorInstance),
    getExpectedHash: () => currentContext?.expectedHash || null,
    getProjectUuid: () => currentContext?.projectUuid || null,
    getDocUuid: () => currentContext?.docUuid || null,
    save: async (content, expectedHash) => {
      const saved = await api.saveDocument(projectUuid, docUuid, {
        content,
        expected_hash: expectedHash,
      })
      currentContext.expectedHash = saved.content_hash
      return saved
    },
    writeRecovery: async (content) => {
      await fetch(`/api/projects/${projectUuid}/documents/${docUuid}/recovery`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      })
    },
    clearRecovery: async () => {
      await fetch(`/api/projects/${projectUuid}/documents/${docUuid}/recovery`, {
        method: 'DELETE',
      })
    },
    onStatus: (text) => updateStatus(text),
    onConflict: ({ localContent, currentHash }) => {
      showConflictModal({
        localContent,
        currentHash,
        onResolve: async (action) => {
          if (action === 'reload') {
            if (onReloadRequestedCallback) onReloadRequestedCallback()
            return
          }
          if (action === 'copy') {
            downloadBlob(
              toMarkdownBlob(localContent),
              safeFilename(title || 'document', 'md'),
            )
            if (onReloadRequestedCallback) onReloadRequestedCallback()
            return
          }
          if (action === 'keep') {
            const saved = await api.saveDocument(projectUuid, docUuid, {
              content: localContent,
              expected_hash: null, // force overwrite
            })
            currentContext.expectedHash = saved.content_hash
            updateStatus(t('writingArea.saved'))
            autosaver.start()
          }
        },
      })
    },
    onSaved: (saved) => {
      if (onSavedCallback) onSavedCallback(saved)
    },
  })
  autosaver.start()

  if (editorInstance) setEditorMarkdown(editorInstance, content || '')
  toolbarController?.updateStates()
  updateStatus(t('writingArea.noChanges'))
  if (saveButton) saveButton.disabled = true
}

export function clearDocument() {
  if (autosaver) autosaver.stop()
  autosaver = null
  currentContext = null
  if (statusEl) updateStatus(t('writingArea.noDocument'))
  if (saveButton) saveButton.disabled = true
  if (editorInstance) setEditorMarkdown(editorInstance, '')
}

export function destroyWritingArea() {
  if (autosaver) autosaver.stop()
  autosaver = null
  destroyFocusMode()
  if (editorInstance) {
    editorInstance.destroy()
    editorInstance = null
  }

  if (spellcheckListenerRef) {
    window.removeEventListener('writecraft-spellcheck-changed', spellcheckListenerRef)
    spellcheckListenerRef = null
  }

  if (analysisTimer) {
    clearTimeout(analysisTimer)
    analysisTimer = null
  }

  if (adverbHighlightListenerRef) {
    window.removeEventListener('writecraft-adverb-highlight-changed', adverbHighlightListenerRef)
    adverbHighlightListenerRef = null
  }

  window.__writecraftEditor = null
  toolbarController = null
  currentContext = null
  saveButton = null
  statusEl = null
  onSavedCallback = null
  onReloadRequestedCallback = null
  onAnalysisCallback = null
}

/** Called by EditorView before navigating away. */
export async function flushPendingSave() {
  if (autosaver) {
    await autosaver.saveNow()
    autosaver.stop()
  }
}

function updateStatus(text) {
  if (statusEl) statusEl.textContent = text
}

export function getAnalysisOptions() {
  return {
    repetitions: {
      useStopwords: localStorage.getItem('writecraft-toolkit-analysis-ignore-stopwords') !== '0',
      minLength: Number(localStorage.getItem('writecraft-toolkit-analysis-min-word-length') || 4),
      minCount: Number(localStorage.getItem('writecraft-toolkit-analysis-min-count') || 4),
    },
    topLongest: Number(localStorage.getItem('writecraft-toolkit-analysis-top-longest') || 5),
  }
}