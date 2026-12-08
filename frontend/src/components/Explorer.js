import { openModal } from './Modal.js'
import { api } from '../api/client.js'

export function renderExplorer(
  container,
  { projectUuid, documents, folders, activeDocUuid, onDocumentCreated, onDocumentChanged },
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
              <div class="explorer-folder-wrapper">
                <div class="explorer-folder">${escapeHtml(folder)}</div>
                ${
                  folder !== '(root)'
                    ? `<button type="button" class="explorer-folder-menu"
                               data-folder="${escapeAttr(folder)}"
                               title="More options">⋯</button>`
                    : ''
                }
              </div>
              ${
                docs.length === 0
                  ? `<div class="empty-state small" style="padding-left: var(--space-3);">(empty)</div>`
                  : `<ul class="explorer-list">
                      ${docs
                        .map(
                          (d) => `
                        <li class="explorer-item-wrapper">
                          <a href="#/projects/${projectUuid}/documents/${d.uuid}"
                             class="explorer-item ${d.uuid === activeDocUuid ? 'active' : ''}">
                            ${escapeHtml(d.title)}
                          </a>
                          <button type="button" class="explorer-item-menu"
                                  data-doc-uuid="${d.uuid}"
                                  data-doc-title="${escapeAttr(d.title)}"
                                  title="More options">⋯</button>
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

  // Delegate: document menu + folder menu.
  container.addEventListener('click', (e) => {
    const docMenuBtn = e.target.closest('.explorer-item-menu')
    if (docMenuBtn) {
      e.preventDefault()
      e.stopPropagation()
      openDocumentMenu(projectUuid, docMenuBtn, onDocumentChanged)
      return
    }
    const folderMenuBtn = e.target.closest('.explorer-folder-menu')
    if (folderMenuBtn) {
      e.preventDefault()
      e.stopPropagation()
      openFolderMenu(projectUuid, folderMenuBtn, onDocumentChanged)
    }
  })
}

// ---------- Document menu ----------

function openDocumentMenu(projectUuid, anchor, onDocumentChanged) {
  document.querySelectorAll('.doc-menu-popover').forEach((el) => el.remove())

  const docUuid = anchor.dataset.docUuid
  const docTitle = anchor.dataset.docTitle

  const popover = document.createElement('div')
  popover.className = 'doc-menu-popover'
  popover.innerHTML = `
    <button type="button" class="doc-menu-item" data-action="rename">Rename</button>
    <button type="button" class="doc-menu-item danger" data-action="delete">Delete</button>
  `
  document.body.appendChild(popover)
  positionPopover(popover, anchor)

  const close = makeClose(popover, anchor)

  popover.querySelector('[data-action="rename"]').addEventListener('click', () => {
    close()
    openRenameModal(projectUuid, docUuid, docTitle, onDocumentChanged)
  })
  popover.querySelector('[data-action="delete"]').addEventListener('click', () => {
    close()
    confirmDeleteDocument(projectUuid, docUuid, docTitle, onDocumentChanged)
  })
}

function openRenameModal(projectUuid, docUuid, currentTitle, onDocumentChanged) {
  const body = `
    <div class="form-field">
      <label>New title</label>
      <input type="text" id="rename-title" class="settings-input" value="${escapeAttr(currentTitle)}" autofocus>
    </div>
  `

  const modal = openModal({
    title: 'Rename document',
    body,
    actions: [
      { label: 'Cancel', primary: false, onClick: ({ close }) => close() },
      {
        label: 'Rename',
        primary: true,
        onClick: async ({ close }) => {
          const title = modal.element.querySelector('#rename-title').value.trim()
          if (!title) {
            window.alert('Title is required.')
            return
          }
          if (title === currentTitle) {
            close()
            return
          }
          try {
            await api.renameDocument(projectUuid, docUuid, { title })
            close()
            if (onDocumentChanged) onDocumentChanged()
          } catch (err) {
            window.alert('Could not rename: ' + errorMessage(err))
          }
        },
      },
    ],
  })

  const input = modal.element.querySelector('#rename-title')
  input.focus()
  input.select()
}

function confirmDeleteDocument(projectUuid, docUuid, docTitle, onDocumentChanged) {
  openModal({
    title: 'Delete document?',
    body: `<p class="modal-text">"${escapeHtml(docTitle)}" will be moved to <code>.writecraft/trash/</code>. You can recover it manually if needed.</p>`,
    actions: [
      { label: 'Cancel', primary: false, onClick: ({ close }) => close() },
      {
        label: 'Delete',
        primary: true,
        onClick: async ({ close }) => {
          try {
            await api.deleteDocument(projectUuid, docUuid)
            close()
            if (onDocumentChanged) onDocumentChanged()
          } catch (err) {
            window.alert('Could not delete: ' + errorMessage(err))
          }
        },
      },
    ],
  })
}

// ---------- Folder menu ----------

function openFolderMenu(projectUuid, anchor, onDocumentChanged) {
  document.querySelectorAll('.doc-menu-popover').forEach((el) => el.remove())

  const folderPath = anchor.dataset.folder

  const popover = document.createElement('div')
  popover.className = 'doc-menu-popover'
  popover.innerHTML = `
    <button type="button" class="doc-menu-item danger" data-action="delete-folder">Delete folder</button>
  `
  document.body.appendChild(popover)
  positionPopover(popover, anchor)

  const close = makeClose(popover, anchor)

  popover.querySelector('[data-action="delete-folder"]').addEventListener('click', () => {
    close()
    confirmDeleteFolder(projectUuid, folderPath, onDocumentChanged)
  })
}

function confirmDeleteFolder(projectUuid, folderPath, onDocumentChanged) {
  openModal({
    title: 'Delete folder?',
    body: `<p class="modal-text">"${escapeHtml(folderPath)}" and all its contents will be moved to <code>.writecraft/trash/</code>. You can recover them manually if needed.</p>`,
    actions: [
      { label: 'Cancel', primary: false, onClick: ({ close }) => close() },
      {
        label: 'Delete folder',
        primary: true,
        onClick: async ({ close }) => {
          try {
            await api.deleteFolder(projectUuid, folderPath)
            close()
            if (onDocumentChanged) onDocumentChanged()
          } catch (err) {
            window.alert('Could not delete folder: ' + errorMessage(err))
          }
        },
      },
    ],
  })
}

// ---------- Popover helpers ----------

function positionPopover(popover, anchor) {
  const rect = anchor.getBoundingClientRect()
  popover.style.position = 'fixed'
  popover.style.top = `${rect.bottom + 4}px`
  popover.style.left = `${rect.left}px`
  popover.style.zIndex = '9500'
}

function makeClose(popover, anchor) {
  function outside(e) {
    if (!popover.contains(e.target) && e.target !== anchor) {
      popover.remove()
      document.removeEventListener('click', outside)
    }
  }
  setTimeout(() => document.addEventListener('click', outside), 0)
  return () => {
    popover.remove()
    document.removeEventListener('click', outside)
  }
}

// ---------- Grouping ----------

function groupByFolder(documents, folders) {
  const groups = {}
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

// ---------- Create modals ----------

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
            window.alert('Could not create document: ' + errorMessage(err))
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
            if (onDocumentCreated) onDocumentCreated(null)
          } catch (err) {
            window.alert('Could not create folder: ' + errorMessage(err))
          }
        },
      },
    ],
  })

  modal.element.querySelector('#nf-name').focus()
}

// ---------- Utilities ----------

function errorMessage(err) {
  const d = err?.data?.detail
  if (typeof d === 'string') return d
  if (Array.isArray(d)) return d.map((e) => e.msg || JSON.stringify(e)).join('; ')
  if (d && typeof d === 'object') return JSON.stringify(d)
  return err?.message || String(err)
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function escapeAttr(s) {
  return String(s).replace(/"/g, '&quot;')
}