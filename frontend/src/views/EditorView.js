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

export async function renderEditor(container, { projectUuid, docUuid }) {
  // Save pending changes of the previous doc before switching.
  const isSwitchingDoc =
    (lastProjectUuid && lastProjectUuid !== projectUuid) ||
    (lastProjectUuid === projectUuid && lastDocUuid !== docUuid)
  if (isSwitchingDoc) {
    try {
      await flushPendingSave()
    } catch (err) {
      console.warn('Flush before navigation failed:', err)
    }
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
      // Re-render this view to fetch the latest from server.
      renderEditor(container, { projectUuid, docUuid })
    },
  })

  try {
    const project = await api.getProject(projectUuid)

    renderExplorer(left, {
      projectUuid,
      documents: project.documents || [],
      activeDocUuid: docUuid,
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
  } catch (err) {
    left.innerHTML = ''
    center.innerHTML = `<div class="view"><div class="empty-state">Error: ${escapeHtml(String(err))}</div></div>`
    right.innerHTML = ''
  }
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}