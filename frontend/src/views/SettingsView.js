import { renderAppearanceTab } from './settings/AppearanceTab.js'
import { renderEditorTab } from './settings/EditorTab.js'
import { renderStorageTab } from './settings/StorageTab.js'
import { renderGamificationTab } from './settings/GamificationTab.js'
import { renderDangerZoneTab } from './settings/DangerZoneTab.js'
import { renderToolkitTab } from './settings/ToolkitTab.js'

const TABS = [
  { id: 'appearance', label: 'Appearance', render: renderAppearanceTab },
  { id: 'editor', label: 'Editor', render: renderEditorTab },
  { id: 'toolkit', label: "Writer's Toolkit", render: renderToolkitTab },
  { id: 'storage', label: 'Storage', render: renderStorageTab },
  { id: 'gamification', label: 'Gamification', render: renderGamificationTab },
  { id: 'danger', label: 'Danger Zone', render: renderDangerZoneTab, danger: true },
]

const ACTIVE_TAB_KEY = 'writecraft-settings-tab'

export async function renderSettings(container) {
  const activeId = localStorage.getItem(ACTIVE_TAB_KEY) || 'appearance'

  container.innerHTML = `
    <div class="view settings-view">
      <div class="settings-layout">
        <aside class="settings-tabs" id="settings-tabs">
          ${TABS.map(
            (t) => `
            <button type="button" class="settings-tab ${t.danger ? 'danger' : ''} ${t.id === activeId ? 'active' : ''}"
                    data-tab="${t.id}">
              ${t.label}
            </button>
          `,
          ).join('')}
        </aside>
        <section class="settings-content" id="settings-content"></section>
      </div>
    </div>
  `

  const tabsEl = container.querySelector('#settings-tabs')
  const contentEl = container.querySelector('#settings-content')

  async function showTab(id) {
    const tab = TABS.find((t) => t.id === id) || TABS[0]
    localStorage.setItem(ACTIVE_TAB_KEY, tab.id)
    tabsEl.querySelectorAll('.settings-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === tab.id)
    })
    contentEl.innerHTML = `<div class="empty-state small">Loading…</div>`
    try {
      await tab.render(contentEl, { onNavigate: showTab })
    } catch (err) {
      contentEl.innerHTML = `<div class="empty-state small">Error: ${String(err)}</div>`
    }
  }

  tabsEl.querySelectorAll('.settings-tab').forEach((b) => {
    b.addEventListener('click', () => showTab(b.dataset.tab))
  })

  await showTab(activeId)
}