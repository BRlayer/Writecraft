import { api } from '../api/client.js'
import { t } from '../i18n/index.js'

const LS_KEY = 'writecraft-sidebar-expanded'

const NAV_ITEMS = [
  { label: () => t('nav.dashboard'), path: '/', icon: homeIcon() },
  { label: () => t('nav.progress'), path: '/progress', icon: progressIcon() },
  { label: () => t('nav.ideas'), path: '/ideas', icon: ideasIcon() },
  { label: () => t('nav.toolkit'), path: '/toolkit', icon: toolkitIcon() },
  { label: () => t('nav.companion'), path: '/companion', icon: companionIcon() },
  { label: () => t('nav.achievements'), path: '/achievements', icon: trophyIcon() },
  { label: () => t('nav.challenges'), path: '/challenges', icon: targetIcon() },
  { label: () => t('nav.trash'), path: '/trash', icon: trashIcon() },
  { label: () => t('nav.settings'), path: '/settings', icon: settingsIcon() },
]

let currentRecentDocuments = []

export function renderSidebar(container) {
  const expanded = localStorage.getItem(LS_KEY) !== '0'  // default: expanded
  document.body.classList.toggle('sidebar-collapsed', !expanded)

  const current = currentPath()

  container.innerHTML = `
    <div class="sidebar-header">
      <span class="sidebar-logo">Writecraft</span>
      <button type="button" class="sidebar-toggle" id="sidebar-toggle" title="${t('nav.toggleSidebar')}">
        ${expanded ? collapseIcon() : expandIcon()}
      </button>
    </div>
    <nav>
      ${NAV_ITEMS.map(
        (item) => `
        <a href="#${item.path}" data-nav="${item.path}" data-tooltip="${item.label()}"
          ${isActive(current, item.path) ? 'aria-current="page"' : ''}>
          ${item.icon}
          <span class="sidebar-label">${item.label()}</span>
        </a>
      `,
      ).join('')}
    </nav>
    <div class="sidebar-recent" id="sidebar-recent">
      <div class="sidebar-recent-title">${t('nav.recent')}</div>
      <ul class="sidebar-recent-list" id="sidebar-recent-list">
        <li><span class="sidebar-label" style="padding: 0 var(--space-3); font-size: var(--text-xs); color: var(--text-muted);">${t('common.loading')}</span></li>
      </ul>
    </div>
  `

  const toggle = document.getElementById('sidebar-toggle')
  toggle.addEventListener('click', () => {
    const wasCollapsed = document.body.classList.toggle('sidebar-collapsed')
    localStorage.setItem(LS_KEY, wasCollapsed ? '0' : '1')
    renderSidebar(container)
  })

  loadRecentDocuments()
}

async function loadRecentDocuments() {
  try {
    const docs = await api.getRecentDocuments(5)
    currentRecentDocuments = docs || []
    const list = document.getElementById('sidebar-recent-list')
    if (!list) return
    if (currentRecentDocuments.length === 0) {
      list.innerHTML = `<li><span class="sidebar-label" style="padding: 0 var(--space-3); font-size: var(--text-xs); color: var(--text-muted);">${t('nav.recentError')}</span></li>`
      return
    }
    list.innerHTML = currentRecentDocuments
      .map(
        (d) => `
      <li>
        <a href="#/projects/${d.project_uuid}/documents/${d.uuid}" title="${escapeAttr(d.title)}">
          ${escapeHtml(d.title)}
        </a>
      </li>
    `,
      )
      .join('')
  } catch (err) {
    console.warn('Could not load recent documents for sidebar:', err)
    const list = document.getElementById('sidebar-recent-list')
    if (list) {
      list.innerHTML = `<li><span class="sidebar-label" style="padding: 0 var(--space-3); font-size: var(--text-xs); color: var(--text-muted);">(error)</span></li>`
    }
  }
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

function collapseIcon() {
  return `<svg class="icon" viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>`
}

function expandIcon() {
  return `<svg class="icon" viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg>`
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function escapeAttr(s) {
  return String(s).replace(/"/g, '&quot;')
}

function progressIcon() {
  return `<svg class="icon" viewBox="0 0 24 24"><line x1="4" y1="20" x2="20" y2="20"/><rect x="6" y="12" width="3" height="8"/><rect x="11" y="8" width="3" height="12"/><rect x="16" y="4" width="3" height="16"/></svg>`
}

function settingsIcon() {
  return `<svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`
}

function trophyIcon() {
  return `<svg class="icon" viewBox="0 0 24 24"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17a2 2 0 0 1-2 2v2h8v-2a2 2 0 0 1-2-2v-2.34M18 2H6v7a6 6 0 0 0 12 0V2z"/></svg>`
}

function targetIcon() {
  return `<svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>`
}
function ideasIcon() {
  return `<svg class="icon" viewBox="0 0 24 24"><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.3h6c0-1 .4-1.8 1-2.3A7 7 0 0 0 12 2z"/></svg>`
}

function toolkitIcon() {
  return `<svg class="icon" viewBox="0 0 24 24"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`
}

function companionIcon() {
  return `<svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="9.5" cy="11" r="1" fill="currentColor"/><circle cx="14.5" cy="11" r="1" fill="currentColor"/><path d="M9 15 Q12 18 15 15" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`
}