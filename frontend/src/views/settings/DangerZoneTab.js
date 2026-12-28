import { api } from '../../api/client.js'
import { t } from '../../i18n/index.js'

export function renderDangerZoneTab(container) {
  container.innerHTML = `
    <h2>${t('settings.danger.title')}</h2>
    <p class="settings-hint">${t('settings.danger.warning')}</p>

    <div class="danger-block">
      <h3>${t('settings.danger.resetGamificationTitle')}</h3>
      <p>${t('settings.danger.resetGamificationBody')}</p>
      <button type="button" class="btn btn-secondary" id="reset-gamification-btn">
        ${t('settings.danger.resetGamificationButton')}
      </button>
    </div>

    <div class="danger-block danger-block-critical">
      <h3>${t('settings.danger.factoryResetTitle')}</h3>
      <p>${t('settings.danger.factoryResetBody')}</p>
      <button type="button" class="btn btn-primary" id="factory-reset-btn" style="background:#a8443a;">
        ${t('settings.danger.factoryResetButton')}
      </button>
    </div>
  `

  container.querySelector('#reset-gamification-btn').addEventListener('click', async () => {
    const confirm = window.prompt(t('settings.danger.resetGamificationPrompt'))
    if (confirm === null) return
    if (confirm !== 'RESET GAMIFICATION') {
      window.alert(t('settings.danger.resetGamificationMismatch'))
      return
    }
    try {
      await api.resetGamification(confirm)
      window.alert(t('settings.danger.resetGamificationDone'))
    } catch (err) {
      window.alert(t('settings.danger.resetGamificationError', { detail: err.message || String(err) }))
    }
  })

    container.querySelector('#factory-reset-btn').addEventListener('click', async () => {
    const confirm = window.prompt(t('settings.danger.factoryResetPrompt'))
    if (confirm === null) return
    if (confirm !== 'RESET GAMIFICATION') {
      window.alert(t('settings.danger.factoryResetMismatch'))
      return
    }
    try {
      await api.factoryReset(confirm)
      window.alert(t('settings.danger.factoryResetDone'))
      window.location.hash = '#/'
      window.location.reload()
    } catch (err) {
      window.alert(t('settings.danger.factoryResetError', { detail: err.message || String(err) }))
    }
  })
}