import { api } from '../api/client.js'

const POLL_MS = 30_000

let pollHandle = null

export async function renderDashboard(container) {
  if (pollHandle) clearInterval(pollHandle)

  const now = new Date()
  const hour = now.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const dateStr = now.toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  container.innerHTML = `
    <div class="view dashboard-view">
      <header class="dashboard-header">
        <h1>${greeting}</h1>
        <p class="dashboard-date">${dateStr}</p>
      </header>

      <section class="dashboard-grid">
        <div class="dash-card" id="card-today">
          <div class="dash-card-label">Today</div>
          <div class="dash-card-value" data-field="net_words">—</div>
          <div class="dash-card-sub" data-field="active_seconds">—</div>
        </div>
        <div class="dash-card" id="card-streak">
          <div class="dash-card-label">Streak</div>
          <div class="dash-card-value" data-field="current_streak">—</div>
          <div class="dash-card-sub">days in a row</div>
        </div>
        <div class="dash-card" id="card-record">
          <div class="dash-card-label">Personal record</div>
          <div class="dash-card-value" data-field="record_words_in_a_day">—</div>
          <div class="dash-card-sub">words in a day</div>
        </div>
        <div class="dash-card" id="card-total">
          <div class="dash-card-label">All-time words</div>
          <div class="dash-card-value" data-field="total_words_written">—</div>
          <div class="dash-card-sub" data-field="total_active_seconds">—</div>
        </div>
      </section>

      <section class="dashboard-row">
        <div class="dashboard-block">
          <h2>This week</h2>
          <div class="weekly-chart" id="weekly-chart"></div>
        </div>
        <div class="dashboard-block">
          <h2>Recent documents</h2>
          <div id="recent-sessions"><div class="empty-state small">Loading…</div></div>
        </div>
      </section>

      <section class="dashboard-block">
        <h2>Active projects</h2>
        <div id="active-projects"><div class="empty-state small">Loading…</div></div>
      </section>
    </div>
  `

  container.querySelector('#recent-sessions').addEventListener('click', (e) => {
    const item = e.target.closest('.recent-doc-item')
    if (item) {
      window.location.hash = `#/projects/${item.dataset.project}/documents/${item.dataset.doc}`
    }
  })

  await refresh(container)

  pollHandle = setInterval(() => {
    if (!document.body.contains(container)) {
      clearInterval(pollHandle)
      pollHandle = null
      return
    }
    refresh(container).catch((err) => console.warn('Dashboard refresh failed:', err))
  }, POLL_MS)
}

async function refresh(container) {
  console.log('[dashboard] refresh start')
  try {
    // Update greeting on every refresh.
    const header = container.querySelector('.dashboard-header h1')
    if (header) {
      const hour = new Date().getHours()
      header.textContent =
        hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
    }

    // Fetch each independently so one failure doesn't kill the rest.
    const [overview, today, weekly, recent, projects] = await Promise.allSettled([
      api.getStatsOverview(),
      api.getStatsToday(),
      api.getStatsWeekly(7),
      api.getRecentDocuments(5),
      api.listProjects(),
    ])

    // ---- Overview cards ----
    if (overview.status === 'fulfilled') {
      const o = overview.value
      _setField(container, 'card-streak', 'current_streak', o.current_streak)
      _setField(container, 'card-record', 'record_words_in_a_day', o.record_words_in_a_day)
      _setField(
        container,
        'card-total',
        'total_words_written',
        o.total_words_written.toLocaleString(),
      )
      _setField(
        container,
        'card-total',
        'total_active_seconds',
        _fmtDuration(o.total_active_seconds),
      )
    } else {
      console.error('[dashboard] overview failed:', overview.reason)
    }

    // ---- Today card ----
    if (today.status === 'fulfilled') {
      _setField(container, 'card-today', 'net_words', today.value.net_words)
      _setField(
        container,
        'card-today',
        'active_seconds',
        _fmtDuration(today.value.active_seconds),
      )
    } else {
      console.error('[dashboard] today failed:', today.reason)
    }

    // ---- Weekly chart ----
    const chart = container.querySelector('#weekly-chart')
    if (chart) {
      if (weekly.status === 'fulfilled') {
        chart.innerHTML = renderWeeklyChart(weekly.value.days)
      } else {
        console.error('[dashboard] weekly failed:', weekly.reason)
        chart.innerHTML = `<div class="empty-state small">Could not load weekly activity.</div>`
      }
    }

    // ---- Recent documents ----
    const rec = container.querySelector('#recent-sessions')
    if (rec) {
      if (recent.status === 'fulfilled') {
        try {
          rec.innerHTML = renderRecentDocuments(recent.value)
        } catch (err) {
          console.error('[dashboard] renderRecentDocuments failed:', err)
          rec.innerHTML = `<div class="empty-state small">Render error (see console)</div>`
        }
      } else {
        console.error('[dashboard] recent documents failed:', recent.reason)
        rec.innerHTML = `<div class="empty-state small">Could not load documents: ${escapeHtml(String(recent.reason))}</div>`
      }
    }

    // ---- Active projects ----
    const projs = container.querySelector('#active-projects')
    if (projs) {
      if (projects.status === 'fulfilled') {
        try {
          projs.innerHTML = renderActiveProjects(
            projects.value.filter((p) => p.valid && p.status === 'active'),
          )
          projs.querySelectorAll('.project-card[data-uuid]').forEach((btn) => {
            btn.addEventListener('click', () => {
              window.location.hash = `#/projects/${btn.dataset.uuid}`
            })
          })
        } catch (err) {
          console.error('[dashboard] renderActiveProjects failed:', err)
          projs.innerHTML = `<div class="empty-state small">Render error (see console)</div>`
        }
      } else {
        console.error('[dashboard] projects failed:', projects.reason)
        projs.innerHTML = `<div class="empty-state small">Could not load projects: ${escapeHtml(String(projects.reason))}</div>`
      }
    }

    console.log('[dashboard] refresh end')
  } catch (err) {
    console.error('[dashboard] refresh failed:', err)
    container.querySelectorAll('.empty-state').forEach((el) => {
      if (el.textContent.includes('Loading')) {
        el.textContent = 'Error loading dashboard data. See console.'
      }
    })
  }
}

function _setField(container, cardId, field, value) {
  const el = container.querySelector(`#${cardId} [data-field="${field}"]`)
  if (el) el.textContent = value
}

function _fmtDuration(seconds) {
  if (!seconds || seconds < 60) return `${seconds || 0}s`
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

function renderWeeklyChart(days) {
  const max = Math.max(1, ...days.map((d) => d.net_words))
  const barWidth = 40
  const gap = 16
  const height = 100
  const totalWidth = days.length * barWidth + (days.length - 1) * gap

  return `
    <svg class="weekly-svg" viewBox="0 0 ${totalWidth} ${height + 30}" preserveAspectRatio="xMidYMid meet">
      ${days
        .map((d, i) => {
          const h = (d.net_words / max) * height
          const x = i * (barWidth + gap)
          const y = height - h
          const label = new Date(d.date + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'short' })
          return `
            <rect x="${x}" y="${y}" width="${barWidth}" height="${h}" rx="3" fill="var(--accent)" opacity="0.85"></rect>
            <text x="${x + barWidth / 2}" y="${height + 18}" text-anchor="middle" font-size="11" fill="var(--text-muted)">${label}</text>
            <title>${d.date}: ${d.net_words} words</title>
          `
        })
        .join('')}
    </svg>
  `
}

function renderRecentDocuments(docs) {
  if (!docs || docs.length === 0) {
    return `<div class="empty-state small">No documents edited yet.</div>`
  }
  return `
    <ul class="session-list">
      ${docs
        .map(
          (d) => `
        <li class="session-item recent-doc-item" data-project="${d.project_uuid}" data-doc="${d.uuid}">
          <div class="session-title">${escapeHtml(d.title)}</div>
          <div class="session-meta">
            ${escapeHtml(d.project_name || '(unknown project)')} · ${d.word_count} words
          </div>
        </li>
      `,
        )
        .join('')}
    </ul>
  `
}

function renderActiveProjects(projects) {
  if (!projects || projects.length === 0) {
    return `<div class="empty-state small">No active projects. Create one to get started.</div>`
  }
  return `
    <div class="project-list">
      ${projects
        .map(
          (p) => `
        <button class="card project-card" data-uuid="${p.uuid}">
          <h3>${escapeHtml(p.name || '(invalid)')}</h3>
          <div class="meta">${p.type} · ${p.status}</div>
        </button>
      `,
        )
        .join('')}
    </div>
  `
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}