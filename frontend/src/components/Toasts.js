/**
 * Minimal toast system. Toasts appear top-right, stack, and auto-dismiss.
 * Usage:
 *   initToasts()
 *   showToast({ title, body, kind, duration })
 */

let container = null
const shownIds = new Set()

export function initToasts() {
  if (container) return
  container = document.createElement('div')
  container.className = 'toast-container'
  document.body.appendChild(container)
}

export function showToast({ title, body = null, kind = 'info', duration = 5000 }) {
  if (!container) initToasts()

  const toast = document.createElement('div')
  toast.className = `toast toast-${kind}`
  toast.innerHTML = `
    <div class="toast-title">${escapeHtml(title)}</div>
    ${body ? `<div class="toast-body">${escapeHtml(body)}</div>` : ''}
  `
  container.appendChild(toast)

  setTimeout(() => {
    toast.classList.add('toast-hide')
    setTimeout(() => toast.remove(), 300)
  }, duration)
}

/**
 * Show a toast for each new notification (by id). Idempotent per session:
 * a notification is only shown once.
 */
export function toastNewNotifications(notifications) {
  for (const n of notifications) {
    if (shownIds.has(n.id)) continue
    shownIds.add(n.id)
    showToast({
      title: n.title,
      body: n.body || null,
      kind: n.kind === 'achievement' ? 'success' : n.kind === 'challenge' ? 'info' : 'info',
    })
  }
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}