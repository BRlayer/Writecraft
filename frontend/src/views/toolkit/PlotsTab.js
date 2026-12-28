import { api } from '../../api/client.js'
import { openModal } from '../../components/Modal.js'
import { t } from '../../i18n/index.js'

const STATUSES = [
  { value: 'planned', label: () => t('plots.status.planned') },
  { value: 'in_progress', label: () => t('plots.status.in_progress') },
  { value: 'done', label: () => t('plots.status.done') },
]

const STATUS_LABELS = {
  planned: () => t('plots.status.planned'),
  in_progress: () => t('plots.status.in_progress'),
  done: () => t('plots.status.done'),
}

export async function renderPlotsTab(container, { projectUuid }) {
  if (!projectUuid) {
    container.innerHTML = `<div class="empty-state small">${t('plots.selectProject')}</div>`
    return
  }

  container.innerHTML = `
    <div class="toolkit-tab-header">
      <button type="button" class="btn btn-primary" id="new-plot-btn">${t('plots.newButton')}</button>
    </div>
    <div id="plots-list"><div class="empty-state small">${t('plots.loading')}</div></div>
  `

  container.querySelector('#new-plot-btn').addEventListener('click', () => {
    openPlotModal(projectUuid, null, () => refresh(container, projectUuid))
  })

  await refresh(container, projectUuid)
}

async function refresh(container, projectUuid) {
  const list = container.querySelector('#plots-list')
  try {
    const plots = await api.listPlots(projectUuid)
    if (!plots || plots.length === 0) {
      list.innerHTML = `<div class="empty-state small">${t('plots.empty')}</div>`
      return
    }

    list.innerHTML = `
      <div class="plots-grid">
        ${plots
          .map(
            (p) => `
          <div class="plot-card">
            <div class="plot-card-header">
              <span class="plot-status plot-status-${p.status}">${STATUS_LABELS[p.status]?.() || p.status}</span>
            </div>
            <h3 class="plot-title">${escapeHtml(p.title)}</h3>
            ${p.description ? `<p class="plot-desc">${escapeHtml(truncate(p.description, 200))}</p>` : ''}
            <div class="plot-actions">
              <button type="button" class="btn btn-ghost btn-sm" data-edit="${p.id}">${t('plots.edit')}</button>
              <button type="button" class="btn btn-ghost btn-sm" data-delete="${p.id}" style="color:var(--danger);">${t('plots.delete')}</button>
            </div>
          </div>
        `,
          )
          .join('')}
      </div>
    `

    list.querySelectorAll('[data-edit]').forEach((b) => {
      b.addEventListener('click', () => {
        const plot = plots.find((x) => x.id === b.dataset.edit)
        if (plot) openPlotModal(projectUuid, plot, () => refresh(container, projectUuid))
      })
    })
    list.querySelectorAll('[data-delete]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (!window.confirm(t('plots.deleteConfirm'))) return
        try {
          await api.deletePlot(projectUuid, b.dataset.delete)
          await refresh(container, projectUuid)
        } catch (err) {
          window.alert(t('plots.deleteError', { detail: errorMessage(err) }))
        }
      })
    })
  } catch (err) {
    list.innerHTML = `<div class="empty-state small">${t('plots.error', { detail: escapeHtml(String(err)) })}</div>`
  }
}

function openPlotModal(projectUuid, plot, onSaved) {
  const isEdit = !!plot
  const statusOptions = STATUSES.map(
    (s) => `<option value="${s.value}" ${isEdit && plot.status === s.value ? 'selected' : ''}>${s.label()}</option>`
  ).join('')

  const body = `
    <div class="form-field">
      <label>${t('plots.field.title')}</label>
      <input type="text" id="plot-title" class="settings-input" value="${isEdit ? escapeAttr(plot.title) : ''}" autofocus>
    </div>
    <div class="form-field">
      <label>${t('plots.field.status')}</label>
      <select id="plot-status" class="settings-select">${statusOptions}</select>
    </div>
    <div class="form-field">
      <label>${t('plots.field.order')}</label>
      <input type="number" id="plot-order" class="settings-input" value="${isEdit ? plot.order_index : 0}">
    </div>
    <div class="form-field">
      <label>${t('plots.field.description')}</label>
      <textarea id="plot-desc" class="settings-input" rows="4">${isEdit ? escapeHtml(plot.description || '') : ''}</textarea>
    </div>
  `

  const modal = openModal({
    title: isEdit ? t('plots.modal.editTitle') : t('plots.modal.newTitle'),
    body,
    width: 640,
    actions: [
      { label: t('common.cancel'), primary: false, onClick: ({ close }) => close() },
      {
        label: isEdit ? t('common.save') : t('common.create'),
        primary: true,
        onClick: async ({ close }) => {
          const title = modal.element.querySelector('#plot-title').value.trim()
          if (!title) {
            window.alert(t('plots.titleRequired'))
            return
          }
          const payload = {
            title,
            status: modal.element.querySelector('#plot-status').value,
            description: modal.element.querySelector('#plot-desc').value,
            order_index: Number(modal.element.querySelector('#plot-order').value) || 0,
          }
          try {
            if (isEdit) await api.updatePlot(projectUuid, plot.id, payload)
            else await api.createPlot(projectUuid, payload)
            close()
            onSaved()
          } catch (err) {
            window.alert(t('plots.saveError', { detail: errorMessage(err) }))
          }
        },
      },
    ],
  })

  modal.element.querySelector('#plot-title').focus()
}

function truncate(s, n) {
  return s.length > n ? s.slice(0, n - 1) + '…' : s
}

function errorMessage(err) {
  const d = err?.data?.detail
  if (typeof d === 'string') return d
  if (Array.isArray(d)) return d.map((e) => e.msg || JSON.stringify(e)).join('; ')
  if (d && typeof d === 'object') return JSON.stringify(d)
  return err?.message || String(err)
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function escapeAttr(s) {
  return String(s).replace(/"/g, '&quot;')
}