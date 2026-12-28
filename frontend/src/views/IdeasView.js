import { api } from '../api/client.js'
import { t } from '../i18n/index.js'
import { openModal } from '../components/Modal.js'

const CATEGORIES = [
  'idea', 'phrase', 'metaphor', 'title', 'character',
  'plot', 'scene', 'reflection', 'fragment', 'concept',
]

const STATUS_LABELS = {
  pending: () => t('ideas.status.pending'),
  developed: () => t('ideas.status.developed'),
  archived: () => t('ideas.status.archived'),
}

const CATEGORY_LABELS = {
  idea: () => t('ideas.category.idea'),
  phrase: () => t('ideas.category.phrase'),
  metaphor: () => t('ideas.category.metaphor'),
  title: () => t('ideas.category.title'),
  character: () => t('ideas.category.character'),
  plot: () => t('ideas.category.plot'),
  scene: () => t('ideas.category.scene'),
  reflection: () => t('ideas.category.reflection'),
  fragment: () => t('ideas.category.fragment'),
  concept: () => t('ideas.category.concept'),
}

export async function renderIdeas(container) {
  container.innerHTML = `
    <div class="view ideas-view">
      <header class="view-header ideas-header">
        <div>
          <h1>${t('ideas.title')}</h1>
          <p>${t('ideas.subtitle')}</p>
        </div>
        <button type="button" class="btn btn-primary" id="new-idea-btn">${t('ideas.newButton')}</button>
      </header>

      <div class="ideas-filters" id="ideas-filters">
        <select class="settings-select" id="filter-status">
          <option value="">${t('ideas.allStatuses')}</option>
          <option value="pending">${t('ideas.status.pending')}</option>
          <option value="developed">${t('ideas.status.developed')}</option>
          <option value="archived">${t('ideas.status.archived')}</option>
        </select>
        <select class="settings-select" id="filter-category">
          <option value="">${t('ideas.allCategories')}</option>
          ${CATEGORIES.map((c) => `<option value="${c}">${CATEGORY_LABELS[c]()}</option>`).join('')}
        </select>
        <input type="text" class="settings-input" id="filter-tag" placeholder="${t('ideas.filterTagPlaceholder')}">
      </div>

      <div id="ideas-summary" class="ideas-summary"></div>

      <div id="ideas-list"><div class="empty-state small">${t('ideas.loading')}</div></div>
    </div>
  `

  container.querySelector('#new-idea-btn').addEventListener('click', () => {
    openIdeaModal(null, () => refresh(container))
  })

  container.querySelector('#filter-status').addEventListener('change', () => refresh(container))
  container.querySelector('#filter-category').addEventListener('change', () => refresh(container))
  container.querySelector('#filter-tag').addEventListener('input', debounce(() => refresh(container), 300))

  await refresh(container)
}

async function refresh(container) {
  const status = container.querySelector('#filter-status').value || undefined
  const category = container.querySelector('#filter-category').value || undefined
  const tag = container.querySelector('#filter-tag').value.trim() || undefined

  const params = {}
  if (status) params.status = status
  if (category) params.category = category
  if (tag) params.tag = tag

  try {
    const [ideas, summary] = await Promise.all([
      api.listIdeas(params),
      api.getIdeasSummary(),
    ])
    renderSummary(container, summary)
    renderList(container, ideas)
  } catch (err) {
    container.querySelector('#ideas-list').innerHTML = `<div class="empty-state small">${t('ideas.error', { detail: escapeHtml(String(err)) })}</div>`
  }
}

function renderSummary(container, summary) {
  const el = container.querySelector('#ideas-summary')
  el.innerHTML = `
    <div class="ideas-summary-cards">
      <div class="ideas-summary-card"><strong>${summary.total}</strong> ${t('ideas.summary.total')}</div>
      <div class="ideas-summary-card"><strong>${summary.pending}</strong> ${t('ideas.summary.pending')}</div>
      <div class="ideas-summary-card"><strong>${summary.developed}</strong> ${t('ideas.summary.developed')}</div>
      <div class="ideas-summary-card"><strong>${summary.archived}</strong> ${t('ideas.summary.archived')}</div>
    </div>
  `
}

function renderList(container, ideas) {
  const list = container.querySelector('#ideas-list')
  if (!ideas || ideas.length === 0) {
    list.innerHTML = `<div class="empty-state small">${t('ideas.empty')}</div>`
    return
  }

  list.innerHTML = `
    <div class="ideas-grid">
      ${ideas
        .map(
          (idea) => `
        <div class="idea-card" data-id="${idea.id}">
          <div class="idea-card-header">
            <span class="idea-category">${escapeHtml(CATEGORY_LABELS[idea.category]?.() || idea.category)}</span>
            <span class="idea-status idea-status-${idea.status}">${escapeHtml(STATUS_LABELS[idea.status]?.() || idea.status)}</span>
          </div>
          <h3 class="idea-title">${escapeHtml(idea.title || t('ideas.noTitle'))}</h3>
          <p class="idea-content">${escapeHtml(truncate(idea.content, 200))}</p>
          ${
            idea.tags && idea.tags.length
              ? `<div class="idea-tags">${idea.tags.map((tag) => `<span class="idea-tag">#${escapeHtml(tag)}</span>`).join('')}</div>`
              : ''
          }
          <div class="idea-actions">
            <button type="button" class="btn btn-ghost btn-sm" data-convert="${idea.id}">${t('ideas.action.convert')}</button>
            <button type="button" class="btn btn-ghost btn-sm" data-edit="${idea.id}">${t('ideas.action.edit')}</button>
            <button type="button" class="btn btn-ghost btn-sm" data-archive="${idea.id}">${idea.status === 'archived' ? t('ideas.action.unarchive') : t('ideas.action.archive')}</button>
            <button type="button" class="btn btn-ghost btn-sm" data-delete="${idea.id}" style="color:var(--danger);">${t('ideas.action.delete')}</button>
          </div>
        </div>
      `,
        )
        .join('')}
    </div>
  `

  list.addEventListener('click', async (e) => {
    const editBtn = e.target.closest('[data-edit]')
    if (editBtn) {
      const idea = ideas.find((i) => i.id === editBtn.dataset.edit)
      if (idea) openIdeaModal(idea, () => refresh(container))
      return
    }
    const archiveBtn = e.target.closest('[data-archive]')
    if (archiveBtn) {
      const idea = ideas.find((i) => i.id === archiveBtn.dataset.archive)
      if (!idea) return
      const newStatus = idea.status === 'archived' ? 'pending' : 'archived'
      try {
        await api.updateIdea(idea.id, { status: newStatus })
        await refresh(container)
      } catch (err) {
        window.alert(t('ideas.updateError', { detail: errorMessage(err) }))
      }
      return
    }
    const deleteBtn = e.target.closest('[data-delete]')
    if (deleteBtn) {
      if (window.confirm(t('ideas.deleteConfirm'))) {
        try {
          await api.deleteIdea(deleteBtn.dataset.delete)
          await refresh(container)
        } catch (err) {
          window.alert(t('ideas.deleteError', { detail: errorMessage(err) }))
        }
      }
    }
    const convertBtn = e.target.closest('[data-convert]')
    if (convertBtn) {
    const idea = ideas.find((i) => i.id === convertBtn.dataset.convert)
    if (idea) openConvertModal(idea, container)
    return
    }
  })
}

function openIdeaModal(idea, onSaved) {
  const isEdit = !!idea
  const body = `
    <div class="form-field">
      <label>${t('ideas.field.content')}</label>
      <textarea id="idea-content" class="settings-input" rows="6" placeholder="${t('ideas.field.contentPlaceholder')}" autofocus>${isEdit ? escapeHtml(idea.content) : ''}</textarea>
    </div>
    <div class="form-field">
      <label>${t('ideas.field.title')}</label>
      <input type="text" id="idea-title" class="settings-input" value="${isEdit ? escapeAttr(idea.title) : ''}" placeholder="${t('ideas.field.titlePlaceholder')}">
    </div>
    <div class="form-field">
      <label>${t('ideas.field.category')}</label>
      <select id="idea-category" class="settings-select">
        ${CATEGORIES.map((c) => `<option value="${c}" ${isEdit && idea.category === c ? 'selected' : ''}>${CATEGORY_LABELS[c]()}</option>`).join('')}
      </select>
    </div>
    <div class="form-field">
      <label>${t('ideas.field.tags')}</label>
      <input type="text" id="idea-tags" class="settings-input" value="${isEdit ? escapeAttr((idea.tags || []).join(', ')) : ''}" placeholder="${t('ideas.field.tagsPlaceholder')}">
    </div>
  `

  const modal = openModal({
    title: isEdit ? 'Edit idea' : 'New idea',
    body,
    actions: [
      { label: 'Cancel', primary: false, onClick: ({ close }) => close() },
      {
        label: isEdit ? 'Save' : 'Create',
        primary: true,
        onClick: async ({ close }) => {
          const content = modal.element.querySelector('#idea-content').value.trim()
          const title = modal.element.querySelector('#idea-title').value.trim()
          const category = modal.element.querySelector('#idea-category').value
          const tagsRaw = modal.element.querySelector('#idea-tags').value
          const tags = tagsRaw
            .split(',')
            .map((tag) => tag.trim())
            .filter(Boolean)

          if (!content) {
            window.alert('Content is required.')
            return
          }

          try {
            if (isEdit) {
              await api.updateIdea(idea.id, { title, content, category, tags })
            } else {
              await api.createIdea({ title, content, category, tags })
            }
            close()
            onSaved()
          } catch (err) {
            window.alert('Could not save idea: ' + errorMessage(err))
          }
        },
      },
    ],
  })

  modal.element.querySelector('#idea-content').focus()
}

function debounce(fn, ms) {
  let timer = null
  return (...args) => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => fn(...args), ms)
  }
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

async function openConvertModal(idea, container) {
  let projects = []
  try {
    projects = await api.listProjects()
    projects = projects.filter((p) => p.valid && p.status === 'active')
  } catch (err) {
    window.alert(t('ideas.convert.loadProjectsError', { detail: errorMessage(err) }))
    return
  }

  if (projects.length === 0) {
    window.alert(t('ideas.convert.noProjects'))
    return
  }

  const projectOptions = projects
    .map((p) => `<option value="${p.uuid}">${escapeHtml(p.name || t('ideas.convert.unnamedProject'))}</option>`)
    .join('')

  const body = `
    <div class="form-field">
      <label>${t('ideas.convert.field.project')}</label>
      <select id="convert-project" class="settings-select">${projectOptions}</select>
    </div>
    <div class="form-field">
      <label>${t('ideas.convert.field.folder')}</label>
      <select id="convert-folder" class="settings-select">
        <option value="Documents">${t('ideas.convert.field.folderDefault')}</option>
      </select>
    </div>
    <div class="form-field">
      <label>${t('ideas.convert.field.title')}</label>
      <input type="text" id="convert-title" class="settings-input" value="${escapeAttr(idea.title || t('ideas.convert.untitled'))}">
    </div>
  `

  const modal = openModal({
    title: t('ideas.convert.title'),
    body,
    actions: [
      { label: t('common.cancel'), primary: false, onClick: ({ close }) => close() },
      {
        label: t('ideas.convert.button'),
        primary: true,
        onClick: async ({ close }) => {
          const projectUuid = modal.element.querySelector('#convert-project').value
          const folder = modal.element.querySelector('#convert-folder').value
          const title = modal.element.querySelector('#convert-title').value.trim() || t('ideas.convert.untitled')

          try {
            const result = await api.convertIdea(idea.id, {
              project_uuid: projectUuid,
              folder,
              title,
            })
            close()
            await refresh(container)
            window.location.hash = `#/projects/${result.project_uuid}/documents/${result.document_uuid}`
          } catch (err) {
            window.alert(t('ideas.convert.error', { detail: errorMessage(err) }))
          }
        },
      },
    ],
  })

  const projectSelect = modal.element.querySelector('#convert-project')
  const folderSelect = modal.element.querySelector('#convert-folder')

  async function loadFolders() {
    const pid = projectSelect.value
    folderSelect.innerHTML = `<option value="Documents">${t('ideas.convert.field.folderDefault')}</option>`
    if (!pid) return
    try {
      const folders = await api.listFolders(pid)
      for (const f of folders || []) {
        if (f.path.startsWith('.')) continue
        const opt = document.createElement('option')
        opt.value = f.path
        opt.textContent = f.path
        folderSelect.appendChild(opt)
      }
    } catch (err) {
      console.warn('Could not load folders:', err)
    }
  }
  projectSelect.addEventListener('change', loadFolders)
  loadFolders()
}