/**
 * Generic modal. Returns { close, element }.
 */

export function openModal({ title, body, actions = [], width = 600 }) {
  const overlay = document.createElement('div')
  overlay.className = 'modal-overlay'

  overlay.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true" style="max-width: ${width}px;">
      <h2>${escapeHtml(title)}</h2>
      <div class="modal-body">${body}</div>
      <div class="modal-actions">
        ${actions
          .map(
            (a, i) => `
          <button type="button" class="btn ${a.primary ? 'btn-primary' : 'btn-secondary'}" data-action-index="${i}">
            ${escapeHtml(a.label)}
          </button>
        `,
          )
          .join('')}
      </div>
    </div>
  `
  document.body.appendChild(overlay)

  function close() {
    overlay.remove()
    document.removeEventListener('keydown', onKey)
  }

  function onKey(e) {
    if (e.key === 'Escape') close()
  }
  document.addEventListener('keydown', onKey)

  overlay.querySelectorAll('[data-action-index]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const action = actions[Number(btn.dataset.actionIndex)]
      if (action?.onClick) {
        try {
          await action.onClick({ close, overlay })
        } catch (err) {
          console.error('Modal action failed:', err)
        }
      } else {
        close()
      }
    })
  })

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close()
  })

  return { close, element: overlay }
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}