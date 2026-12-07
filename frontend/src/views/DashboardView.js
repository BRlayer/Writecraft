import { api } from '../api/client.js'

export async function renderDashboard(container) {
  container.innerHTML = `
    <div class="view">
      <div class="view-header">
        <h1>Projects</h1>
        <p>Your writing projects.</p>
      </div>
      <div id="projects-area"><div class="empty-state">Loading…</div></div>
    </div>
  `

  const area = document.getElementById('projects-area')

  try {
    const projects = await api.listProjects()
    if (projects.length === 0) {
      area.innerHTML = `<div class="empty-state">No projects yet. (Creation UI coming soon.)</div>`
      return
    }

    area.innerHTML = `
      <div class="project-list">
        ${projects
          .map(
            (p) => `
          <button class="card project-card" data-uuid="${p.uuid}" ${p.valid ? '' : 'disabled'}>
            <h3>${escapeHtml(p.name || '(invalid project)')}</h3>
            <div class="meta">
              ${p.valid ? `${p.type} · ${p.status}` : `⚠ ${escapeHtml(p.error || 'invalid')}`}
            </div>
          </button>
        `,
          )
          .join('')}
      </div>
    `

    area.querySelectorAll('.project-card[data-uuid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.location.hash = `#/projects/${btn.dataset.uuid}`
      })
    })
  } catch (err) {
    area.innerHTML = `<div class="empty-state">Error: ${escapeHtml(String(err))}</div>`
  }
}

function escapeHtml(s) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}