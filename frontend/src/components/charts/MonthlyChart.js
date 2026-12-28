/**
 * Monthly activity chart (N bars, one per month).
 * Pure SVG, no dependencies.
 */

import { t } from '../../i18n/index.js'

export function renderMonthlyChart(months) {
  const max = Math.max(1, ...months.map((m) => m.net_words))
  const barWidth = 32
  const gap = 10
  const height = 140
  const totalWidth = months.length * barWidth + (months.length - 1) * gap

  return `
    <svg class="progress-svg" viewBox="0 0 ${totalWidth} ${height + 30}" preserveAspectRatio="xMidYMid meet">
      ${months
        .map((m, i) => {
          const h = (m.net_words / max) * height
          const x = i * (barWidth + gap)
          const y = height - h
          // "2026-12" -> "Dec 26"
          const [year, month] = m.month.split('-')
          const label = new Date(Number(year), Number(month) - 1, 1).toLocaleDateString(
            undefined,
            { month: 'short', year: '2-digit' },
          )
          return `
            <rect x="${x}" y="${y}" width="${barWidth}" height="${h}" rx="3" fill="var(--accent)" opacity="0.85">
              <title>${t('charts.monthlyTooltip', { month: m.month, words: m.net_words, sessions: m.sessions_count })}</title>
            </rect>
            <text x="${x + barWidth / 2}" y="${height + 18}" text-anchor="middle" font-size="10" fill="var(--text-muted)">${label}</text>
          `
        })
        .join('')}
    </svg>
  `
}