/**
 * Yearly activity chart, built by grouping the last N months by year.
 * Pure SVG, no dependencies.
 */

import { t } from '../../i18n/index.js'

export function renderYearlyChart(months) {
  // Group months by year.
  const byYear = {}
  for (const m of months) {
    const year = m.month.split('-')[0]
    if (!byYear[year]) byYear[year] = { year, net_words: 0, sessions_count: 0 }
    byYear[year].net_words += m.net_words
    byYear[year].sessions_count += m.sessions_count
  }
  const years = Object.values(byYear).sort((a, b) => a.year.localeCompare(b.year))

  if (years.length === 0) {
    return `<div class="empty-state small">No data yet.</div>`
  }

  const max = Math.max(1, ...years.map((y) => y.net_words))
  const barWidth = 60
  const gap = 30
  const height = 140
  const totalWidth = years.length * barWidth + (years.length - 1) * gap

  return `
    <svg class="progress-svg" viewBox="0 0 ${totalWidth} ${height + 30}" preserveAspectRatio="xMidYMid meet">
      ${years
        .map((y, i) => {
          const h = (y.net_words / max) * height
          const x = i * (barWidth + gap)
          const yy = height - h
          return `
            <rect x="${x}" y="${yy}" width="${barWidth}" height="${h}" rx="3" fill="var(--accent)" opacity="0.85">
              <title>${t('charts.yearlyTooltip', { year: y.year, words: y.net_words, sessions: y.sessions_count })}</title>
            </rect>
            <text x="${x + barWidth / 2}" y="${height + 18}" text-anchor="middle" font-size="12" fill="var(--text-muted)">${y.year}</text>
          `
        })
        .join('')}
    </svg>
  `
}