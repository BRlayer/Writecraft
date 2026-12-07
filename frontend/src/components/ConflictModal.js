/**
 * Blocking conflict modal. User must pick one of three options:
 *   1. Reload from disk (discard local edits).
 *   2. Keep my version (overwrite server).
 *   3. Download a copy (.md) and reload.
 */

export function showConflictModal({ localContent, currentHash, onResolve }) {
  const overlay = document.createElement('div')
  overlay.className = 'modal-overlay'
  overlay.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="conflict-title">
      <h2 id="conflict-title">Conflict detected</h2>
      <p>
        This document was modified outside Writecraft since you loaded it.
        Choose how to proceed. Your unsaved changes will be lost unless you
        save a copy.
      </p>
      <div class="modal-actions">
        <button type="button" class="btn btn-secondary" data-action="reload">
          Reload from disk
        </button>
        <button type="button" class="btn btn-secondary" data-action="copy">
          Download copy (.md)
        </button>
        <button type="button" class="btn btn-primary" data-action="keep">
          Keep my version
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
        window.alert('Resolution failed: ' + (err.message || String(err)))
      }
    })
  })
}