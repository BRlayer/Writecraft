import { api } from '../api/client.js'
import { renderExplorer } from '../components/Explorer.js'
import { renderInspector } from '../components/Inspector.js'
import {
  mountWritingArea,
  loadDocument,
  clearDocument,
  destroyWritingArea,
  flushPendingSave,
} from '../components/WritingArea.js'

let lastProjectUuid = null
let lastDocUuid = null
let currentSessionId = null

export async function renderEditor(container, { projectUuid, docUuid }) {
  const isSwitchingDoc =
    (lastProjectUuid && lastProjectUuid !== projectUuid) ||
    (lastProjectUuid === projectUuid && lastDocUuid !== docUuid)

  if (isSwitchingDoc) {
    try {
      await flushPendingSave()
    } catch (err) {
      console.warn('Flush before navigation failed:', err)
    }
    // End the previous session.
    await _endSession()
  }

  destroyWritingArea()

  lastProjectUuid = projectUuid
  lastDocUuid = docUuid

  container.innerHTML = `
    <div class="editor-layout">
      <aside class="panel panel-left" id="panel-left"></aside>
      <section class="panel-center" id="panel-center"></section>
      <aside class="panel panel-right" id="panel-right"></aside>
    </div>
  `

  const left = document.getElementById('panel-left')
  const center = document.getElementById('panel-center')
  const right = document.getElementById('panel-right')

  mountWritingArea(center, {
    onSaved: (saved) => renderInspector(right, { document: saved }),
    onReloadRequested: () => {
      renderEditor(container, { projectUuid, docUuid })
    },
  })

  try {
    const project = await api.getProject(projectUuid)
    const documents = await api.listProjectDocuments(projectUuid)
    const folders = await api.listFolders(projectUuid)
    const folderPaths = (folders || []).map((f) => f.path)

    renderExplorer(left, {
      projectUuid,
      documents: documents || [],
      folders: folderPaths,
      activeDocUuid: docUuid,
      onDocumentCreated: (created) => {
        if (created === null) {
          // Folder created; reload the current view.
          renderEditor(container, { projectUuid, docUuid })
          return
        }
        window.location.hash = `#/projects/${projectUuid}/documents/${created.uuid}`
      },
    })

    if (!docUuid) {
      renderInspector(right, { document: null })
      clearDocument()
      return
    }

    const doc = await api.getDocument(projectUuid, docUuid)
    renderInspector(right, { document: doc })
    loadDocument({
      projectUuid,
      docUuid,
      title: doc.title,
      content: doc.content,
      contentHash: doc.content_hash,
    })

    // Start a writing session for this document.
    await _startSession(projectUuid, docUuid)
  } catch (err) {
    left.innerHTML = ''
    center.innerHTML = `<div class="view"><div class="empty-state">Error: ${escapeHtml(String(err))}</div></div>`
    right.innerHTML = ''
  }
}

async function _startSession(projectUuid, docUuid) {
  try {
    const session = await api.startSession(projectUuid, docUuid)
    currentSessionId = session.id
  } catch (err) {
    console.warn('Failed to start session:', err)
    currentSessionId = null
  }
}

async function _endSession() {
  if (!currentSessionId) return
  const id = currentSessionId
  currentSessionId = null
  try {
    await api.endSession(id)
  } catch (err) {
    console.warn('Failed to end session:', err)
  }
}

// End session on tab close (best-effort).
window.addEventListener('beforeunload', () => {
  if (!currentSessionId) return
  const id = currentSessionId
  // sendBeacon can't do POST with no body easily, but a small JSON body works.
  if (navigator.sendBeacon) {
    navigator.sendBeacon(`/api/sessions/${id}/end`, new Blob([], { type: 'application/json' }))
  }
})

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}