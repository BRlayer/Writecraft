import { api } from '../api/client.js'
import { renderWeeklyChart } from '../components/charts/WeeklyChart.js'
import { renderMonthlyChart } from '../components/charts/MonthlyChart.js'
import { renderYearlyChart } from '../components/charts/YearlyChart.js'
import { t } from '../i18n/index.js'


export async function renderProgress(container) {
  container.innerHTML = `
    <div class="view progress-view">
      <header class="progress-header">
        <h1>${t('progress.title')}</h1>
        <p class="progress-date">${t('progress.subtitle')}</p>
      </header>

      <section class="progress-stats-grid" id="progress-stats">
        <div class="empty-state small">${t('progress.loading')}</div>
      </section>

      <section class="progress-chart-block">
        <h2>${t('progress.last7Days')}</h2>
        <div class="progress-chart" id="chart-weekly"><div class="empty-state small">${t('progress.loading')}</div></div>
      </section>

      <section class="progress-chart-block">
        <h2>${t('progress.last12Months')}</h2>
        <div class="progress-chart" id="chart-monthly"><div class="empty-state small">${t('progress.loading')}</div></div>
      </section>

      <section class="progress-chart-block">
        <h2>${t('progress.byYear')}</h2>
        <div class="progress-chart" id="chart-yearly"><div class="empty-state small">${t('progress.loading')}</div></div>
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
    statsEl.innerHTML = `<div class="empty-state small">${t('progress.statsError')}</div>`
  }

  // Weekly chart
  const weeklyEl = container.querySelector('#chart-weekly')
  if (weekly.status === 'fulfilled') {
    weeklyEl.innerHTML = renderWeeklyChart(weekly.value.days)
  } else {
    weeklyEl.innerHTML = `<div class="empty-state small">${t('progress.weeklyError')}</div>`
  }

  // Monthly chart
  const monthlyEl = container.querySelector('#chart-monthly')
  const yearlyEl = container.querySelector('#chart-yearly')
  if (monthly.status === 'fulfilled') {
    monthlyEl.innerHTML = renderMonthlyChart(monthly.value.months)
    yearlyEl.innerHTML = renderYearlyChart(monthly.value.months)
  } else {
    monthlyEl.innerHTML = `<div class="empty-state small">${t('progress.monthlyError')}</div>`
    yearlyEl.innerHTML = `<div class="empty-state small">${t('progress.yearlyError')}</div>`
  }
}

function renderStatsGrid(o) {
  const cards = [
    { label: t('progress.totalWords'), value: o.total_words_written.toLocaleString() },
    { label: t('progress.totalTime'), value: fmtDuration(o.total_active_seconds) },
    { label: t('progress.sessions'), value: o.total_sessions.toLocaleString() },
    { label: t('progress.activeDays'), value: o.total_active_days.toLocaleString() },
    { label: t('progress.currentStreak'), value: t('progress.daysCount', { count: o.current_streak }) },
    { label: t('progress.bestStreak'), value: t('progress.daysCount', { count: o.best_streak }) },
    { label: t('progress.recordDay'), value: t('progress.wordsCount', { count: o.record_words_in_a_day }) },
    { label: t('progress.recordSession'), value: t('progress.wordsCount', { count: o.record_words_in_a_session }) },
    { label: t('progress.recordWeek'), value: t('progress.wordsCount', { count: o.record_words_in_a_week }) },
    { label: t('progress.avgDay'), value: t('progress.wordsCount', { count: o.avg_words_per_active_day.toFixed(1) }) },
    { label: t('progress.avgSession'), value: t('progress.wordsCount', { count: o.avg_words_per_session.toFixed(1) }) },
    { label: t('progress.avgSessionLength'), value: fmtDuration(o.avg_seconds_per_session) },
    { label: t('progress.challengesCompleted'), value: o.total_challenges_completed ?? 0 },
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