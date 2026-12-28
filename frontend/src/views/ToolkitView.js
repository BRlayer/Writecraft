import { renderCharactersTab } from './toolkit/CharactersTab.js'
import { renderRelationshipsTab } from './toolkit/RelationshipsTab.js'
import { renderTimelineTab } from './toolkit/TimelineTab.js'
import { api } from '../api/client.js'
import { renderLocationsTab } from './toolkit/LocationsTab.js'
import { renderPlotsTab } from './toolkit/PlotsTab.js'
import { renderChaptersTab } from './toolkit/ChaptersTab.js'
import { renderPoetryTab } from './toolkit/PoetryTab.js'
import { renderRulesTab } from './toolkit/RulesTab.js'

const TABS = [
  { id: 'characters', label: 'Characters', render: renderCharactersTab },
  { id: 'relationships', label: 'Relationships', render: renderRelationshipsTab },
  { id: 'locations', label: 'Locations', render: renderLocationsTab },
  { id: 'timeline', label: 'Timeline', render: renderTimelineTab },
  { id: 'plots', label: 'Plots', render: renderPlotsTab },
  { id: 'chapters', label: 'Chapters', render: renderChaptersTab },
  { id: 'rules', label: 'Rules', render: renderRulesTab },
  { id: 'poetry', label: 'Poetry', render: renderPoetryTab },
]

const ACTIVE_TAB_KEY = 'writecraft-toolkit-tab'

export async function renderToolkit(container) {
  const activeId = localStorage.getItem(ACTIVE_TAB_KEY) || 'characters'

  container.innerHTML = `
    <div class="view toolkit-view">
      <header class="view-header">
        <h1>Writer's Toolkit</h1>
        <p>Tools to develop your narrative and poetry.</p>
      </header>

      <div class="toolkit-tabs" id="toolkit-tabs">
        ${TABS.map(
          (t) => `
          <button type="button" class="toolkit-tab ${t.id === activeId ? 'active' : ''}" data-tab="${t.id}">
            ${t.label}
          </button>
        `,
        ).join('')}
      </div>

      <div class="toolkit-project-picker">
        <label for="toolkit-project-select">Project</label>
        <select id="toolkit-project-select" class="settings-select"></select>
      </div>

      <div class="toolkit-content" id="toolkit-content"></div>
    </div>
  `

  const tabsEl = container.querySelector('#toolkit-tabs')
  const contentEl = container.querySelector('#toolkit-content')
  const projectSelect = container.querySelector('#toolkit-project-select')

  let currentProjectUuid = null

  async function loadProjects() {
    try {
      const projects = await api.listProjects()
      const active = projects.filter((p) => p.valid && p.status === 'active')
      projectSelect.innerHTML = active
        .map((p) => `<option value="${p.uuid}">${escapeHtml(p.name || '(unnamed)')}</option>`)
        .join('')
      if (active.length > 0) {
        currentProjectUuid = active[0].uuid
      }
    } catch (err) {
      console.warn('Could not load projects:', err)
    }
  }

  async function showTab(id) {
    const tab = TABS.find((t) => t.id === id) || TABS[0]
    localStorage.setItem(ACTIVE_TAB_KEY, tab.id)
    tabsEl.querySelectorAll('.toolkit-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === tab.id)
    })
    contentEl.innerHTML = ''
    await tab.render(contentEl, { projectUuid: currentProjectUuid })
  }

  tabsEl.querySelectorAll('.toolkit-tab').forEach((b) => {
    b.addEventListener('click', () => showTab(b.dataset.tab))
  })

  projectSelect.addEventListener('change', () => {
    currentProjectUuid = projectSelect.value
    showTab(localStorage.getItem(ACTIVE_TAB_KEY) || 'characters')
  })

  await loadProjects()
  await showTab(activeId)
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}