import { api } from '../api/client.js'
import { openModal } from '../components/Modal.js'
import { renderWeeklyChart } from '../components/charts/WeeklyChart.js'
import { renderGamificationSection, refreshGamificationWidgets } from '../components/GamificationWidgets.js'
import { toastNewNotifications } from '../components/Toasts.js'

const POLL_MS = 30_000

let pollHandle = null

export async function renderDashboard(container) {
  if (pollHandle) clearInterval(pollHandle)

  const now = new Date()
  const hour = now.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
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
          <button type="button" class="btn btn-primary" id="new-project-btn">+ New project</button>
        </div>
      </header>

      <section class="dashboard-grid">
        <div class="dash-card" id="card-today">
          <div class="dash-card-label">Today</div>
          <div class="dash-card-value" data-field="net_words">—</div>
          <div class="dash-card-sub" data-field="active_seconds">—</div>
        </div>
        <div class="dash-card" id="card-streak">
          <div class="dash-card-label">Streak</div>
          <div class="dash-card-value" data-field="current_streak">—</div>
          <div class="dash-card-sub">days in a row</div>
        </div>
        <div class="dash-card" id="card-record">
          <div class="dash-card-label">Personal record</div>
          <div class="dash-card-value" data-field="record_words_in_a_day">—</div>
          <div class="dash-card-sub">words in a day</div>
        </div>
        <div class="dash-card" id="card-total">
          <div class="dash-card-label">All-time words</div>
          <div class="dash-card-value" data-field="total_words_written">—</div>
          <div class="dash-card-sub" data-field="total_active_seconds">—</div>
        </div>
      </section>

      <section class="dashboard-row">
        <div class="dashboard-block">
          <h2>This week</h2>
          <div class="weekly-chart" id="weekly-chart"></div>
        </div>
        <div class="dashboard-block">
          <h2>Recent documents</h2>
          <div id="recent-sessions"><div class="empty-state small">Loading…</div></div>
        </div>
      </section>

      <section class="dashboard-block">
        <h2>Gamification</h2>
        <div id="gamification-section"></div>
      </section>

      <section class="dashboard-block">
        <h2>Active projects</h2>
        <div id="active-projects"><div class="empty-state small">Loading…</div></div>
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
        hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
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
      _setField(container, 'card-today', 'net_words', today.value.net_words)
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
        chart.innerHTML = `<div class="empty-state small">Could not load weekly activity.</div>`
      }
    }

    const rec = container.querySelector('#recent-sessions')
    if (rec) {
      if (recent.status === 'fulfilled') {
        rec.innerHTML = renderRecentDocuments(recent.value)
      } else {
        console.error('[dashboard] recent documents failed:', recent.reason)
        rec.innerHTML = `<div class="empty-state small">Could not load documents: ${escapeHtml(String(recent.reason))}</div>`
      }
    }

    const projs = container.querySelector('#active-projects')
    if (projs) {
      if (projects.status === 'fulfilled') {
        projs.innerHTML = renderActiveProjects(
          projects.value.filter((p) => p.valid && p.status === 'active'),
        )
      } else {
        console.error('[dashboard] projects failed:', projects.reason)
        projs.innerHTML = `<div class="empty-state small">Could not load projects: ${escapeHtml(String(projects.reason))}</div>`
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
        el.textContent = 'Error loading dashboard data. See console.'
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
    return `<div class="empty-state small">No documents edited yet.</div>`
  }
  return `
    <ul class="session-list">
      ${docs
        .map(
          (d) => `
        <li class="session-item recent-doc-item" data-project="${d.project_uuid}" data-doc="${d.uuid}">
          <div class="session-title">${escapeHtml(d.title)}</div>
          <div class="session-meta">
            ${escapeHtml(d.project_name || '(unknown project)')} · ${d.word_count} words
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
    return `<div class="empty-state small">No active projects. Click "New project" to get started.</div>`
  }
  return `
    <div class="project-list">
      ${projects
        .map(
          (p) => `
        <div class="project-card-wrapper" data-uuid="${p.uuid}">
          <button class="card project-card" data-uuid="${p.uuid}">
            <h3>${escapeHtml(p.name || '(invalid)')}</h3>
            <div class="meta">${p.type} · ${p.status}</div>
          </button>
          <button type="button" class="project-menu-btn" data-menu-uuid="${p.uuid}" title="More options">⋯</button>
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
    { value: 'narrative', label: 'Narrative' },
    { value: 'poetry', label: 'Poetry' },
    { value: 'essay', label: 'Essay' },
    { value: 'academic', label: 'Academic' },
    { value: 'personal', label: 'Personal' },
    { value: 'custom', label: 'Custom' },
  ]

  const body = `
    <div class="form-field">
      <label>Name</label>
      <input type="text" id="np-name" class="settings-input" placeholder="My Novel" autofocus>
    </div>
    <div class="form-field">
      <label>Type</label>
      <select id="np-type" class="settings-select">
        ${types.map((t) => `<option value="${t.value}">${t.label}</option>`).join('')}
      </select>
    </div>
    <div class="form-field">
      <label>Template (optional)</label>
      <select id="np-template" class="settings-select">
        <option value="">— None —</option>
        ${templates
          .map(
            (t) =>
              `<option value="${t.id}" data-type="${t.project_type}">${t.name} (${t.project_type})</option>`,
          )
          .join('')}
      </select>
    </div>
    <div class="form-field">
      <label>Description (optional)</label>
      <input type="text" id="np-description" class="settings-input">
    </div>
  `

  const modal = openModal({
    title: 'New project',
    body,
    width: 640,
    actions: [
      { label: 'Cancel', primary: false, onClick: ({ close }) => close() },
      {
        label: 'Create',
        primary: true,
        onClick: async ({ close }) => {
          const name = modal.element.querySelector('#np-name').value.trim()
          const type = modal.element.querySelector('#np-type').value
          const template = modal.element.querySelector('#np-template').value || null
          const description = modal.element.querySelector('#np-description').value

          if (!name) {
            window.alert('Name is required.')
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
            window.alert('Could not create project: ' + (err.data?.detail || err.message))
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

function openProjectMenu(container, projectUuid) {
  const existing = document.querySelector('.project-menu-popover')
  if (existing) existing.remove()

  const btn = document.querySelector(`.project-menu-btn[data-menu-uuid="${projectUuid}"]`)
  if (!btn) return

  const popover = document.createElement('div')
  popover.className = 'project-menu-popover'
  popover.innerHTML = `
    <button type="button" class="project-menu-item" data-action="export-pdf">Export as PDF</button>
    <button type="button" class="project-menu-item" data-action="trash">Move to Trash</button>
    <button type="button" class="project-menu-item" data-action="detach">Detach from Writecraft</button>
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

  popover.querySelector('[data-action="export-pdf"]').addEventListener('click', () => {
    close()
    exportProjectAsPdf(projectUuid)
  })

  popover.querySelector('[data-action="trash"]').addEventListener('click', () => {
    close()
    confirmTrash(container, projectUuid)
  })
  popover.querySelector('[data-action="detach"]').addEventListener('click', () => {
    close()
    confirmDetach(container, projectUuid)
  })
}

function confirmTrash(container, projectUuid) {
  openModal({
    title: 'Move to Trash?',
    body: `<p class="modal-text">The project will be moved to the trash. You can restore it later from the Trash view.</p>`,
    actions: [
      { label: 'Cancel', primary: false, onClick: ({ close }) => close() },
      {
        label: 'Move to Trash',
        primary: true,
        onClick: async ({ close }) => {
          try {
            await api.trashProject(projectUuid)
            close()
            await refresh(container)
          } catch (err) {
            window.alert('Could not move to trash: ' + (err.data?.detail || err.message))
          }
        },
      },
    ],
  })
}

function confirmDetach(container, projectUuid) {
  openModal({
    title: 'Detach from Writecraft?',
    body: `<p class="modal-text">The project files will stay on disk, but Writecraft will stop managing them. You can re-attach later by moving the folder back.</p>`,
    actions: [
      { label: 'Cancel', primary: false, onClick: ({ close }) => close() },
      {
        label: 'Detach',
        primary: true,
        onClick: async ({ close }) => {
          try {
            await api.detachProject(projectUuid)
            close()
            await refresh(container)
          } catch (err) {
            window.alert('Could not detach: ' + (err.data?.detail || err.message))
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
      window.alert('This project has no documents.')
      return
    }

    // Fetch each document's content.
    const documents = []
    for (const d of docs) {
      try {
        const full = await api.getDocument(projectUuid, d.uuid)
        documents.push({ title: full.title, content: full.content })
      } catch (err) {
        console.warn(`Could not load document ${d.uuid}:`, err)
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