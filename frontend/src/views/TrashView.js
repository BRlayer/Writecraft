import { api } from '../api/client.js'
import { t } from '../i18n/index.js'
import { openModal } from '../components/Modal.js'

export async function renderTrash(container) {
  container.innerHTML = `
    <div class="view">
      <div class="view-header">
        <h1>${t('trash.title')}</h1>
        <p>${t('trash.subtitle')}</p>
      </div>
      <div id="trash-area"><div class="empty-state">${t('trash.loading')}</div></div>
    </div>
  `

  const area = document.getElementById('trash-area')

  try {
    const entries = await api.getTrash()
    if (entries.length === 0) {
      area.innerHTML = `<div class="empty-state">${t('trash.empty')}</div>`
      return
    }

    area.innerHTML = `
      <div class="trash-list">
        ${entries
          .map(
            (entry) => `
          <div class="trash-card">
            <div class="trash-info">
              <h3>${escapeHtml(entry.uuid.slice(0, 8))}…</h3>
              <div class="meta">${t('trash.trashedAt', { date: escapeHtml(entry.trashed_at) })}</div>
            </div>
            <div class="trash-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-restore="${entry.uuid}">${t('trash.restore')}</button>
              <button type="button" class="btn btn-ghost btn-sm" data-delete="${entry.uuid}" style="color: var(--danger);">${t('trash.deletePermanently')}</button>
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
          window.alert(t('trash.restoreError', { detail: err.data?.detail || err.message }))
        }
      })
    })

    area.querySelectorAll('[data-delete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        confirmDelete(container, btn.dataset.delete)
      })
    })
  } catch (err) {
    area.innerHTML = `<div class="empty-state">${t('trash.error', { detail: escapeHtml(String(err)) })}</div>`
  }
}

function confirmDelete(container, projectUuid) {
  openModal({
    title: t('trash.deleteTitle'),
    body: `<p class="modal-text">${t('trash.deleteBody')}</p>`,
    actions: [
      { label: t('common.cancel'), primary: false, onClick: ({ close }) => close() },
      {
        label: t('trash.deletePermanently'),
        primary: true,
        onClick: async ({ close }) => {
          const confirm = window.prompt(t('trash.deletePrompt'))
          if (confirm !== 'DELETE') {
            window.alert(t('trash.deleteMismatch'))
            return
          }
          try {
            await api.deleteProjectPermanently(projectUuid)
            close()
            await renderTrash(container)
          } catch (err) {
            window.alert(t('trash.deleteError', { detail: err.data?.detail || err.message }))
          }
        },
      },
    ],
  })
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}