import { api } from '../api/client.js'
import { openModal } from '../components/Modal.js'

export async function renderTrash(container) {
  container.innerHTML = `
    <div class="view">
      <div class="view-header">
        <h1>Trash</h1>
        <p>Deleted projects, recoverable until permanently deleted.</p>
      </div>
      <div id="trash-area"><div class="empty-state">Loading…</div></div>
    </div>
  `

  const area = document.getElementById('trash-area')

  try {
    const entries = await api.getTrash()
    if (entries.length === 0) {
      area.innerHTML = `<div class="empty-state">Trash is empty.</div>`
      return
    }

    area.innerHTML = `
      <div class="trash-list">
        ${entries
          .map(
            (t) => `
          <div class="trash-card">
            <div class="trash-info">
              <h3>${escapeHtml(t.uuid.slice(0, 8))}…</h3>
              <div class="meta">Trashed at ${escapeHtml(t.trashed_at)}</div>
            </div>
            <div class="trash-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-restore="${t.uuid}">Restore</button>
              <button type="button" class="btn btn-ghost btn-sm" data-delete="${t.uuid}" style="color: var(--danger);">Delete permanently</button>
            </div>
          </div>
        `,
          )
          .join('')}
      </div>
    `

    area.querySelectorAll('[data-restore]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await api.restoreProject(btn.dataset.restore)
          await renderTrash(container)
        } catch (err) {
          window.alert('Could not restore: ' + (err.data?.detail || err.message))
        }
      })
    })

    area.querySelectorAll('[data-delete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        confirmDelete(container, btn.dataset.delete)
      })
    })
  } catch (err) {
    area.innerHTML = `<div class="empty-state">Error: ${escapeHtml(String(err))}</div>`
  }
}

function confirmDelete(container, projectUuid) {
  openModal({
    title: 'Delete permanently?',
    body: `<p class="modal-text">This will permanently delete the project and all its files. <strong>This cannot be undone.</strong></p>`,
    actions: [
      { label: 'Cancel', primary: false, onClick: ({ close }) => close() },
      {
        label: 'Delete permanently',
        primary: true,
        onClick: async ({ close }) => {
          const confirm = window.prompt(
            'Type "DELETE" (uppercase) to confirm permanent deletion.',
          )
          if (confirm !== 'DELETE') {
            window.alert('Confirmation mismatch. Nothing was deleted.')
            return
          }
          try {
            await api.deleteProjectPermanently(projectUuid)
            close()
            await renderTrash(container)
          } catch (err) {
            window.alert('Could not delete: ' + (err.data?.detail || err.message))
          }
        },
      },
    ],
  })
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}