import { api } from '../api/client.js'
import { t, pickLocalized } from '../i18n/index.js'

export async function renderAchievements(container) {
  container.innerHTML = `
    <div class="view achievements-view">
      <header class="view-header">
        <h1>${t('achievements.title')}</h1>
        <p>${t('achievements.subtitle')}</p>
      </header>
      <div id="achievements-content"><div class="empty-state small">${t('achievements.loading')}</div></div>
    </div>
  `

  const content = container.querySelector('#achievements-content')

  try {
    const data = await api.getAchievements()
    const unlockedIds = new Set((data.unlocked || []).map((u) => u.id))
    const catalog = data.catalog || []

    // Group by category.
    const byCategory = {}
    for (const a of catalog) {
      if (!byCategory[a.category]) byCategory[a.category] = []
      byCategory[a.category].push(a)
    }

    const categoryLabels = {
      first_steps: () => t('achievements.category.firstSteps'),
      consistency: () => t('achievements.category.consistency'),
      volume: () => t('achievements.category.volume'),
      sessions: () => t('achievements.category.sessions'),
      projects: () => t('achievements.category.projects'),
      active_days: () => t('achievements.category.activeDays'),
    }

    content.innerHTML = `
      <div class="achievements-summary">
        ${t('achievements.summary', { unlocked: data.unlocked_count, total: data.total })}
      </div>
      ${Object.entries(byCategory)
        .map(
          ([cat, items]) => `
        <section class="achievements-group">
          <h2>${categoryLabels[cat]?.() || cat}</h2>
          <div class="achievements-grid">
            ${items
              .map((a) => renderAchievementCard(a, unlockedIds.has(a.id)))
              .join('')}
          </div>
        </section>
      `,
        )
        .join('')}
    `
  } catch (err) {
    content.innerHTML = `<div class="empty-state small">${t('achievements.error', { detail: escapeHtml(String(err)) })}</div>`
  }
}

function renderAchievementCard(a, unlocked) {
  const pct = Math.min(100, (a.progress / Math.max(1, a.target)) * 100)
  return `
    <div class="achievement-card ${unlocked ? 'unlocked' : 'locked'}">
      <div class="achievement-header">
        <span class="achievement-title">${escapeHtml(pickLocalized(a, 'title'))}</span>
        <span class="achievement-ip">${t('achievements.ipReward', { reward: a.ip_reward })}</span>
      </div>
      <p class="achievement-desc">${escapeHtml(pickLocalized(a, 'description'))}</p>
      ${
        unlocked
          ? `<div class="achievement-unlocked">${t('achievements.unlocked')}</div>`
          : `
            <div class="achievement-progress">
              <div class="achievement-progress-fill" style="width: ${pct}%"></div>
            </div>
            <div class="achievement-progress-label">${a.progress} / ${a.target}</div>
          `
      }
    </div>
  `
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}