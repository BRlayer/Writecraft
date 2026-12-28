import { renderAppearanceTab } from './settings/AppearanceTab.js'
import { renderEditorTab } from './settings/EditorTab.js'
import { renderStorageTab } from './settings/StorageTab.js'
import { renderGamificationTab } from './settings/GamificationTab.js'
import { renderDangerZoneTab } from './settings/DangerZoneTab.js'
import { renderToolkitTab } from './settings/ToolkitTab.js'
import { t } from '../i18n/index.js'

const TABS = [
  { id: 'appearance', label: () => t('settings.tab.appearance'), render: renderAppearanceTab },
  { id: 'editor', label: () => t('settings.tab.editor'), render: renderEditorTab },
  { id: 'toolkit', label: () => t('settings.tab.toolkit'), render: renderToolkitTab },
  { id: 'storage', label: () => t('settings.tab.storage'), render: renderStorageTab },
  { id: 'gamification', label: () => t('settings.tab.gamification'), render: renderGamificationTab },
  { id: 'danger', label: () => t('settings.tab.danger'), render: renderDangerZoneTab, danger: true },
]

const ACTIVE_TAB_KEY = 'writecraft-settings-tab'

export async function renderSettings(container) {
  const activeId = localStorage.getItem(ACTIVE_TAB_KEY) || 'appearance'

  container.innerHTML = `
    <div class="view settings-view">
      <div class="settings-layout">
        <aside class="settings-tabs" id="settings-tabs">
          ${TABS.map(
            (tab) => `
            <button type="button" class="settings-tab ${tab.danger ? 'danger' : ''} ${tab.id === activeId ? 'active' : ''}"
                    data-tab="${tab.id}">
              ${tab.label()}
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
    const tab = TABS.find((x) => x.id === id) || TABS[0]
    localStorage.setItem(ACTIVE_TAB_KEY, tab.id)
    tabsEl.querySelectorAll('.settings-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === tab.id)
    })
    contentEl.innerHTML = `<div class="empty-state small">${t('settings.loading')}</div>`
    try {
      await tab.render(contentEl, { onNavigate: showTab })
    } catch (err) {
      contentEl.innerHTML = `<div class="empty-state small">${t('settings.error', { detail: String(err) })}</div>`
    }
  }

  tabsEl.querySelectorAll('.settings-tab').forEach((b) => {
    b.addEventListener('click', () => showTab(b.dataset.tab))
  })

  await showTab(activeId)
}