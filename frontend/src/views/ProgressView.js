import { api } from '../api/client.js'
import { renderWeeklyChart } from '../components/charts/WeeklyChart.js'
import { renderMonthlyChart } from '../components/charts/MonthlyChart.js'
import { renderYearlyChart } from '../components/charts/YearlyChart.js'

export async function renderProgress(container) {
  container.innerHTML = `
    <div class="view progress-view">
      <header class="progress-header">
        <h1>Progress</h1>
        <p class="progress-date">Your writing journey at a glance.</p>
      </header>

      <section class="progress-stats-grid" id="progress-stats">
        <div class="empty-state small">Loading…</div>
      </section>

      <section class="progress-chart-block">
        <h2>Last 7 days</h2>
        <div class="progress-chart" id="chart-weekly"><div class="empty-state small">Loading…</div></div>
      </section>

      <section class="progress-chart-block">
        <h2>Last 12 months</h2>
        <div class="progress-chart" id="chart-monthly"><div class="empty-state small">Loading…</div></div>
      </section>

      <section class="progress-chart-block">
        <h2>By year</h2>
        <div class="progress-chart" id="chart-yearly"><div class="empty-state small">Loading…</div></div>
      </section>
    </div>
  `

  const [overview, weekly, monthly] = await Promise.allSettled([
    api.getStatsOverview(),
    api.getStatsWeekly(7),
    api.getMonthlyStats(12),
  ])

  // Stats grid
  const statsEl = container.querySelector('#progress-stats')
  if (overview.status === 'fulfilled') {
    const o = overview.value
    statsEl.innerHTML = renderStatsGrid(o)
  } else {
    statsEl.innerHTML = `<div class="empty-state small">Could not load stats.</div>`
  }

  // Weekly chart
  const weeklyEl = container.querySelector('#chart-weekly')
  if (weekly.status === 'fulfilled') {
    weeklyEl.innerHTML = renderWeeklyChart(weekly.value.days)
  } else {
    weeklyEl.innerHTML = `<div class="empty-state small">Could not load weekly activity.</div>`
  }

  // Monthly chart
  const monthlyEl = container.querySelector('#chart-monthly')
  const yearlyEl = container.querySelector('#chart-yearly')
  if (monthly.status === 'fulfilled') {
    monthlyEl.innerHTML = renderMonthlyChart(monthly.value.months)
    yearlyEl.innerHTML = renderYearlyChart(monthly.value.months)
  } else {
    monthlyEl.innerHTML = `<div class="empty-state small">Could not load monthly activity.</div>`
    yearlyEl.innerHTML = `<div class="empty-state small">Could not load yearly activity.</div>`
  }
}

function renderStatsGrid(o) {
  const cards = [
    { label: 'Total words', value: o.total_words_written.toLocaleString() },
    { label: 'Total time', value: fmtDuration(o.total_active_seconds) },
    { label: 'Sessions', value: o.total_sessions.toLocaleString() },
    { label: 'Active days', value: o.total_active_days.toLocaleString() },
    { label: 'Current streak', value: `${o.current_streak} days` },
    { label: 'Best streak', value: `${o.best_streak} days` },
    { label: 'Record (day)', value: `${o.record_words_in_a_day} words` },
    { label: 'Record (session)', value: `${o.record_words_in_a_session} words` },
    { label: 'Record (week)', value: `${o.record_words_in_a_week} words` },
    { label: 'Avg/day', value: `${o.avg_words_per_active_day.toFixed(1)} words` },
    { label: 'Avg/session', value: `${o.avg_words_per_session.toFixed(1)} words` },
    { label: 'Avg session length', value: fmtDuration(o.avg_seconds_per_session) },
    { label: 'Challenges completed', value: o.total_challenges_completed ?? 0 },
  ]

  return cards
    .map(
      (c) => `
    <div class="progress-stat-card">
      <div class="progress-stat-label">${c.label}</div>
      <div class="progress-stat-value">${c.value}</div>
    </div>
  `,
    )
    .join('')
}

function fmtDuration(seconds) {
  const s = Number(seconds) || 0
  if (s < 60) return `${Math.round(s)}s`
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}