/**
 * Daily goal reminder via desktop notifications.
 *
 * Sends at most one notification per day when:
 *   - Desktop notifications are enabled in Settings.
 *   - The browser has granted permission.
 *   - The user hasn't reached today's daily goal.
 *
 * Checked on startup, on visibilitychange, and every 30 minutes while visible.
 */

import { api } from '../api/client.js'
import { t } from '../i18n/index.js'

const LAST_REMINDER_KEY = 'writecraft-last-daily-reminder'
const CHECK_INTERVAL_MS = 30 * 60 * 1000

let started = false

export function initDailyReminder() {
  if (started) return
  started = true

  checkAndNotify()

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      checkAndNotify()
    }
  })

  setInterval(() => {
    if (document.visibilityState === 'visible') {
      checkAndNotify()
    }
  }, CHECK_INTERVAL_MS)
}

async function checkAndNotify() {
  if (!('Notification' in window)) return
  if (Notification.permission !== 'granted') return

  let state
  try {
    state = await api.getGamificationState()
  } catch {
    return
  }

  if (state.state?.notifications_desktop !== '1') return
  if (state.state?.enabled !== '1') return
  if (state.state?.daily_goal_enabled !== '1') return

  const target = state.goals?.daily_words?.target ?? 300
  if (!target || target <= 0) return

  let today
  try {
    today = await api.getStatsToday()
  } catch {
    return
  }

  const netWords = today.net_words || 0
  if (netWords >= target) return

  const todayKey = new Date().toISOString().slice(0, 10)
  if (localStorage.getItem(LAST_REMINDER_KEY) === todayKey) return

  const remaining = target - netWords
  try {
    new Notification(t('dailyReminder.title'), {
      body: t('dailyReminder.body', { remaining }),
      icon: '/assets/icons/icon-192.png',
      tag: 'writecraft-daily-reminder',
    })
    localStorage.setItem(LAST_REMINDER_KEY, todayKey)
  } catch (err) {
    console.warn('Could not show daily reminder notification:', err)
  }
}