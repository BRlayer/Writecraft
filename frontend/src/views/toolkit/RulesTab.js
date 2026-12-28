import { api } from '../../api/client.js'
import { openModal } from '../../components/Modal.js'

const CATEGORIES = [
  { value: 'magic', label: 'Magic', color: '#7f5e7a' },
  { value: 'curse', label: 'Curse', color: '#a8443a' },
  { value: 'law', label: 'Law', color: '#5e6b7f' },
  { value: 'prophecy', label: 'Prophecy', color: '#9a6b2f' },
  { value: 'taboo', label: 'Taboo', color: '#b5654a' },
  { value: 'custom', label: 'Custom', color: '#6b7f5e' },
  { value: 'other', label: 'Other', color: '#77736b' },
]

const SCOPES = [
  { value: 'world', label: 'World' },
  { value: 'character', label: 'Character' },
  { value: 'location', label: 'Location' },
  { value: 'group', label: 'Group' },
]

const CATEGORY_LABELS = Object.fromEntries(CATEGORIES.map((c) => [c.value, c.label]))
const CATEGORY_COLORS = Object.fromEntries(CATEGORIES.map((c) => [c.value, c.color]))
const SCOPE_LABELS = Object.fromEntries(SCOPES.map((s) => [s.value, s.label]))

export async function renderRulesTab(container, { projectUuid }) {
  if (!projectUuid) {
    container.innerHTML = `<div class="empty-state small">Select a project to manage rules.</div>`
    return
  }

  container.innerHTML = `
    <div class="toolkit-tab-header">
      <button type="button" class="btn btn-primary" id="new-rule-btn">+ New rule</button>
      <div class="rules-filters">
        <select class="settings-select" id="rule-category-filter">
          <option value="">All categories</option>
          ${CATEGORIES.map((c) => `<option value="${c.value}">${c.label}</option>`).join('')}
        </select>
        <select class="settings-select" id="rule-scope-filter">
          <option value="">All scopes</option>
          ${SCOPES.map((s) => `<option value="${s.value}">${s.label}</option>`).join('')}
        </select>
        <select class="settings-select" id="rule-active-filter">
          <option value="">All</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>
    </div>
    <div id="rules-list"><div class="empty-state small">Loading…</div></div>
  `

  container.querySelector('#new-rule-btn').addEventListener('click', () => {
    openRuleModal(projectUuid, null, () => refresh(container, projectUuid))
  })
  container.querySelector('#rule-category-filter').addEventListener('change', () => refresh(container, projectUuid))
  container.querySelector('#rule-scope-filter').addEventListener('change', () => refresh(container, projectUuid))
  container.querySelector('#rule-active-filter').addEventListener('change', () => refresh(container, projectUuid))

  await refresh(container, projectUuid)
}

async function refresh(container, projectUuid) {
  const list = container.querySelector('#rules-list')
  const category = container.querySelector('#rule-category-filter').value || undefined
  const scope = container.querySelector('#rule-scope-filter').value || undefined
  const activeRaw = container.querySelector('#rule-active-filter').value
  const params = {}
  if (category) params.category = category
  if (scope) params.scope = scope
  if (activeRaw === 'true') params.active = 'true'
  else if (activeRaw === 'false') params.active = 'false'

  try {
    const rules = await api.listRules(projectUuid, params)
    if (!rules || rules.length === 0) {
      list.innerHTML = `<div class="empty-state small">No rules yet. Click "+ New rule" to start.</div>`
      return
    }

    list.innerHTML = `
      <div class="rules-grid">
        ${rules
          .map(
            (r) => `
          <div class="rule-card ${r.active ? '' : 'rule-inactive'}">
            <div class="rule-card-header">
              <span class="rule-category" style="background:${CATEGORY_COLORS[r.category]}20;color:${CATEGORY_COLORS[r.category]}">${CATEGORY_LABELS[r.category] || r.category}</span>
              <span class="rule-scope">${SCOPE_LABELS[r.scope] || r.scope}</span>
              ${r.active ? '' : '<span class="badge">Inactive</span>'}
            </div>
            <h3 class="rule-title">${escapeHtml(r.title)}</h3>
            ${r.description ? `<p class="rule-desc">${escapeHtml(truncate(r.description, 200))}</p>` : ''}
            ${r.consequence ? `<div class="rule-meta"><strong>Consequence:</strong> ${escapeHtml(truncate(r.consequence, 100))}</div>` : ''}
            ${r.status_note ? `<div class="rule-meta"><em>${escapeHtml(r.status_note)}</em></div>` : ''}
            ${
              r.tags && r.tags.length
                ? `<div class="rule-tags">${r.tags.map((t) => `<span class="rule-tag">#${escapeHtml(t)}</span>`).join('')}</div>`
                : ''
            }
            ${
              r.character_ids && r.character_ids.length
                ? `<div class="rule-meta">Characters: ${r.character_ids.length}</div>`
                : ''
            }
            <div class="rule-actions">
              <button type="button" class="btn btn-ghost btn-sm" data-edit="${r.id}">Edit</button>
              <button type="button" class="btn btn-ghost btn-sm" data-delete="${r.id}" style="color:var(--danger);">Delete</button>
            </div>
          </div>
        `,
          )
          .join('')}
      </div>
    `

    list.querySelectorAll('[data-edit]').forEach((b) => {
      b.addEventListener('click', () => {
        const rule = rules.find((x) => x.id === b.dataset.edit)
        if (rule) openRuleModal(projectUuid, rule, () => refresh(container, projectUuid))
      })
    })
    list.querySelectorAll('[data-delete]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (!window.confirm('Delete this rule?')) return
        try {
          await api.deleteRule(projectUuid, b.dataset.delete)
          await refresh(container, projectUuid)
        } catch (err) {
          window.alert('Could not delete: ' + errorMessage(err))
        }
      })
    })
  } catch (err) {
    list.innerHTML = `<div class="empty-state small">Error: ${escapeHtml(String(err))}</div>`
  }
}

async function openRuleModal(projectUuid, rule, onSaved) {
  const isEdit = !!rule

  let characters = []
  try {
    characters = await api.listCharacters(projectUuid)
  } catch (err) {
    console.error('Could not load characters:', err)
  }

  const categoryOptions = CATEGORIES.map(
    (c) => `<option value="${c.value}" ${isEdit && rule.category === c.value ? 'selected' : ''}>${c.label}</option>`
  ).join('')

  const scopeOptions = SCOPES.map(
    (s) => `<option value="${s.value}" ${isEdit && rule.scope === s.value ? 'selected' : ''}>${s.label}</option>`
  ).join('')

  const selectedCharIds = isEdit ? (rule.character_ids || []) : []
  const characterOptions = characters.length === 0
    ? `<p class="settings-hint">No characters yet. Create one in the Characters tab first.</p>`
    : characters
        .map(
          (c) =>
            `<label class="checkbox-row"><input type="checkbox" value="${escapeAttr(c.id)}" ${selectedCharIds.includes(c.id) ? 'checked' : ''}><span>${escapeHtml(c.name)}</span></label>`
        )
        .join('')

  const body = `
    <div class="form-field">
      <label>Title</label>
      <input type="text" id="rule-title" class="settings-input" value="${isEdit ? escapeAttr(rule.title) : ''}" autofocus>
    </div>
    <div class="form-field">
      <label>Description</label>
      <textarea id="rule-desc" class="settings-input" rows="3">${isEdit ? escapeHtml(rule.description || '') : ''}</textarea>
    </div>
    <div class="form-field">
      <label>Category</label>
      <select id="rule-category" class="settings-select">${categoryOptions}</select>
    </div>
    <div class="form-field">
      <label>Scope</label>
      <select id="rule-scope" class="settings-select">${scopeOptions}</select>
    </div>
    <div class="form-field">
      <label>Consequence (optional)</label>
      <textarea id="rule-consequence" class="settings-input" rows="2">${isEdit ? escapeHtml(rule.consequence || '') : ''}</textarea>
    </div>
    <div class="form-field">
      <label>Status note (optional)</label>
      <input type="text" id="rule-status-note" class="settings-input" value="${isEdit ? escapeAttr(rule.status_note || '') : ''}" placeholder="Broken in chapter 12">
    </div>
    <div class="form-field">
      <label>Tags (comma-separated)</label>
      <input type="text" id="rule-tags" class="settings-input" value="${isEdit ? escapeAttr((rule.tags || []).join(', ')) : ''}" placeholder="magia, sangre, rey">
    </div>
    <div class="form-field">
      <label>Affected characters</label>
      <div id="rule-characters" class="checkbox-list" role="group" aria-label="Affected characters">${characterOptions}</div>
    </div>
    <div class="form-field">
      <label class="settings-toggle">
        <input type="checkbox" id="rule-active" ${isEdit && !rule.active ? '' : 'checked'}>
        <span>Active</span>
      </label>
    </div>
  `

  const modal = openModal({
    title: isEdit ? 'Edit rule' : 'New rule',
    body,
    width: 640,
    actions: [
      { label: 'Cancel', primary: false, onClick: ({ close }) => close() },
      {
        label: isEdit ? 'Save' : 'Create',
        primary: true,
        onClick: async ({ close }) => {
          const title = modal.element.querySelector('#rule-title').value.trim()
          if (!title) {
            window.alert('Title is required.')
            return
          }
          const tagsRaw = modal.element.querySelector('#rule-tags').value
          const tags = tagsRaw.split(',').map((t) => t.trim()).filter(Boolean)
          const characterIds = Array.from(
            modal.element.querySelectorAll('#rule-characters input[type="checkbox"]:checked')
          ).map((cb) => cb.value)

          const payload = {
            title,
            description: modal.element.querySelector('#rule-desc').value,
            category: modal.element.querySelector('#rule-category').value,
            scope: modal.element.querySelector('#rule-scope').value,
            consequence: modal.element.querySelector('#rule-consequence').value,
            status_note: modal.element.querySelector('#rule-status-note').value,
            tags,
            character_ids: characterIds,
            active: modal.element.querySelector('#rule-active').checked,
          }
          try {
            if (isEdit) await api.updateRule(projectUuid, rule.id, payload)
            else await api.createRule(projectUuid, payload)
            close()
            onSaved()
          } catch (err) {
            window.alert('Could not save: ' + errorMessage(err))
          }
        },
      },
    ],
  })

  modal.element.querySelector('#rule-title').focus()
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