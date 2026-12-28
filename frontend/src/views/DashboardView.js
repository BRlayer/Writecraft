import { api } from '../api/client.js'
import { openModal } from '../components/Modal.js'
import { renderWeeklyChart } from '../components/charts/WeeklyChart.js'
import { renderGamificationSection, refreshGamificationWidgets } from '../components/GamificationWidgets.js'
import { toastNewNotifications } from '../components/Toasts.js'
import { t } from '../i18n/index.js'


const POLL_MS = 30_000

let pollHandle = null

export async function renderDashboard(container) {
  if (pollHandle) clearInterval(pollHandle)

  const now = new Date()
  const hour = now.getHours()
  const greeting = hour < 12 ? t('dashboard.greetingMorning') : hour < 18 ? t('dashboard.greetingAfternoon') : t('dashboard.greetingEvening')
  const dateStr = now.toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  container.innerHTML = `
    <div class="view dashboard-view">
      <header class="dashboard-header">
        <div class="dashboard-header-row">
          <div>
            <h1>${greeting}</h1>
            <p class="dashboard-date">${dateStr}</p>
          </div>
          <button type="button" class="btn btn-primary" id="new-project-btn">${t('dashboard.newProject')}</button>
        </div>
      </header>

      <section class="dashboard-grid">
        <div class="dash-card" id="card-today">
          <div class="dash-card-label">${t('dashboard.today')}</div>
          <div class="dash-card-value" data-field="net_words">—</div>
          <div class="dash-card-sub" data-field="active_seconds">—</div>
        </div>
        <div class="dash-card" id="card-streak">
          <div class="dash-card-label">${t('dashboard.streak')}</div>
          <div class="dash-card-value" data-field="current_streak">—</div>
          <div class="dash-card-sub">${t('dashboard.streakSub')}</div>
        </div>
        <div class="dash-card" id="card-record">
          <div class="dash-card-label">${t('dashboard.record')}</div>
          <div class="dash-card-value" data-field="record_words_in_a_day">—</div>
          <div class="dash-card-sub">${t('dashboard.recordSub')}</div>
        </div>
        <div class="dash-card" id="card-total">
          <div class="dash-card-label">${t('dashboard.allTimeWords')}</div>
          <div class="dash-card-value" data-field="total_words_written">—</div>
          <div class="dash-card-sub" data-field="total_active_seconds">—</div>
        </div>
      </section>

      <section class="dashboard-row">
        <div class="dashboard-block">
          <h2>${t('dashboard.thisWeek')}</h2>
          <div class="weekly-chart" id="weekly-chart"></div>
        </div>
        <div class="dashboard-block">
          <h2>${t('dashboard.recentDocuments')}</h2>
          <div id="recent-sessions"><div class="empty-state small">${t('dashboard.loading')}</div></div>
        </div>
      </section>

      <section class="dashboard-block">
        <h2>${t('dashboard.gamification')}</h2>
        <div id="gamification-section"></div>
      </section>

      <section class="dashboard-block">
        <h2>${t('dashboard.activeProjects')}</h2>
        <div id="active-projects"><div class="empty-state small">${t('dashboard.loading')}</div></div>
      </section>
    </div>
  `

  container.querySelector('#new-project-btn').addEventListener('click', () => {
    openNewProjectModal(container)
  })

  container.querySelector('#active-projects').addEventListener('click', (e) => {
    const menuBtn = e.target.closest('.project-menu-btn')
    if (menuBtn) {
      e.stopPropagation()
      openProjectMenu(container, menuBtn.dataset.menuUuid)
      return
    }
    const card = e.target.closest('.project-card[data-uuid]')
    if (card) window.location.hash = `#/projects/${card.dataset.uuid}`
  })

  container.querySelector('#recent-sessions').addEventListener('click', (e) => {
    const item = e.target.closest('.recent-doc-item')
    if (item) {
      window.location.hash = `#/projects/${item.dataset.project}/documents/${item.dataset.doc}`
    }
  })

  renderGamificationSection(container.querySelector('#gamification-section'))

  await refresh(container)

  pollHandle = setInterval(() => {
    if (!document.body.contains(container)) {
      clearInterval(pollHandle)
      pollHandle = null
      return
    }
    refresh(container).catch((err) => console.warn('Dashboard refresh failed:', err))
  }, POLL_MS)
}

async function refresh(container) {
  try {
    const header = container.querySelector('.dashboard-header h1')
    if (header) {
      const hour = new Date().getHours()
      header.textContent =
        hour < 12 ? t('dashboard.greetingMorning') : hour < 18 ? t('dashboard.greetingAfternoon') : t('dashboard.greetingEvening')
    }

    const [overview, today, weekly, recent, projects] = await Promise.allSettled([
      api.getStatsOverview(),
      api.getStatsToday(),
      api.getStatsWeekly(7),
      api.getRecentDocuments(5),
      api.listProjects(),
    ])

    if (overview.status === 'fulfilled') {
      const o = overview.value
      _setField(container, 'card-streak', 'current_streak', o.current_streak)
      _setField(container, 'card-record', 'record_words_in_a_day', o.record_words_in_a_day)
      _setField(container, 'card-total', 'total_words_written', o.total_words_written.toLocaleString())
      _setField(container, 'card-total', 'total_active_seconds', _fmtDuration(o.total_active_seconds))
    } else {
      console.error('[dashboard] overview failed:', overview.reason)
    }

    if (today.status === 'fulfilled') {
      const netWords = Math.max(0, today.value.net_words || 0)
      _setField(container, 'card-today', 'net_words', netWords)
      _setField(container, 'card-today', 'active_seconds', _fmtDuration(today.value.active_seconds))
    } else {
      console.error('[dashboard] today failed:', today.reason)
    }

    const chart = container.querySelector('#weekly-chart')
    if (chart) {
      if (weekly.status === 'fulfilled') {
        chart.innerHTML = renderWeeklyChart(weekly.value.days)
      } else {
        console.error('[dashboard] weekly failed:', weekly.reason)
        chart.innerHTML = `<div class="empty-state small">${t('dashboard.weeklyError')}</div>`
      }
    }

    const rec = container.querySelector('#recent-sessions')
    if (rec) {
      if (recent.status === 'fulfilled') {
        rec.innerHTML = renderRecentDocuments(recent.value)
      } else {
        console.error('[dashboard] recent documents failed:', recent.reason)
        rec.innerHTML = `<div class="empty-state small">${t('dashboard.documentsError', { reason: escapeHtml(String(recent.reason)) })}</div>`
      }
    }

    const projs = container.querySelector('#active-projects')
    if (projs) {
      if (projects.status === 'fulfilled') {
        projs.innerHTML = renderActiveProjects(
          projects.value.filter((p) => p.valid && (p.status === 'active' || p.status === 'completed')),
        )
      } else {
        console.error('[dashboard] projects failed:', projects.reason)
        projs.innerHTML = `<div class="empty-state small">${t('dashboard.projectsError', { reason: escapeHtml(String(projects.reason)) })}</div>`
      }
    }

    // Refresh gamification widgets.
    const gamifEl = container.querySelector('#gamification-section')
    if (gamifEl) {
      refreshGamificationWidgets(gamifEl).catch((err) =>
        console.warn('Gamification widgets refresh failed:', err),
      )
    }

    // Show toasts for new notifications and mark them as read.
    try {
      const notifs = await api.getNotifications(true)
      if (notifs.notifications && notifs.notifications.length > 0) {
        toastNewNotifications(notifs.notifications)
        await api.markAllNotificationsRead()
      }
    } catch (err) {
      // Silent: notifications are a nice-to-have.
    }
  } catch (err) {
    console.error('[dashboard] refresh failed:', err)
    container.querySelectorAll('.empty-state').forEach((el) => {
      if (el.textContent.includes('Loading')) {
        el.textContent = t('dashboard.dashboardError')
      }
    })
  }
}

function _setField(container, cardId, field, value) {
  const el = container.querySelector(`#${cardId} [data-field="${field}"]`)
  if (el) el.textContent = value
}

function _fmtDuration(seconds) {
  const s = Number(seconds) || 0
  if (s < 60) return `${Math.round(s)}s`
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

function renderRecentDocuments(docs) {
  if (!docs || docs.length === 0) {
    return `<div class="empty-state small">${t('dashboard.noDocuments')}</div>`
  }
  return `
    <ul class="session-list">
      ${docs
        .map(
          (d) => `
        <li class="session-item recent-doc-item" data-project="${d.project_uuid}" data-doc="${d.uuid}">
          <div class="session-title">${escapeHtml(d.title)}</div>
          <div class="session-meta">
            ${escapeHtml(d.project_name || t('dashboard.unknownProject'))} · ${t('dashboard.wordsCount', { count: d.word_count })}
          </div>
        </li>
      `,
        )
        .join('')}
    </ul>
  `
}

function renderActiveProjects(projects) {
  if (!projects || projects.length === 0) {
    return `<div class="empty-state small">${t('dashboard.noActiveProjects')}</div>`
  }
  return `
    <div class="project-list">
      ${projects
        .map(
          (p) => `
        <div class="project-card-wrapper" data-uuid="${p.uuid}">
          <button class="card project-card" data-uuid="${p.uuid}">
            <h3>${escapeHtml(p.name || t('dashboard.invalidProject'))}</h3>
            <div class="meta">
              ${p.type}
              ${p.status === 'completed'
                ? ` · <span class="badge badge-accent">✓ ${t('dashboard.completed')}</span>`
                : ` · ${p.status}`}
            </div>
          </button>
          <button type="button" class="project-menu-btn" data-menu-uuid="${p.uuid}" data-menu-status="${p.status}" title="${t('dashboard.moreOptions')}">⋯</button>
        </div>
      `,
        )
        .join('')}
    </div>
  `
}

async function openNewProjectModal(container) {
  let templates = []
  try {
    templates = await api.listTemplates()
  } catch (err) {
    console.warn('Could not load templates:', err)
  }

  const types = [
    { value: 'narrative', label: t('dashboard.projectTypeNarrative') },
    { value: 'poetry', label: t('dashboard.projectTypePoetry') },
    { value: 'essay', label: t('dashboard.projectTypeEssay') },
    { value: 'academic', label: t('dashboard.projectTypeAcademic') },
    { value: 'personal', label: t('dashboard.projectTypePersonal') },
    { value: 'custom', label: t('dashboard.projectTypeCustom') },
  ]

  const body = `
    <div class="form-field">
      <label>${t('dashboard.projectName')}</label>
      <input type="text" id="np-name" class="settings-input" placeholder="${t('dashboard.projectNamePlaceholder')}" autofocus>
    </div>
    <div class="form-field">
      <label>${t('dashboard.projectType')}</label>
      <select id="np-type" class="settings-select">
        ${types.map((tp) => `<option value="${tp.value}">${tp.label}</option>`).join('')}
      </select>
    </div>
    <div class="form-field">
      <label>${t('dashboard.projectTemplate')}</label>
      <select id="np-template" class="settings-select">
        <option value="">${t('dashboard.projectTemplateNone')}</option>
        ${templates
          .map(
            (tp) =>
              `<option value="${tp.id}" data-type="${tp.project_type}">${tp.name} (${tp.project_type})</option>`,
          )
          .join('')}
      </select>
    </div>
    <div class="form-field">
      <label>${t('dashboard.projectDescription')}</label>
      <input type="text" id="np-description" class="settings-input">
    </div>
  `

  const modal = openModal({
    title: t('dashboard.projectNewTitle'),
    body,
    width: 640,
    actions: [
      { label: t('dashboard.projectCancel'), primary: false, onClick: ({ close }) => close() },
      {
        label: t('dashboard.projectCreate'),
        primary: true,
        onClick: async ({ close }) => {
          const name = modal.element.querySelector('#np-name').value.trim()
          const type = modal.element.querySelector('#np-type').value
          const template = modal.element.querySelector('#np-template').value || null
          const description = modal.element.querySelector('#np-description').value

          if (!name) {
            window.alert(t('dashboard.projectNameRequired'))
            return
          }

          try {
            const created = await api.createProject({
              name,
              type,
              template,
              description,
            })
            close()
            window.location.hash = `#/projects/${created.uuid}`
          } catch (err) {
            window.alert(t('dashboard.projectCreateError', { detail: err.data?.detail || err.message }))
          }
        },
      },
    ],
  })

  const typeSelect = modal.element.querySelector('#np-type')
  const templateSelect = modal.element.querySelector('#np-template')

  function filterTemplates() {
    const selectedType = typeSelect.value
    templateSelect.querySelectorAll('option').forEach((opt) => {
      if (!opt.value) return
      opt.hidden = opt.dataset.type !== selectedType
    })
    if (templateSelect.selectedOptions[0]?.hidden) {
      templateSelect.value = ''
    }
  }
  typeSelect.addEventListener('change', filterTemplates)
  filterTemplates()

  modal.element.querySelector('#np-name').focus()
}
function confirmComplete(container, projectUuid) {
  openModal({
    title: t('dashboard.completeTitle'),
    body: `<p class="modal-text">${t('dashboard.completeBody')}</p>`,
    actions: [
      { label: t('common.cancel'), primary: false, onClick: ({ close }) => close() },
      {
        label: t('dashboard.completeAction'),
        primary: true,
        onClick: async ({ close }) => {
          try {
            await api.completeProject(projectUuid)
            close()
            await refresh(container)
          } catch (err) {
            window.alert(t('dashboard.completeError', { detail: err.data?.detail || err.message }))
          }
        },
      },
    ],
  })
}

function confirmReopen(container, projectUuid) {
  openModal({
    title: t('dashboard.reopenTitle'),
    body: `<p class="modal-text">${t('dashboard.reopenBody')}</p>`,
    actions: [
      { label: t('common.cancel'), primary: false, onClick: ({ close }) => close() },
      {
        label: t('dashboard.reopenAction'),
        primary: true,
        onClick: async ({ close }) => {
          try {
            await api.reopenProject(projectUuid)
            close()
            await refresh(container)
          } catch (err) {
            window.alert(t('dashboard.reopenError', { detail: err.data?.detail || err.message }))
          }
        },
      },
    ],
  })
}

function openProjectMenu(container, projectUuid) {
  const existing = document.querySelector('.project-menu-popover')
  if (existing) existing.remove()

  const btn = document.querySelector(`.project-menu-btn[data-menu-uuid="${projectUuid}"]`)
  if (!btn) return
  const status = btn.dataset.menuStatus || 'active'

  const popover = document.createElement('div')
  popover.className = 'project-menu-popover'
  popover.innerHTML = `
    ${status === 'completed'
      ? `<button type="button" class="project-menu-item" data-action="reopen">${t('dashboard.reopen')}</button>`
      : `<button type="button" class="project-menu-item" data-action="complete">${t('dashboard.markCompleted')}</button>`}
    <button type="button" class="project-menu-item" data-action="trash">${t('dashboard.moveToTrash')}</button>
    <button type="button" class="project-menu-item" data-action="detach">${t('dashboard.detach')}</button>
  `
  document.body.appendChild(popover)

  const rect = btn.getBoundingClientRect()
  popover.style.position = 'fixed'
  popover.style.top = `${rect.bottom + 4}px`
  popover.style.right = `${window.innerWidth - rect.right}px`
  popover.style.zIndex = '9500'

  function close() {
    popover.remove()
    document.removeEventListener('click', outside)
  }
  function outside(e) {
    if (!popover.contains(e.target) && e.target !== btn) close()
  }
  setTimeout(() => document.addEventListener('click', outside), 0)

  const actionBtns = popover.querySelectorAll('[data-action]')
  actionBtns.forEach((ab) => {
    ab.addEventListener('click', () => {
      const action = ab.dataset.action
      close()
      if (action === 'complete') confirmComplete(container, projectUuid)
      else if (action === 'reopen') confirmReopen(container, projectUuid)
      else if (action === 'trash') confirmTrash(container, projectUuid)
      else if (action === 'detach') confirmDetach(container, projectUuid)
    })
  })
}

function confirmTrash(container, projectUuid) {
  openModal({
    title: t('dashboard.trashTitle'),
    body: `<p class="modal-text">${t('dashboard.trashBody')}</p>`,
    actions: [
      { label: t('common.cancel'), primary: false, onClick: ({ close }) => close() },
      {
        label: t('dashboard.trashAction'),
        primary: true,
        onClick: async ({ close }) => {
          try {
            await api.trashProject(projectUuid)
            close()
            await refresh(container)
          } catch (err) {
            window.alert(t('dashboard.trashError', { detail: err.data?.detail || err.message }))
          }
        },
      },
    ],
  })
}

function confirmDetach(container, projectUuid) {
  openModal({
    title: t('dashboard.detachTitle'),
    body: `<p class="modal-text">${t('dashboard.detachBody')}</p>`,
    actions: [
      { label: t('common.cancel'), primary: false, onClick: ({ close }) => close() },
      {
        label: t('dashboard.detachAction'),
        primary: true,
        onClick: async ({ close }) => {
          try {
            await api.detachProject(projectUuid)
            close()
            await refresh(container)
          } catch (err) {
            window.alert(t('dashboard.detachError', { detail: err.data?.detail || err.message }))
          }
        },
      },
    ],
  })
}


function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

async function exportProjectAsPdf(projectUuid) {
  try {
    const project = await api.getProject(projectUuid)
    const docs = await api.listProjectDocuments(projectUuid)
    if (!docs || docs.length === 0) {
      window.alert(t('dashboard.noDocumentsToExport'))
      return
    }

    // Fetch each document's content.
    const documents = []
    for (const d of docs) {
      try {
        const full = await api.getDocument(projectUuid, d.uuid)
        documents.push({ title: full.title, content: full.content })
      } catch (err) {
        window.alert(t('dashboard.exportError', { detail: err.message || String(err) }))
      }
    }

    const { generateProjectPdf } = await import('../export/pdf.js')
    const blob = await generateProjectPdf(project.name || 'Project', documents)
    const { downloadBlob, safeFilename } = await import('../export/formats.js')
    downloadBlob(blob, safeFilename(project.name || 'project', 'pdf'))
  } catch (err) {
    window.alert('Could not export project: ' + (err.message || String(err)))
  }
}