import { api } from '../../api/client.js'

const TOGGLES = [
  { key: 'enabled', label: 'Gamification enabled' },
  { key: 'streaks_enabled', label: 'Streaks' },
  { key: 'achievements_enabled', label: 'Achievements' },
  { key: 'challenges_enabled', label: 'Challenges' },
  { key: 'ip_enabled', label: 'Ink Points' },
  { key: 'daily_goal_enabled', label: 'Daily goal' },
  { key: 'weekly_goal_enabled', label: 'Weekly goal' },
  { key: 'notifications_in_app', label: 'In-app notifications' },
  { key: 'notifications_desktop', label: 'Desktop notifications (off by default)' },
]

export async function renderGamificationTab(container) {
  container.innerHTML = `<div class="empty-state small">Loading…</div>`

  try {
    const state = await api.getGamificationState()
    const s = state.state
    const goals = state.goals

    container.innerHTML = `
      <h2>Gamification</h2>

      <div class="settings-field">
        <label class="settings-label">Components</label>
        <div class="settings-toggles">
          ${TOGGLES.map(
            (t) => `
            <label class="settings-toggle">
              <input type="checkbox" data-toggle="${t.key}" ${s[t.key] === '1' ? 'checked' : ''}>
              <span>${t.label}</span>
            </label>
            ${
              t.key === 'notifications_desktop'
                ? `<p class="settings-hint" style="margin-left: calc(var(--space-2) + 18px); margin-bottom: var(--space-2);">
                     You'll get a reminder if you haven't reached your daily goal by the end of the day.
                     Requires browser permission.
                   </p>`
                : ''
            }
          `,
          ).join('')}
        </div>
      </div>

      <div class="settings-field">
        <label class="settings-label">Daily goal (words)</label>
        <input type="number" class="settings-input" id="daily-goal"
               min="1" max="100000" value="${goals.daily_words?.target ?? 300}">
      </div>

      <div class="settings-field">
        <label class="settings-label">Weekly goal (words)</label>
        <input type="number" class="settings-input" id="weekly-goal"
               min="1" max="1000000" value="${goals.weekly_words?.target ?? 2000}">
      </div>

      <p class="settings-hint">
        Gamification can be disabled entirely. It never blocks writing.
      </p>
    `

    container.querySelectorAll('[data-toggle]').forEach((el) => {
      el.addEventListener('change', async () => {
        const key = el.dataset.toggle
        const checked = el.checked

        if (key === 'notifications_desktop' && checked) {
          if (!('Notification' in window)) {
            window.alert('This browser does not support desktop notifications.')
            el.checked = false
            return
          }
          if (Notification.permission === 'default') {
            const perm = await Notification.requestPermission()
            if (perm !== 'granted') {
              window.alert(
                'Permission not granted. You can enable notifications later in your browser settings.',
              )
            }
          } else if (Notification.permission === 'denied') {
            window.alert(
              'Desktop notifications are blocked in your browser. Enable them in browser settings to receive reminders.',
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
    container.innerHTML = `<div class="empty-state small">Error: ${String(err)}</div>`
  }
}