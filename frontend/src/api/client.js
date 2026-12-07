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
  const data = json && text ? JSON.parse(text) : text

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

  deleteDocument: (projectUuid, docUuid, body) =>
    request('DELETE', `/projects/${projectUuid}/documents/${docUuid}`, { body }),
}