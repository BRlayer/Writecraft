import { api } from '../../api/client.js'
import { openModal } from '../../components/Modal.js'

const KINDS = [
  { value: 'world', label: 'World' },
  { value: 'region', label: 'Region' },
  { value: 'city', label: 'City' },
  { value: 'building', label: 'Building' },
  { value: 'other', label: 'Other' },
]

const KIND_LABELS = Object.fromEntries(KINDS.map((k) => [k.value, k.label]))

export async function renderLocationsTab(container, { projectUuid }) {
  if (!projectUuid) {
    container.innerHTML = `<div class="empty-state small">Select a project to manage locations.</div>`
    return
  }

  container.innerHTML = `
    <div class="toolkit-tab-header">
      <button type="button" class="btn btn-primary" id="new-location-btn">+ New location</button>
    </div>
    <div id="locations-tree"><div class="empty-state small">Loading…</div></div>
  `

  container.querySelector('#new-location-btn').addEventListener('click', async () => {
    const locations = await api.listLocations(projectUuid)
    openLocationModal(projectUuid, locations, null, () => refresh(container, projectUuid))
  })

  await refresh(container, projectUuid)
}

async function refresh(container, projectUuid) {
  const tree = container.querySelector('#locations-tree')
  try {
    const locations = await api.listLocations(projectUuid)
    if (locations.length === 0) {
      tree.innerHTML = `<div class="empty-state small">No locations yet. Click "+ New location" to start.</div>`
      return
    }

    const byParent = {}
    const ids = new Set(locations.map((l) => l.id))
    for (const loc of locations) {
      const parent = loc.parent_location_id && ids.has(loc.parent_location_id)
        ? loc.parent_location_id
        : '__root__'
      if (!byParent[parent]) byParent[parent] = []
      byParent[parent].push(loc)
    }

    function renderNode(loc, depth) {
      const children = byParent[loc.id] || []
      return `
        <div class="location-node" data-id="${loc.id}" style="--depth: ${depth};">
          <div class="location-node-header">
            <span class="location-kind-badge location-kind-${loc.kind}">${KIND_LABELS[loc.kind] || loc.kind}</span>
            <span class="location-name">${escapeHtml(loc.name)}</span>
            <div class="location-node-actions">
              <button type="button" class="btn btn-ghost btn-sm" data-edit="${loc.id}">Edit</button>
              <button type="button" class="btn btn-ghost btn-sm" data-delete="${loc.id}" style="color:var(--danger);">Delete</button>
            </div>
          </div>
          ${loc.description ? `<div class="location-desc">${escapeHtml(truncate(loc.description, 160))}</div>` : ''}
          ${children.length > 0 ? `<div class="location-children">${children.map((c) => renderNode(c, depth + 1)).join('')}</div>` : ''}
        </div>
      `
    }

    const roots = byParent['__root__'] || []
    tree.innerHTML = roots.map((r) => renderNode(r, 0)).join('')

    tree.querySelectorAll('[data-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const loc = locations.find((l) => l.id === btn.dataset.edit)
        if (loc) openLocationModal(projectUuid, locations, loc, () => refresh(container, projectUuid))
      })
    })

    tree.querySelectorAll('[data-delete]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!window.confirm('Delete this location? Children will be unlinked.')) return
        try {
          await api.deleteLocation(projectUuid, btn.dataset.delete)
          await refresh(container, projectUuid)
        } catch (err) {
          window.alert('Could not delete: ' + errorMessage(err))
        }
      })
    })
  } catch (err) {
    tree.innerHTML = `<div class="empty-state small">Error: ${escapeHtml(String(err))}</div>`
  }
}

function openLocationModal(projectUuid, allLocations, location, onSaved) {
  const isEdit = !!location

  const kindOptions = KINDS.map(
    (k) => `<option value="${k.value}" ${isEdit && location.kind === k.value ? 'selected' : ''}>${k.label}</option>`
  ).join('')

  const parentOptions = `
    <option value="">— No parent (top level) —</option>
    ${allLocations
      .filter((l) => !isEdit || l.id !== location.id)
      .map(
        (l) =>
          `<option value="${l.id}" ${isEdit && location.parent_location_id === l.id ? 'selected' : ''}>${escapeHtml(l.name)} (${KIND_LABELS[l.kind]})</option>`
      )
      .join('')}
  `

  const body = `
    <div class="form-field">
      <label>Name</label>
      <input type="text" id="loc-name" class="settings-input" value="${isEdit ? escapeAttr(location.name) : ''}" autofocus>
    </div>
    <div class="form-field">
      <label>Kind</label>
      <select id="loc-kind" class="settings-select">${kindOptions}</select>
    </div>
    <div class="form-field">
      <label>Parent location (optional)</label>
      <select id="loc-parent" class="settings-select">${parentOptions}</select>
    </div>
    <div class="form-field">
      <label>Description</label>
      <textarea id="loc-desc" class="settings-input" rows="4">${isEdit ? escapeHtml(location.description || '') : ''}</textarea>
    </div>
    <div class="form-field">
      <label>Notes</label>
      <textarea id="loc-notes" class="settings-input" rows="2">${isEdit ? escapeHtml(location.notes || '') : ''}</textarea>
    </div>
  `

  const modal = openModal({
    title: isEdit ? 'Edit location' : 'New location',
    body,
    width: 640,
    actions: [
      { label: 'Cancel', primary: false, onClick: ({ close }) => close() },
      {
        label: isEdit ? 'Save' : 'Create',
        primary: true,
        onClick: async ({ close }) => {
          const name = modal.element.querySelector('#loc-name').value.trim()
          if (!name) {
            window.alert('Name is required.')
            return
          }
          const payload = {
            name,
            kind: modal.element.querySelector('#loc-kind').value,
            description: modal.element.querySelector('#loc-desc').value,
            notes: modal.element.querySelector('#loc-notes').value || null,
            parent_location_id:
              modal.element.querySelector('#loc-parent').value || null,
          }
          try {
            if (isEdit) {
              await api.updateLocation(projectUuid, location.id, payload)
            } else {
              await api.createLocation(projectUuid, payload)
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

  modal.element.querySelector('#loc-name').focus()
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