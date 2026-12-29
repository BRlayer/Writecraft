import { api } from '../api/client.js'
import { t, pickLocalized } from '../i18n/index.js'

export async function renderChallenges(container) {
  container.innerHTML = `
    <div class="view challenges-view">
      <header class="view-header">
        <h1>${t('challenges.title')}</h1>
        <p>${t('challenges.subtitle')}</p>
      </header>
      <section class="challenges-active" id="challenges-active">
        <div class="empty-state small">${t('challenges.loading')}</div>
      </section>
      <section class="challenges-completed">
        <h2>${t('challenges.completed')}</h2>
        <div id="challenges-completed-list"><div class="empty-state small">${t('challenges.loading')}</div></div>
      </section>
    </div>
  `

  await loadActive(container)
  await loadCompleted(container)
}

async function loadActive(container) {
  const el = container.querySelector('#challenges-active')
  try {
    const data = await api.getActiveChallenges()
    el.innerHTML = `
      <div class="challenges-grid">
        ${renderChallengeCard(t('challenges.daily'), data.daily, 50)}
        ${renderChallengeCard(t('challenges.weekly'), data.weekly, 150)}
      </div>
    `
    el.querySelectorAll('[data-reroll]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await api.rerollChallenge(btn.dataset.reroll)
          await loadActive(container)
        } catch (err) {
          window.alert(t('challenges.rerollError', { detail: err.data?.detail || err.message }))
        }
      })
    })
  } catch (err) {
    el.innerHTML = `<div class="empty-state small">${t('challenges.error', { detail: escapeHtml(String(err)) })}</div>`
  }
}

function renderChallengeCard(period, challenge, rerollCost) {
  if (!challenge) {
    return `
      <div class="challenge-card">
        <div class="challenge-label">${t('challenges.label', { period })}</div>
        <div class="challenge-title">${t('challenges.noneActive')}</div>
      </div>
    `
  }
  const progress = Math.max(0, challenge.progress)
  const pct = Math.min(100, (progress / Math.max(1, challenge.goal_value)) * 100)
  const difficultyLabel = difficultyLabelFor(challenge.difficulty)
  return `
    <div class="challenge-card">
      <div class="challenge-label">${t('challenges.labelWithDifficulty', { period, difficulty: difficultyLabel })}</div>
      <div class="challenge-title">${escapeHtml(pickLocalized(challenge, 'title'))}</div>
      <p class="challenge-desc">${escapeHtml(pickLocalized(challenge, 'description') || '')}</p>
      <div class="challenge-progress">
        <div class="challenge-progress-fill" style="width: ${pct}%"></div>
      </div>
      <div class="challenge-meta">
        ${t('challenges.meta', { progress: Math.max(0, challenge.progress), goal: challenge.goal_value, reward: challenge.ip_reward })}
      </div>
      <button type="button" class="btn btn-ghost btn-sm" data-reroll="${challenge.type}">
        ${t('challenges.rerollButton', { cost: rerollCost })}
      </button>
    </div>
  `
}

function difficultyLabelFor(difficulty) {
  const key = `challenges.difficulty.${difficulty}`
  const translated = t(key)
  return translated === key ? difficulty : translated
}

async function loadCompleted(container) {
  const el = container.querySelector('#challenges-completed-list')
  try {
    const data = await api.getCompletedChallenges(20)
    const completed = data.completed || []
    if (completed.length === 0) {
      el.innerHTML = `<div class="empty-state small">${t('challenges.noCompleted')}</div>`
      return
    }
    el.innerHTML = `
      <ul class="challenge-history">
        ${completed
          .map(
            (c) => `
          <li class="challenge-history-item">
            <div class="challenge-history-title">${escapeHtml(pickLocalized(c, 'title') || c.challenge_id)}</div>
            <div class="challenge-history-meta">
              ${t('challenges.historyMeta', { reward: c.ip_awarded, date: new Date(c.completed_at).toLocaleDateString() })}
            </div>
          </li>
        `,
          )
          .join('')}
      </ul>
    `
  } catch (err) {
    el.innerHTML = `<div class="empty-state small">${t('challenges.error', { detail: escapeHtml(String(err)) })}</div>`
  }
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}