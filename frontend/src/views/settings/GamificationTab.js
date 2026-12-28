import { api } from '../../api/client.js'
import { t } from '../../i18n/index.js'

const TOGGLES = [
  { key: 'enabled', label: () => t('settings.gamification.toggleEnabled') },
  { key: 'streaks_enabled', label: () => t('settings.gamification.toggleStreaks') },
  { key: 'achievements_enabled', label: () => t('settings.gamification.toggleAchievements') },
  { key: 'challenges_enabled', label: () => t('settings.gamification.toggleChallenges') },
  { key: 'ip_enabled', label: () => t('settings.gamification.toggleIp') },
  { key: 'daily_goal_enabled', label: () => t('settings.gamification.toggleDailyGoal') },
  { key: 'weekly_goal_enabled', label: () => t('settings.gamification.toggleWeeklyGoal') },
  { key: 'notifications_in_app', label: () => t('settings.gamification.toggleNotificationsInApp') },
  { key: 'notifications_desktop', label: () => t('settings.gamification.toggleNotificationsDesktop') },
]

export async function renderGamificationTab(container) {
  container.innerHTML = `<div class="empty-state small">${t('settings.loading')}</div>`

  try {
    const state = await api.getGamificationState()
    const s = state.state
    const goals = state.goals

    container.innerHTML = `
      <h2>${t('settings.gamification.title')}</h2>

      <div class="settings-field">
        <label class="settings-label">${t('settings.gamification.components')}</label>
        <div class="settings-toggles">
          ${TOGGLES.map(
            (tog) => `
            <label class="settings-toggle">
              <input type="checkbox" data-toggle="${tog.key}" ${s[tog.key] === '1' ? 'checked' : ''}>
              <span>${tog.label()}</span>
            </label>
            ${
              tog.key === 'notifications_desktop'
                ? `<p class="settings-hint" style="margin-left: calc(var(--space-2) + 18px); margin-bottom: var(--space-2);">
                     ${t('settings.gamification.desktopHint')}
                   </p>`
                : ''
            }
          `,
          ).join('')}
        </div>
      </div>

      <div class="settings-field">
        <label class="settings-label">${t('settings.gamification.dailyGoal')}</label>
        <input type="number" class="settings-input" id="daily-goal"
               min="1" max="100000" value="${goals.daily_words?.target ?? 300}">
      </div>

      <div class="settings-field">
        <label class="settings-label">${t('settings.gamification.weeklyGoal')}</label>
        <input type="number" class="settings-input" id="weekly-goal"
               min="1" max="1000000" value="${goals.weekly_words?.target ?? 2000}">
      </div>

      <p class="settings-hint">${t('settings.gamification.footerHint')}</p>
    `

    container.querySelectorAll('[data-toggle]').forEach((el) => {
      el.addEventListener('change', async () => {
        const key = el.dataset.toggle
        const checked = el.checked

        if (key === 'notifications_desktop' && checked) {
          if (!('Notification' in window)) {
            window.alert(t('settings.gamification.noNotificationSupport'))
            el.checked = false
            return
          }
          if (Notification.permission === 'default') {
            const perm = await Notification.requestPermission()
            if (perm !== 'granted') {
              window.alert(
                window.alert(t('settings.gamification.permissionDenied'))
              )
            }
          } else if (Notification.permission === 'denied') {
            window.alert(
              window.alert(t('settings.gamification.permissionBlocked'))
            )
          }
        }

        await api.patchGamificationState({ [key]: checked ? '1' : '0' })
      })
    })

    const dailyInput = container.querySelector('#daily-goal')
    const weeklyInput = container.querySelector('#weekly-goal')

    async function saveGoal(input, goalId) {
      const v = Math.max(1, Number(input.value) || 0)
      input.value = v
      await api.patchGoal(goalId, v, true)
    }

    dailyInput.addEventListener('change', () => saveGoal(dailyInput, 'daily_words'))
    weeklyInput.addEventListener('change', () => saveGoal(weeklyInput, 'weekly_words'))
  } catch (err) {
    container.innerHTML = `<div class="empty-state small">${t('settings.error', { detail: String(err) })}</div>`
  }
}