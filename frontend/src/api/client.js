/**
 * Thin fetch wrapper around the Writecraft API.
 * All paths are relative to /api (proxy handles dev, same-origin handles prod).
 */

const BASE = '/api'
async function request(method, path, { body, json = true } = {}) {
  const opts = { method, headers: {} }
  if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json'
    opts.body = JSON.stringify(body)
  }
  const res = await fetch(BASE + path, opts)

  if (res.status === 204) return null

  const text = await res.text()

  let data
  if (json && text) {
    try {
      data = JSON.parse(text)
    } catch (e) {
      console.error(`[api] Non-JSON response for ${method} ${path}`, {
        status: res.status,
        preview: text.slice(0, 200),
      })
      throw new Error(
        `Non-JSON response for ${method} ${path} (status ${res.status})`,
      )
    }
  } else {
    data = text
  }

  if (!res.ok) {
    const err = new Error(`API ${method} ${path} → ${res.status}`)
    err.status = res.status
    err.data = data
    throw err
  }
  return data
}

export const api = {
  listProjects: (status) =>
    request('GET', '/projects' + (status ? `?status=${encodeURIComponent(status)}` : '')),

  createProject: (body) => request('POST', '/projects', { body }),

  getProject: (uuid) => request('GET', `/projects/${uuid}`),

  updateProject: (uuid, body) => request('PATCH', `/projects/${uuid}`, { body }),

  archiveProject: (uuid) => request('POST', `/projects/${uuid}/archive`),

  unarchiveProject: (uuid) => request('POST', `/projects/${uuid}/unarchive`),

  listTemplates: () => request('GET', '/templates'),

  // Documents
  getDocument: (projectUuid, docUuid) =>
    request('GET', `/projects/${projectUuid}/documents/${docUuid}`),

  createDocument: (projectUuid, body) =>
    request('POST', `/projects/${projectUuid}/documents`, { body }),

  saveDocument: (projectUuid, docUuid, body) =>
    request('PUT', `/projects/${projectUuid}/documents/${docUuid}`, { body }),

  renameDocument: (projectUuid, docUuid, body) =>
    request('PATCH', `/projects/${projectUuid}/documents/${docUuid}`, { body }),

  deleteDocument: (projectUuid, docUuid) =>
    request('DELETE', `/projects/${projectUuid}/documents/${docUuid}`, {
      body: { confirm: true },
    }),

  // Sessions
  startSession: (projectUuid, documentUuid) =>
    request('POST', '/sessions/start', {
      body: { project_uuid: projectUuid, document_uuid: documentUuid },
    }),
  endSession: (sessionId) => request('POST', `/sessions/${sessionId}/end`),
  heartbeatSession: (sessionId) =>
    request('POST', `/sessions/${sessionId}/heartbeat`),

  // Stats
  getStatsOverview: () => request('GET', '/stats/overview'),
  getStatsWeekly: (days = 7) => request('GET', `/stats/weekly?days=${days}`),
  getRecentSessions: (limit = 10) =>
    request('GET', `/stats/recent-sessions?limit=${limit}`),
  getStatsToday: () => request('GET', '/stats/today'),
  listProjectDocuments: (uuid) => request('GET', `/projects/${uuid}/documents`),
  getRecentDocuments: (limit = 5) =>
    request('GET', `/stats/recent-documents?limit=${limit}`),
  getMonthlyStats: (months = 12) =>
    request('GET', `/stats/monthly?months=${months}`),

  // Gamification
  getIp: () => request('GET', '/gamification/ip'),
  getGamificationState: () => request('GET', '/gamification/state'),
  patchGamificationState: (updates) =>
    request('PATCH', '/gamification/state', { body: updates }),
  patchGoal: (goalId, target, enabled = true) =>
    request('PATCH', `/gamification/goals/${goalId}`, {
      body: { target, enabled },
    }),

  // Admin
  resetGamification: (confirm) =>
    request('POST', '/admin/reset-gamification', { body: { confirm } }),
  factoryReset: (confirm) =>
    request('POST', '/admin/factory-reset', { body: { confirm } }),

  // Create
  createFolder: (projectUuid, body) =>
    request('POST', `/projects/${projectUuid}/folders`, { body }),
  listFolders: (projectUuid) =>
    request('GET', `/projects/${projectUuid}/folders`),

  // Notifications
  getNotifications: (unreadOnly = false) =>
    request('GET', `/gamification/notifications?unread_only=${unreadOnly}`),
  getUnreadCount: () => request('GET', '/gamification/notifications/unread-count'),
  markNotificationRead: (id) =>
    request('POST', `/gamification/notifications/${id}/read`),
  markAllNotificationsRead: () =>
    request('POST', '/gamification/notifications/read-all'),

  getActiveChallenges: () => request('GET', '/gamification/challenges/active'),
  rerollChallenge: (kind) =>
    request('POST', `/gamification/challenges/${kind}/reroll`),
  getAchievements: () => request('GET', '/gamification/achievements'),

  getCompletedChallenges: (limit = 20) =>
    request('GET', `/gamification/challenges/completed?limit=${limit}`),


  getTrash: () => request('GET', '/trash'),
  trashProject: (uuid) => request('POST', `/projects/${uuid}/trash`),
  detachProject: (uuid) => request('POST', `/projects/${uuid}/detach`),
  restoreProject: (uuid) => request('POST', `/projects/${uuid}/restore`),
  deleteProjectPermanently: (uuid) =>
    request('DELETE', `/projects/${uuid}`, { body: { confirm: true } }),

  deleteFolder: (projectUuid, folderPath) =>
    request('DELETE', `/projects/${projectUuid}/folders/${encodeURI(folderPath)}`),


  listIdeas: (params = {}) => {
    const qs = new URLSearchParams(params).toString()
    return request('GET', `/ideas${qs ? '?' + qs : ''}`)
  },
  getIdea: (id) => request('GET', `/ideas/${id}`),
  createIdea: (body) => request('POST', '/ideas', { body }),
  updateIdea: (id, body) => request('PATCH', `/ideas/${id}`, { body }),
  deleteIdea: (id) => request('DELETE', `/ideas/${id}`),
  getIdeasSummary: () => request('GET', '/ideas/summary'),
  convertIdea: (id, body) => request('POST', `/ideas/${id}/convert`, { body }),

  listCharacters: (projectUuid, role = null) => {
    const qs = role ? `?role=${encodeURIComponent(role)}` : ''
    return request('GET', `/projects/${projectUuid}/characters${qs}`)
  },
  getCharacter: (projectUuid, id) =>
    request('GET', `/projects/${projectUuid}/characters/${id}`),
  createCharacter: (projectUuid, body) =>
    request('POST', `/projects/${projectUuid}/characters`, { body }),
  updateCharacter: (projectUuid, id, body) =>
    request('PATCH', `/projects/${projectUuid}/characters/${id}`, { body }),
  deleteCharacter: (projectUuid, id) =>
    request('DELETE', `/projects/${projectUuid}/characters/${id}`),

  listRelationships: (projectUuid) =>
    request('GET', `/projects/${projectUuid}/relationships`),
  createRelationship: (projectUuid, body) =>
    request('POST', `/projects/${projectUuid}/relationships`, { body }),
  updateRelationship: (projectUuid, id, body) =>
    request('PATCH', `/projects/${projectUuid}/relationships/${id}`, { body }),
  deleteRelationship: (projectUuid, id) =>
    request('DELETE', `/projects/${projectUuid}/relationships/${id}`),

  listTimeline: (projectUuid) =>
    request('GET', `/projects/${projectUuid}/timeline`),
  createTimelineEvent: (projectUuid, body) =>
    request('POST', `/projects/${projectUuid}/timeline`, { body }),
  updateTimelineEvent: (projectUuid, id, body) =>
    request('PATCH', `/projects/${projectUuid}/timeline/${id}`, { body }),
  deleteTimelineEvent: (projectUuid, id) =>
    request('DELETE', `/projects/${projectUuid}/timeline/${id}`),

  listLocations: (projectUuid) =>
    request('GET', `/projects/${projectUuid}/locations`),
  createLocation: (projectUuid, body) =>
    request('POST', `/projects/${projectUuid}/locations`, { body }),
  updateLocation: (projectUuid, id, body) =>
    request('PATCH', `/projects/${projectUuid}/locations/${id}`, { body }),
  deleteLocation: (projectUuid, id) =>
    request('DELETE', `/projects/${projectUuid}/locations/${id}`),

  listPlots: (projectUuid) => request('GET', `/projects/${projectUuid}/plots`),
  createPlot: (projectUuid, body) =>
    request('POST', `/projects/${projectUuid}/plots`, { body }),
  updatePlot: (projectUuid, id, body) =>
    request('PATCH', `/projects/${projectUuid}/plots/${id}`, { body }),
  deletePlot: (projectUuid, id) =>
    request('DELETE', `/projects/${projectUuid}/plots/${id}`),

  listChapters: (projectUuid) => request('GET', `/projects/${projectUuid}/chapters`),
  createChapter: (projectUuid, body) =>
    request('POST', `/projects/${projectUuid}/chapters`, { body }),
  updateChapter: (projectUuid, id, body) =>
    request('PATCH', `/projects/${projectUuid}/chapters/${id}`, { body }),
  deleteChapter: (projectUuid, id) =>
    request('DELETE', `/projects/${projectUuid}/chapters/${id}`),

  // Rules
  listRules: (projectUuid, params = {}) => {
    const qs = new URLSearchParams(params).toString()
    return request('GET', `/projects/${projectUuid}/rules${qs ? '?' + qs : ''}`)
  },
  createRule: (projectUuid, body) =>
    request('POST', `/projects/${projectUuid}/rules`, { body }),
  updateRule: (projectUuid, id, body) =>
    request('PATCH', `/projects/${projectUuid}/rules/${id}`, { body }),
  deleteRule: (projectUuid, id) =>
    request('DELETE', `/projects/${projectUuid}/rules/${id}`),

  completeProject: (uuid) => request('POST', `/projects/${uuid}/complete`),
  reopenProject: (uuid) => request('POST', `/projects/${uuid}/reopen`),
}