import { api } from '../api/client.js'

export async function renderChallenges(container) {
  container.innerHTML = `
    <div class="view challenges-view">
      <header class="view-header">
        <h1>Challenges</h1>
        <p>Complete them to earn Ink Points. Reroll with IP if you don't like one.</p>
      </header>
      <section class="challenges-active" id="challenges-active">
        <div class="empty-state small">Loading…</div>
      </section>
      <section class="challenges-completed">
        <h2>Completed</h2>
        <div id="challenges-completed-list"><div class="empty-state small">Loading…</div></div>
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
        ${renderChallengeCard('Daily', data.daily, 50)}
        ${renderChallengeCard('Weekly', data.weekly, 150)}
      </div>
    `
    el.querySelectorAll('[data-reroll]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await api.rerollChallenge(btn.dataset.reroll)
          await loadActive(container)
        } catch (err) {
          window.alert('Reroll failed: ' + (err.data?.detail || err.message))
        }
      })
    })
  } catch (err) {
    el.innerHTML = `<div class="empty-state small">Error: ${escapeHtml(String(err))}</div>`
  }
}

function renderChallengeCard(label, challenge, rerollCost) {
  if (!challenge) {
    return `
      <div class="challenge-card">
        <div class="challenge-label">${label} challenge</div>
        <div class="challenge-title">None active</div>
      </div>
    `
  }
  const pct = Math.min(100, (challenge.progress / Math.max(1, challenge.goal_value)) * 100)
  return `
    <div class="challenge-card">
      <div class="challenge-label">${label} challenge · ${challenge.difficulty}</div>
      <div class="challenge-title">${escapeHtml(challenge.title)}</div>
      <p class="challenge-desc">${escapeHtml(challenge.description || '')}</p>
      <div class="challenge-progress">
        <div class="challenge-progress-fill" style="width: ${pct}%"></div>
      </div>
      <div class="challenge-meta">
        ${challenge.progress} / ${challenge.goal_value} · +${challenge.ip_reward} IP
      </div>
      <button type="button" class="btn btn-ghost btn-sm" data-reroll="${challenge.type}">
        Reroll (${rerollCost} IP)
      </button>
    </div>
  `
}

async function loadCompleted(container) {
  const el = container.querySelector('#challenges-completed-list')
  try {
    const data = await api.getCompletedChallenges(20)
    const completed = data.completed || []
    if (completed.length === 0) {
      el.innerHTML = `<div class="empty-state small">No challenges completed yet.</div>`
      return
    }
    el.innerHTML = `
      <ul class="challenge-history">
        ${completed
          .map(
            (c) => `
          <li class="challenge-history-item">
            <div class="challenge-history-title">${escapeHtml(c.title || c.challenge_id)}</div>
            <div class="challenge-history-meta">
              +${c.ip_awarded} IP · ${new Date(c.completed_at).toLocaleDateString()}
            </div>
          </li>
        `,
          )
          .join('')}
      </ul>
    `
  } catch (err) {
    el.innerHTML = `<div class="empty-state small">Error: ${escapeHtml(String(err))}</div>`
  }
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}