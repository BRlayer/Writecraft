/**
 * Minimal hash-based router.
 * Routes look like: #/projects/<uuid>/documents/<doc_uuid>
 * Each route pattern may use :param segments.
 */
export class Router {
  constructor(routes) {
    this.routes = routes
    this.notFound = routes._notFound || (() => {})
    this._onHashChange = this._handleRoute.bind(this)
  }

  start() {
    window.addEventListener('hashchange', this._onHashChange)
    this._handleRoute()
  }

  navigate(path) {
    window.location.hash = '#' + path
  }

  _currentPath() {
    const hash = window.location.hash || '#/'
    return hash.slice(1) // drop leading '#'
  }

  _handleRoute() {
    const path = this._currentPath()

    for (const [pattern, handler] of Object.entries(this.routes)) {
      if (pattern === '_notFound') continue
      const params = matchPattern(pattern, path)
      if (params !== null) {
        handler(params)
        return
      }
    }
    this.notFound(path)
  }
}

function matchPattern(pattern, path) {
  const patternParts = pattern.split('/').filter(Boolean)
  const pathParts = path.split('/').filter(Boolean)
  if (patternParts.length !== pathParts.length) return null

  const params = {}
  for (let i = 0; i < patternParts.length; i++) {
    const p = patternParts[i]
    const v = pathParts[i]
    if (p.startsWith(':')) {
      params[p.slice(1)] = decodeURIComponent(v)
    } else if (p !== v) {
      return null
    }
  }
  return params
}