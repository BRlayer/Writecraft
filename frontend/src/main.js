import { Router } from './router/router.js'
import { renderSidebar } from './components/Sidebar.js'
import { renderDashboard } from './views/DashboardView.js'
import { renderEditor } from './views/EditorView.js'
import { renderTrash } from './views/TrashView.js'
import { renderProgress } from './views/ProgressView.js'
import { renderSettings } from './views/SettingsView.js'
import { initToasts } from './components/Toasts.js'
import { renderAchievements } from './views/AchievementsView.js'
import { renderChallenges } from './views/ChallengesView.js'
import { initDailyReminder } from './services/dailyReminder.js'
import { renderIdeas } from './views/IdeasView.js'
import { renderToolkit } from './views/ToolkitView.js'
import { initLocale } from './i18n/index.js'
import { renderCompanion } from './views/CompanionView.js'


initLocale()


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
  '/ideas': () => renderIdeas(document.getElementById('main')),
  '/toolkit': () => renderToolkit(document.getElementById('main')),
  '/companion': () => renderCompanion(document.getElementById('main')),
  '/achievements': () => renderAchievements(document.getElementById('main')),
  '/challenges': () => renderChallenges(document.getElementById('main')),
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
  document.documentElement.setAttribute('data-accent', savedAccent || 'olive')
}
initToasts()
initDailyReminder()

renderShell()
router.start()

// Re-render active view + sidebar on locale change.
window.addEventListener('writecraft:locale-changed', () => {
  renderSidebar(document.getElementById('sidebar'))
  router._handleRoute()
})

// Global shortcut: Ctrl+Shift+I opens a new idea anywhere.
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'i') {
    e.preventDefault()
    if (window.location.hash === '#/ideas') {
      // Already on the ideas view; trigger the new-idea button.
      document.querySelector('#new-idea-btn')?.click()
    } else {
      window.location.hash = '#/ideas'
      // After navigation, click the new-idea button.
      setTimeout(() => document.querySelector('#new-idea-btn')?.click(), 200)
    }
  }
})