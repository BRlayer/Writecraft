import { Router } from './router/router.js'
import { renderSidebar } from './components/Sidebar.js'
import { renderDashboard } from './views/DashboardView.js'
import { renderEditor } from './views/EditorView.js'
import { renderTrash } from './views/TrashView.js'
import { renderProgress } from './views/ProgressView.js'
import { renderSettings } from './views/SettingsView.js'

const app = document.getElementById('app')

function renderShell() {
  app.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar" id="sidebar"></aside>
      <main class="main" id="main"></main>
    </div>
  `
  renderSidebar(document.getElementById('sidebar'))
}

const router = new Router({
  '/': () => renderDashboard(document.getElementById('main')),
  '/progress': () => renderProgress(document.getElementById('main')),
  '/trash': () => renderTrash(document.getElementById('main')),
  '/settings': () => renderSettings(document.getElementById('main')),
  '/projects/:projectUuid': ({ projectUuid }) =>
    renderEditor(document.getElementById('main'), { projectUuid }),
  '/projects/:projectUuid/documents/:docUuid': ({ projectUuid, docUuid }) =>
    renderEditor(document.getElementById('main'), { projectUuid, docUuid }),
  _notFound: (path) => {
    document.getElementById('main').innerHTML = `
      <div class="view">
        <div class="empty-state">Not found: ${path}</div>
      </div>
    `
  },
})

// Apply persisted theme on startup.
const savedTheme = localStorage.getItem('writecraft-theme')
if (savedTheme) {
  document.documentElement.setAttribute('data-theme', savedTheme)
}

// Apply persisted accent on startup (visual hint only for now).
const savedAccent = localStorage.getItem('writecraft-accent')
if (savedAccent) {
  // Accent tokens are not yet wired; store for future use.
}

renderShell()
router.start()