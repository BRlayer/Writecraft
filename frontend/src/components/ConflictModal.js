/**
 * Blocking conflict modal. User must pick one of three options:
 *   1. Reload from disk (discard local edits).
 *   2. Keep my version (overwrite server).
 *   3. Download a copy (.md) and reload.
 */

import { t } from '../i18n/index.js'

export function showConflictModal({ localContent, currentHash, onResolve }) {
  const overlay = document.createElement('div')
  overlay.className = 'modal-overlay'
  overlay.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="conflict-title">
      <h2 id="conflict-title">${t('conflict.title')}</h2>
      <p>${t('conflict.body')}</p>
      <div class="modal-actions">
        <button type="button" class="btn btn-secondary" data-action="reload">
          ${t('conflict.reload')}
        </button>
        <button type="button" class="btn btn-secondary" data-action="copy">
          ${t('conflict.copy')}
        </button>
        <button type="button" class="btn btn-primary" data-action="keep">
          ${t('conflict.keep')}
        </button>
      </div>
    </div>
  `
  document.body.appendChild(overlay)

  overlay.querySelectorAll('button[data-action]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const action = btn.dataset.action
      overlay.remove()
      try {
        await onResolve(action, localContent, currentHash)
      } catch (err) {
        console.error('Conflict resolution failed:', err)
        window.alert(t('conflict.failed', { detail: err.message || String(err) }))
      }
    })
  })
}