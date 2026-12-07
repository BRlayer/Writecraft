import { api } from '../api/client.js'
import { renderExplorer } from '../components/Explorer.js'
import { renderInspector } from '../components/Inspector.js'
import {
  mountWritingArea,
  loadDocument,
  clearDocument,
  destroyWritingArea,
} from '../components/WritingArea.js'

export async function renderEditor(container, { projectUuid, docUuid }) {
  destroyWritingArea()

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
    onSaved: (saved) => {
      // Update Inspector "Updated" and word count after save.
      renderInspector(right, { document: saved })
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