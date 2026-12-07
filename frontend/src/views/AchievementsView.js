import { api } from '../api/client.js'

export async function renderAchievements(container) {
  container.innerHTML = `
    <div class="view achievements-view">
      <header class="view-header">
        <h1>Achievements</h1>
        <p>Unlock them by writing and staying consistent.</p>
      </header>
      <div id="achievements-content"><div class="empty-state small">Loading…</div></div>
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
      first_steps: 'First steps',
      consistency: 'Consistency',
      volume: 'Volume',
      sessions: 'Sessions',
      projects: 'Projects',
      active_days: 'Active days',
    }

    content.innerHTML = `
      <div class="achievements-summary">
        <strong>${data.unlocked_count} / ${data.total}</strong> unlocked
      </div>
      ${Object.entries(byCategory)
        .map(
          ([cat, items]) => `
        <section class="achievements-group">
          <h2>${categoryLabels[cat] || cat}</h2>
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
    content.innerHTML = `<div class="empty-state small">Error: ${escapeHtml(String(err))}</div>`
  }
}

function renderAchievementCard(a, unlocked) {
  const pct = Math.min(100, (a.progress / Math.max(1, a.target)) * 100)
  return `
    <div class="achievement-card ${unlocked ? 'unlocked' : 'locked'}">
      <div class="achievement-header">
        <span class="achievement-title">${escapeHtml(a.title)}</span>
        <span class="achievement-ip">+${a.ip_reward} IP</span>
      </div>
      <p class="achievement-desc">${escapeHtml(a.description)}</p>
      ${
        unlocked
          ? `<div class="achievement-unlocked">✓ Unlocked</div>`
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