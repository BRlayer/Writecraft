import { t } from '../../i18n/index.js'

export function renderStorageTab(container) {
  container.innerHTML = `
    <h2>${t('settings.storage.title')}</h2>

    <div class="settings-field">
      <label class="settings-label">${t('settings.storage.projectsRoot')}</label>
      <input type="text" class="settings-input" value="data/projects/" disabled>
      <p class="settings-hint">${t('settings.storage.projectsRootHint')}</p>
    </div>

    <div class="settings-field">
      <label class="settings-label">${t('settings.storage.backups')}</label>
      <p class="settings-hint">${t('settings.storage.backupsHint')}</p>
    </div>

    <div class="settings-field">
      <label class="settings-label">${t('settings.storage.database')}</label>
      <p class="settings-hint">${t('settings.storage.databaseHint')}</p>
    </div>
  `
}