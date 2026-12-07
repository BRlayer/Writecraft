import { openModal } from './Modal.js'
import { api } from '../api/client.js'

export function renderExplorer(
  container,
  { projectUuid, documents, folders, activeDocUuid, onDocumentCreated },
) {
  const grouped = groupByFolder(documents, folders || [])

  container.innerHTML = `
    <div class="panel-header explorer-header">
      <span>Explorer</span>
      <div class="explorer-actions">
        <button type="button" class="explorer-add-btn" id="explorer-add-doc" title="New document">+ Doc</button>
        <button type="button" class="explorer-add-btn" id="explorer-add-folder" title="New folder">+ Folder</button>
      </div>
    </div>
    <div class="panel-body">
      ${
        documents.length === 0 && (folders || []).length === 0
          ? `<div class="empty-state small">No documents yet.</div>`
          : Object.entries(grouped)
              .map(
                ([folder, docs]) => `
            <div class="explorer-group">
              <div class="explorer-folder">${escapeHtml(folder)}</div>
              ${
                docs.length === 0
                  ? `<div class="empty-state small" style="padding-left: var(--space-3);">(empty)</div>`
                  : `<ul class="explorer-list">
                      ${docs
                        .map(
                          (d) => `
                        <li>
                          <a href="#/projects/${projectUuid}/documents/${d.uuid}"
                             class="explorer-item ${d.uuid === activeDocUuid ? 'active' : ''}">
                            ${escapeHtml(d.title)}
                          </a>
                        </li>
                      `,
                        )
                        .join('')}
                    </ul>`
              }
            </div>
          `,
              )
              .join('')
      }
    </div>
  `

  container.querySelector('#explorer-add-doc').addEventListener('click', () => {
    openNewDocumentModal(projectUuid, folders || [], onDocumentCreated)
  })
  container.querySelector('#explorer-add-folder').addEventListener('click', () => {
    openNewFolderModal(projectUuid, onDocumentCreated)
  })
}

function groupByFolder(documents, folders) {
  const groups = {}

  // Start with known folders (so empty ones show).
  for (const f of folders) {
    groups[f] = []
  }

  for (const d of documents) {
    const parts = d.path.split('/')
    const folder = parts.length > 1 ? parts.slice(0, -1).join('/') : '(root)'
    if (!groups[folder]) groups[folder] = []
    groups[folder].push(d)
  }

  return groups
}

function openNewDocumentModal(projectUuid, folders, onDocumentCreated) {
  const folderOptions = folders
    .filter((f) => !f.startsWith('.'))
    .map((f) => `<option value="${escapeHtml(f)}">${escapeHtml(f)}</option>`)
    .join('')

  const body = `
    <div class="form-field">
      <label>Title</label>
      <input type="text" id="nd-title" class="settings-input" placeholder="Chapter 01" autofocus>
    </div>
    <div class="form-field">
      <label>Folder</label>
      <select id="nd-folder" class="settings-select">
        ${folderOptions || '<option value="Documents">Documents</option>'}
      </select>
    </div>
    <div class="form-field">
      <label>Initial content (optional)</label>
      <textarea id="nd-content" class="settings-input" rows="4"></textarea>
    </div>
  `

  const modal = openModal({
    title: 'New document',
    body,
    actions: [
      { label: 'Cancel', primary: false, onClick: ({ close }) => close() },
      {
        label: 'Create',
        primary: true,
        onClick: async ({ close }) => {
          const title = modal.element.querySelector('#nd-title').value.trim()
          const folder = modal.element.querySelector('#nd-folder').value
          const content = modal.element.querySelector('#nd-content').value

          if (!title) {
            window.alert('Title is required.')
            return
          }

          try {
            const created = await api.createDocument(projectUuid, {
              title,
              content,
              folder,
            })
            close()
            if (onDocumentCreated) onDocumentCreated(created)
            else window.location.hash = `#/projects/${projectUuid}/documents/${created.uuid}`
          } catch (err) {
            window.alert('Could not create document: ' + (err.data?.detail || err.message))
          }
        },
      },
    ],
  })

  modal.element.querySelector('#nd-title').focus()
}

function openNewFolderModal(projectUuid, onDocumentCreated) {
  const body = `
    <div class="form-field">
      <label>Folder name</label>
      <input type="text" id="nf-name" class="settings-input" placeholder="Drafts" autofocus>
    </div>
    <p class="settings-hint">A new folder will be created inside the project.</p>
  `

  const modal = openModal({
    title: 'New folder',
    body,
    actions: [
      { label: 'Cancel', primary: false, onClick: ({ close }) => close() },
      {
        label: 'Create',
        primary: true,
        onClick: async ({ close }) => {
          const name = modal.element.querySelector('#nf-name').value.trim()
          if (!name) {
            window.alert('Name is required.')
            return
          }
          try {
            await api.createFolder(projectUuid, { name })
            close()
            if (onDocumentCreated) onDocumentCreated(null) // trigger reload
          } catch (err) {
            window.alert('Could not create folder: ' + (err.data?.detail || err.message))
          }
        },
      },
    ],
  })

  modal.element.querySelector('#nf-name').focus()
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}