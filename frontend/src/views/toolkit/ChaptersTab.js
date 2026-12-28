import { api } from '../../api/client.js'
import { t } from '../../i18n/index.js'
import { openModal } from '../../components/Modal.js'

export async function renderChaptersTab(container, { projectUuid }) {
  if (!projectUuid) {
    container.innerHTML = `<div class="empty-state small">${t('chapters.selectProject')}</div>`
    return
  }

  container.innerHTML = `
    <div class="toolkit-tab-header">
      <button type="button" class="btn btn-primary" id="new-chapter-btn">${t('chapters.newButton')}</button>
    </div>
    <div id="chapters-list"><div class="empty-state small">${t('chapters.loading')}</div></div>
  `

  container.querySelector('#new-chapter-btn').addEventListener('click', async () => {
    const [chapters, allProjects] = await Promise.all([
      api.listChapters(projectUuid),
      api.listProjects(),
    ])

    const activeProjects = (allProjects || []).filter((p) => p.valid && (p.status === 'active' || p.status === 'completed'))

    const allDocs = await Promise.all(
      activeProjects.map(async (p) => {
        try {
          const docs = await api.listProjectDocuments(p.uuid)
          return (docs || []).map((d) => ({ ...d, project_uuid: p.uuid, project_name: p.name || p.uuid }))
        } catch {
          return []
        }
      }),
    )
    const documents = allDocs.flat()
    openChapterModal(projectUuid, documents, null, () => refresh(container, projectUuid))
  })

  await refresh(container, projectUuid)
}

async function refresh(container, projectUuid) {
  const list = container.querySelector('#chapters-list')
  try {
    const [chapters, allProjects] = await Promise.all([
      api.listChapters(projectUuid),
      api.listProjects(),
    ])

    const activeProjects = (allProjects || []).filter((p) => p.valid && (p.status === 'active' || p.status === 'completed'))
    const allDocs = await Promise.all(
      activeProjects.map(async (p) => {
        try {
          const docs = await api.listProjectDocuments(p.uuid)
          return (docs || []).map((d) => ({ ...d, project_uuid: p.uuid, project_name: p.name || p.uuid }))
        } catch {
          return []
        }
      }),
    )
    const documents = allDocs.flat()
    const docsById = Object.fromEntries(documents.map((d) => [d.uuid, d]))

    if (!chapters || chapters.length === 0) {
      list.innerHTML = `<div class="empty-state small">${t('chapters.empty')}</div>`
      return
    }

    list.innerHTML = `
      <div class="chapters-list">
        ${chapters
          .map(
            (c) => `
          <div class="chapter-row">
            <div class="chapter-order">${c.order_index}</div>
            <div class="chapter-info">
              <h3 class="chapter-title">${escapeHtml(c.title)}</h3>
              ${c.summary ? `<p class="chapter-summary">${escapeHtml(truncate(c.summary, 200))}</p>` : ''}
              ${c.document_uuid && docsById[c.document_uuid] ? `<a class="chapter-doc-link" href="#/projects/${docsById[c.document_uuid].project_uuid}/documents/${c.document_uuid}">→ ${escapeHtml(docsById[c.document_uuid].title)}</a>` : ''}
            </div>
            <div class="chapter-actions">
              <button type="button" class="btn btn-ghost btn-sm" data-edit="${c.id}">${t('chapters.edit')}</button>
              <button type="button" class="btn btn-ghost btn-sm" data-delete="${c.id}" style="color:var(--danger);">${t('chapters.delete')}</button>
            </div>
          </div>
        `,
          )
          .join('')}
      </div>
    `

    list.querySelectorAll('[data-edit]').forEach((b) => {
      b.addEventListener('click', () => {
        const ch = chapters.find((x) => x.id === b.dataset.edit)
        if (ch) openChapterModal(projectUuid, documents, ch, () => refresh(container, projectUuid))
      })
    })
    list.querySelectorAll('[data-delete]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (!window.confirm(t('chapters.deleteConfirm'))) return
        try {
          await api.deleteChapter(projectUuid, b.dataset.delete)
          await refresh(container, projectUuid)
        } catch (err) {
          window.alert(t('chapters.deleteError', { detail: errorMessage(err) }))
        }
      })
    })
  } catch (err) {
    list.innerHTML = `<div class="empty-state small">${t('chapters.error', { detail: escapeHtml(String(err)) })}</div>`
  }
}

function openChapterModal(projectUuid, documents, chapter, onSaved) {
  const isEdit = !!chapter

  // Agrupar documentos por proyecto, preservando el orden de proyecto
  const byProject = new Map()
  for (const d of documents) {
    const key = d.project_uuid
    if (!byProject.has(key)) byProject.set(key, { name: d.project_name || key, docs: [] })
    byProject.get(key).docs.push(d)
  }

  const docOptions = `
    <option value="">${t('chapters.field.documentNone')}</option>
    ${[...byProject.values()]
      .map(
        (group) => `
        <optgroup label="${escapeHtml(group.name)}">
          ${group.docs
            .map(
              (d) =>
                `<option value="${d.uuid}" ${isEdit && chapter.document_uuid === d.uuid ? 'selected' : ''}>${escapeHtml(d.title)}</option>`
            )
            .join('')}
        </optgroup>
      `
      )
      .join('')}
  `

  const body = `
    <div class="form-field">
      <label>${t('chapters.field.title')}</label>
      <input type="text" id="ch-title" class="settings-input" value="${isEdit ? escapeAttr(chapter.title) : ''}" autofocus>
    </div>
    <div class="form-field">
      <label>${t('chapters.field.order')}</label>
      <input type="number" id="ch-order" class="settings-input" value="${isEdit ? chapter.order_index : 0}">
    </div>
    <div class="form-field">
      <label>${t('chapters.field.document')}</label>
      <select id="ch-doc" class="settings-select">${docOptions}</select>
    </div>
    <div class="form-field">
      <label>${t('chapters.field.summary')}</label>
      <textarea id="ch-summary" class="settings-input" rows="4">${isEdit ? escapeHtml(chapter.summary || '') : ''}</textarea>
    </div>
  `

  const modal = openModal({
    title: isEdit ? t('chapters.modal.editTitle') : t('chapters.modal.newTitle'),
    body,
    width: 640,
    actions: [
      { label: t('common.cancel'), primary: false, onClick: ({ close }) => close() },
      {
        label: isEdit ? t('common.save') : t('common.create'),
        primary: true,
        onClick: async ({ close }) => {
          const title = modal.element.querySelector('#ch-title').value.trim()
          if (!title) {
            window.alert(t('chapters.titleRequired'))
            return
          }
          const docUuid = modal.element.querySelector('#ch-doc').value || null
          const payload = {
            title,
            summary: modal.element.querySelector('#ch-summary').value,
            order_index: Number(modal.element.querySelector('#ch-order').value) || 0,
            document_uuid: docUuid,
          }
          try {
            if (isEdit) {
              if (!docUuid && chapter.document_uuid) payload.clear_document = true
              await api.updateChapter(projectUuid, chapter.id, payload)
            } else {
              await api.createChapter(projectUuid, payload)
            }
            close()
            onSaved()
          } catch (err) {
            window.alert(t('chapters.saveError', { detail: errorMessage(err) }))
          }
        },
      },
    ],
  })

  modal.element.querySelector('#ch-title').focus()
}

function truncate(s, n) {
  return s.length > n ? s.slice(0, n - 1) + '…' : s
}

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