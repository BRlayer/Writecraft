import { api } from '../api/client.js'
import { renderExplorer } from '../components/Explorer.js'
import { renderInspector } from '../components/Inspector.js'
import {
  mountWritingArea,
  loadDocument,
  clearDocument,
  destroyWritingArea,
  flushPendingSave,
  getAnalysisOptions,
} from '../components/WritingArea.js'
import { analyze } from '../toolkit/analysis.js'
import { t } from '../i18n/index.js'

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

  let currentDoc = null

  mountWritingArea(center, {
    onSaved: (saved) => {
      currentDoc = saved
      // Recompute analysis with the saved content, so the panel doesn't get stuck.
      let analysis = null
      try {
        analysis = analyze(saved.content || '', getAnalysisOptions())
      } catch (err) {
        console.warn('Analysis after save failed:', err)
      }
      renderInspector(right, { document: saved, analysis })
    },
    onReloadRequested: () => {
      renderEditor(container, { projectUuid, docUuid })
    },
    onAnalysis: (analysis) => {
      if (currentDoc) {
        renderInspector(right, { document: currentDoc, analysis })
      }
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
          renderEditor(container, { projectUuid, docUuid })
          return
        }
        window.location.hash = `#/projects/${projectUuid}/documents/${created.uuid}`
      },
      onDocumentChanged: async () => {
        if (docUuid) {
          try {
            await api.getDocument(projectUuid, docUuid)
            renderEditor(container, { projectUuid, docUuid })
          } catch {
            window.location.hash = `#/projects/${projectUuid}`
            renderEditor(container, { projectUuid })
          }
        } else {
          renderEditor(container, { projectUuid, docUuid })
        }
      },
    })

    if (!docUuid) {
      currentDoc = null
      renderInspector(right, { document: null })
      clearDocument()
      return
    }

    let doc
    try {
      doc = await api.getDocument(projectUuid, docUuid)
    } catch (err) {
      window.location.hash = `#/projects/${projectUuid}`
      renderEditor(container, { projectUuid })
      return
    }

    currentDoc = doc
    renderInspector(right, { document: doc })
    loadDocument({
      projectUuid,
      docUuid,
      title: doc.title,
      content: doc.content,
      contentHash: doc.content_hash,
    })

    // Initial analysis with user options, so the inspector shows metrics right away.
    try {
      const initialAnalysis = analyze(doc.content, getAnalysisOptions())
      renderInspector(right, { document: doc, analysis: initialAnalysis })
    } catch (analysisErr) {
      console.warn('Initial analysis failed:', analysisErr)
    }

    await _startSession(projectUuid, docUuid)
  } catch (err) {
    left.innerHTML = ''
    center.innerHTML = `<div class="view"><div class="empty-state">${t('editor.error', { detail: escapeHtml(String(err)) })}</div></div>`
    right.innerHTML = ''
  }
}

// ---------- Session helpers ----------
// (keep your existing implementation; the code below is a stub if missing)

let lastProjectUuid = null
let lastDocUuid = null
let currentSessionId = null

async function _startSession(projectUuid, docUuid) {
  // TODO: implement if not already present. Stub:
  try {
    const session = await api.startSession(projectUuid, docUuid)
    currentSessionId = session.id
  } catch (err) {
    console.warn('Failed to start session:', err)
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

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}