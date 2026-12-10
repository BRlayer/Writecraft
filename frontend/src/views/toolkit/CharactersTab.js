import { api } from '../../api/client.js'
import { openModal } from '../../components/Modal.js'

const ROLES = [
  { value: 'protagonist', label: 'Protagonist' },
  { value: 'antagonist', label: 'Antagonist' },
  { value: 'supporting', label: 'Supporting' },
  { value: 'minor', label: 'Minor' },
]

const ROLE_LABELS = Object.fromEntries(ROLES.map((r) => [r.value, r.label]))

export async function renderCharactersTab(container, { projectUuid }) {
  if (!projectUuid) {
    container.innerHTML = `<div class="empty-state small">Select a project to manage characters.</div>`
    return
  }

  container.innerHTML = `
    <div class="toolkit-tab-header">
      <button type="button" class="btn btn-primary" id="new-character-btn">+ New character</button>
      <select class="settings-select" id="character-role-filter">
        <option value="">All roles</option>
        ${ROLES.map((r) => `<option value="${r.value}">${r.label}</option>`).join('')}
      </select>
    </div>
    <div id="characters-list"><div class="empty-state small">Loading…</div></div>
  `

  container.querySelector('#new-character-btn').addEventListener('click', () => {
    openCharacterModal(projectUuid, null, () => refresh(container, projectUuid))
  })
  container.querySelector('#character-role-filter').addEventListener('change', () => {
    refresh(container, projectUuid)
  })

  await refresh(container, projectUuid)
}

async function refresh(container, projectUuid) {
  const list = container.querySelector('#characters-list')
  const role = container.querySelector('#character-role-filter').value || null

  try {
    const characters = await api.listCharacters(projectUuid, role)
    if (!characters || characters.length === 0) {
      list.innerHTML = `<div class="empty-state small">No characters yet. Click "+ New character" to start.</div>`
      return
    }

    list.innerHTML = `
      <div class="characters-grid">
        ${characters
          .map(
            (c) => `
          <div class="character-card" data-id="${c.id}">
            <div class="character-card-header">
              <span class="character-role character-role-${c.role}">${ROLE_LABELS[c.role] || c.role}</span>
            </div>
            <h3 class="character-name">${escapeHtml(c.name)}</h3>
            ${
              c.description
                ? `<p class="character-description">${escapeHtml(truncate(c.description, 160))}</p>`
                : ''
            }
            ${
              c.motivation
                ? `<div class="character-meta"><strong>Motivation:</strong> ${escapeHtml(truncate(c.motivation, 80))}</div>`
                : ''
            }
            <div class="character-actions">
              <button type="button" class="btn btn-ghost btn-sm" data-edit="${c.id}">Edit</button>
              <button type="button" class="btn btn-ghost btn-sm" data-delete="${c.id}" style="color:var(--danger);">Delete</button>
            </div>
          </div>
        `,
          )
          .join('')}
      </div>
    `

    list.querySelectorAll('[data-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const char = characters.find((c) => c.id === btn.dataset.edit)
        if (char) openCharacterModal(projectUuid, char, () => refresh(container, projectUuid))
      })
    })

    list.querySelectorAll('[data-delete]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!window.confirm('Delete this character? This cannot be undone.')) return
        try {
          await api.deleteCharacter(projectUuid, btn.dataset.delete)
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

function openCharacterModal(projectUuid, character, onSaved) {
  const isEdit = !!character
  const body = `
    <div class="form-field">
      <label>Name</label>
      <input type="text" id="char-name" class="settings-input" value="${isEdit ? escapeAttr(character.name) : ''}" autofocus>
    </div>
    <div class="form-field">
      <label>Role</label>
      <select id="char-role" class="settings-select">
        ${ROLES.map((r) => `<option value="${r.value}" ${isEdit && character.role === r.value ? 'selected' : ''}>${r.label}</option>`).join('')}
      </select>
    </div>
    <div class="form-field">
      <label>Description</label>
      <textarea id="char-description" class="settings-input" rows="3">${isEdit ? escapeHtml(character.description || '') : ''}</textarea>
    </div>
    <div class="form-field">
      <label>Age</label>
      <input type="text" id="char-age" class="settings-input" value="${isEdit ? escapeAttr(character.age || '') : ''}">
    </div>
    <div class="form-field">
      <label>Appearance</label>
      <textarea id="char-appearance" class="settings-input" rows="2">${isEdit ? escapeHtml(character.appearance || '') : ''}</textarea>
    </div>
    <div class="form-field">
      <label>Motivation</label>
      <textarea id="char-motivation" class="settings-input" rows="2">${isEdit ? escapeHtml(character.motivation || '') : ''}</textarea>
    </div>
    <div class="form-field">
      <label>Background</label>
      <textarea id="char-background" class="settings-input" rows="2">${isEdit ? escapeHtml(character.background || '') : ''}</textarea>
    </div>
    <div class="form-field">
      <label>Notes</label>
      <textarea id="char-notes" class="settings-input" rows="2">${isEdit ? escapeHtml(character.notes || '') : ''}</textarea>
    </div>
  `

  const modal = openModal({
    title: isEdit ? 'Edit character' : 'New character',
    body,
    width: 640,
    actions: [
      { label: 'Cancel', primary: false, onClick: ({ close }) => close() },
      {
        label: isEdit ? 'Save' : 'Create',
        primary: true,
        onClick: async ({ close }) => {
          const name = modal.element.querySelector('#char-name').value.trim()
          if (!name) {
            window.alert('Name is required.')
            return
          }
          const payload = {
            name,
            role: modal.element.querySelector('#char-role').value,
            description: modal.element.querySelector('#char-description').value,
            age: modal.element.querySelector('#char-age').value || null,
            appearance: modal.element.querySelector('#char-appearance').value || null,
            motivation: modal.element.querySelector('#char-motivation').value || null,
            background: modal.element.querySelector('#char-background').value || null,
            notes: modal.element.querySelector('#char-notes').value || null,
          }
          try {
            if (isEdit) {
              await api.updateCharacter(projectUuid, character.id, payload)
            } else {
              await api.createCharacter(projectUuid, payload)
            }
            close()
            onSaved()
          } catch (err) {
            window.alert('Could not save: ' + errorMessage(err))
          }
        },
      },
    ],
  })

  modal.element.querySelector('#char-name').focus()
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