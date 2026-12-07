import { api } from '../api/client.js'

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
    const entries = await requestTrash()
    if (entries.length === 0) {
      area.innerHTML = `<div class="empty-state">Trash is empty.</div>`
      return
    }

    area.innerHTML = `
      <div class="project-list">
        ${entries
          .map(
            (t) => `
          <div class="card project-card">
            <h3>${escapeHtml(t.uuid.slice(0, 8))}…</h3>
            <div class="meta">Trashed at ${escapeHtml(t.trashed_at)}</div>
          </div>
        `,
          )
          .join('')}
      </div>
    `
  } catch (err) {
    area.innerHTML = `<div class="empty-state">Error: ${escapeHtml(String(err))}</div>`
  }
}

async function requestTrash() {
  const res = await fetch('/api/trash')
  if (!res.ok) throw new Error(`GET /api/trash → ${res.status}`)
  return res.json()
}

function escapeHtml(s) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}