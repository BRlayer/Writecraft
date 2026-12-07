/**
 * Main app sidebar with the primary navigation.
 * Active state is derived from the current hash route.
 */

const NAV_ITEMS = [
  { label: 'Projects', path: '/', icon: homeIcon() },
  { label: 'Trash', path: '/trash', icon: trashIcon() },
]

export function renderSidebar(container) {
  const current = currentPath()

  container.innerHTML = `
    <div class="sidebar-logo" title="Writecraft">W</div>
    <nav>
      ${NAV_ITEMS.map(
        (item) => `
        <a href="#${item.path}" title="${item.label}" aria-label="${item.label}"
           ${isActive(current, item.path) ? 'aria-current="page"' : ''}>
          ${item.icon}
        </a>
      `,
      ).join('')}
    </nav>
  `
}

function currentPath() {
  const hash = window.location.hash || '#/'
  return hash.slice(1) || '/'
}

function isActive(current, target) {
  if (target === '/') return current === '/' || current.startsWith('/projects')
  return current.startsWith(target)
}

function homeIcon() {
  return `<svg class="icon" viewBox="0 0 24 24"><path d="M3 12l9-9 9 9M5 10v10h14V10"/></svg>`
}

function trashIcon() {
  return `<svg class="icon" viewBox="0 0 24 24"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>`
}