import { createEditor, setEditorMarkdown, getEditorMarkdown } from '../editor/createEditor.js'
import { renderToolbar } from '../editor/toolbar.js'
import { renderExportMenu } from './ExportMenu.js'
import { api } from '../api/client.js'

let editorInstance = null
let toolbarController = null
let currentContext = null
let dirty = false
let saveButton = null
let statusEl = null

export function mountWritingArea(container, { onSaved } = {}) {
  container.innerHTML = `
    <div class="writing-shell">
      <div class="writing-topbar">
        <div class="toolbar-host" id="toolbar-host"></div>
        <div class="writing-actions">
          <span class="save-status" id="save-status">No changes</span>
          <div id="export-host"></div>
          <button type="button" class="btn btn-primary btn-sm" id="save-btn" disabled>Save</button>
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
  saveButton = document.getElementById('save-btn')
  statusEl = document.getElementById('save-status')

  editorInstance = createEditor(target, '', {
    editable: true,
    onUpdate: () => {
      if (!dirty) {
        dirty = true
        updateStatus('Unsaved changes')
        if (saveButton) saveButton.disabled = false
      }
    },
  })

  toolbarController = renderToolbar(toolbarHost, () => editorInstance)
  editorInstance.on('selectionUpdate', () => toolbarController?.updateStates())
  editorInstance.on('transaction', () => toolbarController?.updateStates())

  renderExportMenu(exportHost, {
    getEditor: () => editorInstance,
    getTitle: () => currentContext?.title || 'Document',
  })

  saveButton.addEventListener('click', async () => {
    if (!currentContext) return
    saveButton.disabled = true
    updateStatus('Saving…')
    try {
      const content = getEditorMarkdown(editorInstance)
      const saved = await api.saveDocument(
        currentContext.projectUuid,
        currentContext.docUuid,
        { content, expected_hash: currentContext.expectedHash },
      )
      currentContext.expectedHash = saved.content_hash
      dirty = false
      updateStatus('Saved')
      if (onSaved) onSaved(saved)
    } catch (err) {
      if (err.status === 409) {
        window.alert(
          'This document was modified outside the editor. Reload to get the latest version, or copy your changes and reload.',
        )
        updateStatus('Conflict: not saved')
      } else {
        window.alert('Save failed: ' + (err.data?.detail || err.message))
        updateStatus('Save failed')
      }
      saveButton.disabled = false
    }
  })

  return editorInstance
}

export function loadDocument({ projectUuid, docUuid, title, content, contentHash }) {
  currentContext = { projectUuid, docUuid, title, expectedHash: contentHash }
  dirty = false
  if (statusEl) updateStatus('No changes')
  if (saveButton) saveButton.disabled = true
  if (editorInstance) setEditorMarkdown(editorInstance, content || '')
  toolbarController?.updateStates()
}

export function clearDocument() {
  currentContext = null
  dirty = false
  if (statusEl) updateStatus('No document')
  if (saveButton) saveButton.disabled = true
  if (editorInstance) setEditorMarkdown(editorInstance, '')
}

export function destroyWritingArea() {
  if (editorInstance) {
    editorInstance.destroy()
    editorInstance = null
  }
  toolbarController = null
  currentContext = null
  dirty = false
  saveButton = null
  statusEl = null
}

function updateStatus(text) {
  if (statusEl) statusEl.textContent = text
}