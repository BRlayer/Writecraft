import { api } from '../api/client.js'
import { renderExplorer } from '../components/Explorer.js'
import { renderInspector } from '../components/Inspector.js'
import {
  mountWritingArea,
  showDocument,
  destroyWritingArea,
} from '../components/WritingArea.js'

let currentProject = null
let currentDoc = null

export async function renderEditor(container, { projectUuid, docUuid }) {
  // Tear down any previous editor instance (route change).
  destroyWritingArea()
  currentProject = null
  currentDoc = null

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

  // Mount Tiptap once; content is updated per document.
  mountWritingArea(center)

  try {
    const project = await api.getProject(projectUuid)
    currentProject = project

    renderExplorer(left, {
      projectUuid,
      documents: project.documents || [],
      activeDocUuid: docUuid,
    })

    if (!docUuid) {
      renderInspector(right, { document: null })
      showDocument('')
      return
    }

    const doc = await api.getDocument(projectUuid, docUuid)
    currentDoc = doc

    renderInspector(right, { document: doc })
    showDocument(doc.content)
  } catch (err) {
    left.innerHTML = ''
    center.innerHTML = `
      <div class="view">
        <div class="empty-state">Error: ${escapeHtml(String(err))}</div>
      </div>
    `
    right.innerHTML = ''
  }
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}