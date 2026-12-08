/**
 * Gamification widgets for the Dashboard.
 * - IP card
 * - Daily challenge card (with progress + reroll button)
 * - Weekly challenge card
 * - Most recent achievement card
 */

import { api } from '../api/client.js'

export async function renderGamificationSection(container) {
  container.innerHTML = `
    <div class="gamif-grid">
      <div class="dash-card" id="gip-card">
        <div class="dash-card-label">Ink Points</div>
        <div class="dash-card-value" id="gip-value">—</div>
        <div class="dash-card-sub">balance</div>
      </div>
      <div class="dash-card" id="gdaily-card">
        <div class="dash-card-label">Daily challenge</div>
        <div class="gamif-challenge-title" id="gdaily-title">—</div>
        <div class="gamif-progress"><div class="gamif-progress-fill" id="gdaily-bar"></div></div>
        <div class="dash-card-sub" id="gdaily-meta">—</div>
        <button type="button" class="btn btn-ghost btn-sm" id="gdaily-reroll" style="margin-top: var(--space-2);">Re-roll (50 IP)</button>
      </div>
      <div class="dash-card" id="gweekly-card">
        <div class="dash-card-label">Weekly challenge</div>
        <div class="gamif-challenge-title" id="gweekly-title">—</div>
        <div class="gamif-progress"><div class="gamif-progress-fill" id="gweekly-bar"></div></div>
        <div class="dash-card-sub" id="gweekly-meta">—</div>
        <button type="button" class="btn btn-ghost btn-sm" id="gweekly-reroll" style="margin-top: var(--space-2);">Re-roll (150 IP)</button>
      </div>
      <div class="dash-card" id="gach-card">
        <div class="dash-card-label">Recent achievement</div>
        <div class="gamif-challenge-title" id="gach-title">—</div>
        <div class="dash-card-sub" id="gach-meta">—</div>
      </div>
    </div>
  `

  await refreshGamificationWidgets(container)

  container.querySelector('#gdaily-reroll').addEventListener('click', async () => {
    try {
      await api.rerollChallenge('daily')
      await refreshGamificationWidgets(container)
    } catch (err) {
      window.alert('Re-roll failed: ' + (err.data?.detail || err.message))
    }
  })
  container.querySelector('#gweekly-reroll').addEventListener('click', async () => {
    try {
      await api.rerollChallenge('weekly')
      await refreshGamificationWidgets(container)
    } catch (err) {
      window.alert('Re-roll failed: ' + (err.data?.detail || err.message))
    }
  })
}

export async function refreshGamificationWidgets(container) {
  const [ip, active, achievements] = await Promise.allSettled([
    api.getIp(),
    api.getActiveChallenges(),
    api.getAchievements(),
  ])

  if (ip.status === 'fulfilled') {
    const el = container.querySelector('#gip-value')
    if (el) el.textContent = ip.value.balance.toLocaleString()
  }

  if (active.status === 'fulfilled') {
    renderChallengeCard(container, 'gdaily', active.value.daily)
    renderChallengeCard(container, 'gweekly', active.value.weekly)
  }

  if (achievements.status === 'fulfilled') {
    const recent = (achievements.value.unlocked || []).slice(0, 1)[0]
    const titleEl = container.querySelector('#gach-title')
    const metaEl = container.querySelector('#gach-meta')
    if (recent && titleEl && metaEl) {
      titleEl.textContent = recent.title || recent.id
      metaEl.textContent = `Unlocked ${new Date(recent.unlocked_at).toLocaleDateString()}`
    } else if (titleEl && metaEl) {
      titleEl.textContent = 'No achievements yet'
      metaEl.textContent = 'Keep writing to unlock them.'
    }
  }
}

function renderChallengeCard(container, prefix, challenge) {
  const titleEl = container.querySelector(`#${prefix}-title`)
  const barEl = container.querySelector(`#${prefix}-bar`)
  const metaEl = container.querySelector(`#${prefix}-meta`)
  const rerollBtn = container.querySelector(`#${prefix}-reroll`)

  if (!challenge) {
    if (titleEl) titleEl.textContent = 'None active'
    if (barEl) barEl.style.width = '0%'
    if (metaEl) metaEl.textContent = '—'
    if (rerollBtn) rerollBtn.style.display = 'none'
    return
  }

  const pct = Math.min(100, (challenge.progress / Math.max(1, challenge.goal_value)) * 100)
  if (titleEl) titleEl.textContent = challenge.title
  if (barEl) barEl.style.width = pct + '%'
  if (metaEl) {
    metaEl.textContent = `${challenge.progress} / ${challenge.goal_value} · +${challenge.ip_reward} IP`
  }
  if (rerollBtn) rerollBtn.style.display = ''
}