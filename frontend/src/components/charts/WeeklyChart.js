/**
 * Weekly activity chart (7 bars, one per day).
 * Pure SVG, no dependencies.
 */


import { t } from '../../i18n/index.js'

export function renderWeeklyChart(days) {
  const max = Math.max(1, ...days.map((d) => d.net_words))
  const barWidth = 40
  const gap = 16
  const height = 120
  const totalWidth = days.length * barWidth + (days.length - 1) * gap

  return `
    <svg class="progress-svg" viewBox="0 0 ${totalWidth} ${height + 30}" preserveAspectRatio="xMidYMid meet">
      ${days
        .map((d, i) => {
          const value = Math.max(0, d.net_words)   // los negativos se tratan como 0
          const h = (value / max) * height
          const x = i * (barWidth + gap)
          const y = height - h
          const label = new Date(d.date + 'T00:00:00').toLocaleDateString(undefined, {
            weekday: 'short',
          })
          return `
            <rect x="${x}" y="${y}" width="${barWidth}" height="${h}" rx="3" fill="var(--accent)" opacity="0.85">
              <title>${t('charts.weeklyTooltip', { date: d.date, words: d.net_words })}</title>
            </rect>
            <text x="${x + barWidth / 2}" y="${height + 18}" text-anchor="middle" font-size="11" fill="var(--text-muted)">${label}</text>
          `
        })
        .join('')}
    </svg>
  `
}