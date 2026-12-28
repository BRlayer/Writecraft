import { openModal } from './Modal.js'
import { api } from '../api/client.js'
import { t } from '../i18n/index.js'

export function renderExplorer(
  container,
  { projectUuid, documents, folders, activeDocUuid, onDocumentCreated, onDocumentChanged },
) {
  const grouped = groupByFolder(documents, folders || [])

  container.innerHTML = `
    <div class="panel-header explorer-header">
      <span>${t('explorer.title')}</span>
      <div class="explorer-actions">
        <button type="button" class="explorer-add-btn" id="explorer-add-doc" title="${t('explorer.newDoc')}">${t('explorer.newDocShort')}</button>
        <button type="button" class="explorer-add-btn" id="explorer-add-folder" title="${t('explorer.newFolder')}">${t('explorer.newFolderShort')}</button>
      </div>
    </div>
    <div class="panel-body">
      ${
        documents.length === 0 && (folders || []).length === 0
          ? `<div class="empty-state small">${t('explorer.empty')}</div>`
          : Object.entries(grouped)
              .map(
                ([folder, docs]) => `
            <div class="explorer-group">
              <div class="explorer-folder-wrapper">
                <div class="explorer-folder">${escapeHtml(folder === '(root)' ? t('explorer.rootFolder') : folder)}</div>
                ${
                  folder !== '(root)'
                    ? `<button type="button" class="explorer-folder-menu"
                               data-folder="${escapeAttr(folder)}"
                               title="${t('explorer.moreOptions')}">⋯</button>`
                    : ''
                }
              </div>
              ${
                docs.length === 0
                  ? `<div class="empty-state small" style="padding-left: var(--space-3);">${t('explorer.emptyFolder')}</div>`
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
                                  title="${t('explorer.moreOptions')}">⋯</button>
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
    <button type="button" class="doc-menu-item" data-action="rename">${t('explorer.rename')}</button>
    <button type="button" class="doc-menu-item danger" data-action="delete">${t('explorer.delete')}</button>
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
      <label>${t('explorer.renameField')}</label>
      <input type="text" id="rename-title" class="settings-input" value="${escapeAttr(currentTitle)}" autofocus>
    </div>
  `

  const modal = openModal({
    title: t('explorer.renameTitle'),
    body,
    actions: [
      { label: t('common.cancel'), primary: false, onClick: ({ close }) => close() },
      {
        label: t('explorer.renameButton'),
        primary: true,
        onClick: async ({ close }) => {
          const title = modal.element.querySelector('#rename-title').value.trim()
          if (!title) {
            window.alert(t('explorer.titleRequired'))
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
            window.alert(t('explorer.renameError', { detail: errorMessage(err) }))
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
    title: t('explorer.deleteDocTitle'),
    body: `<p class="modal-text">${t('explorer.deleteDocBody', { title: escapeHtml(docTitle) })}</p>`,
    actions: [
      { label: t('common.cancel'), primary: false, onClick: ({ close }) => close() },
      {
        label: t('explorer.delete'),
        primary: true,
        onClick: async ({ close }) => {
          try {
            await api.deleteDocument(projectUuid, docUuid)
            close()
            if (onDocumentChanged) onDocumentChanged()
          } catch (err) {
            window.alert(t('explorer.deleteDocError', { detail: errorMessage(err) }))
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
    <button type="button" class="doc-menu-item danger" data-action="delete-folder">${t('explorer.deleteFolder')}</button>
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
    title: t('explorer.deleteFolderTitle'),
    body: `<p class="modal-text">${t('explorer.deleteFolderBody', { path: escapeHtml(folderPath) })}</p>`,
    actions: [
      { label: t('common.cancel'), primary: false, onClick: ({ close }) => close() },
      {
        label: t('explorer.deleteFolder'),
        primary: true,
        onClick: async ({ close }) => {
          try {
            await api.deleteFolder(projectUuid, folderPath)
            close()
            if (onDocumentChanged) onDocumentChanged()
          } catch (err) {
            window.alert(t('explorer.deleteFolderError', { detail: errorMessage(err) }))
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
      <label>${t('explorer.field.title')}</label>
      <input type="text" id="nd-title" class="settings-input" placeholder="${t('explorer.newDocTitlePlaceholder')}" autofocus>
    </div>
    <div class="form-field">
      <label>${t('explorer.newDocFolder')}</label>
      <select id="nd-folder" class="settings-select">
        ${folderOptions || `<option value="Documents">${t('explorer.newDocFolderDefault')}</option>`}
      </select>
    </div>
    <div class="form-field">
      <label>${t('explorer.newDocContent')}</label>
      <textarea id="nd-content" class="settings-input" rows="4"></textarea>
    </div>
  `

  const modal = openModal({
    title: t('explorer.newDocTitle'),
    body,
    actions: [
      { label: t('common.cancel'), primary: false, onClick: ({ close }) => close() },
      {
        label: t('common.create'),
        primary: true,
        onClick: async ({ close }) => {
          const title = modal.element.querySelector('#nd-title').value.trim()
          const folder = modal.element.querySelector('#nd-folder').value
          const content = modal.element.querySelector('#nd-content').value

          if (!title) {
            window.alert(t('explorer.titleRequired'))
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
            window.alert(t('explorer.newDocError', { detail: errorMessage(err) }))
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
      <label>${t('explorer.newFolderField')}</label>
      <input type="text" id="nf-name" class="settings-input" placeholder="${t('explorer.newFolderPlaceholder')}" autofocus>
    </div>
    <p class="settings-hint">${t('explorer.newFolderHint')}</p>
  `

  const modal = openModal({
    title: t('explorer.newFolderTitle'),
    body,
    actions: [
      { label: t('common.cancel'), primary: false, onClick: ({ close }) => close() },
      {
        label: t('common.create'),
        primary: true,
        onClick: async ({ close }) => {
          const name = modal.element.querySelector('#nf-name').value.trim()
          if (!name) {
            window.alert(t('explorer.nameRequired'))
            return
          }
          try {
            await api.createFolder(projectUuid, { name })
            close()
            if (onDocumentCreated) onDocumentCreated(null)
          } catch (err) {
            window.alert(t('explorer.newFolderError', { detail: errorMessage(err) }))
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