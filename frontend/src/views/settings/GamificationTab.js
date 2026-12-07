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
        await api.patchGamificationState({ [el.dataset.toggle]: el.checked ? '1' : '0' })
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