import { api } from '../../api/client.js'
import { openModal } from '../../components/Modal.js'
import { t } from '../../i18n/index.js'

export async function renderTimelineTab(container, { projectUuid }) {
  if (!projectUuid) {
    container.innerHTML = `<div class="empty-state small">${t('timeline.selectProject')}</div>`
    return
  }

  container.innerHTML = `
    <div class="toolkit-tab-header">
      <button type="button" class="btn btn-primary" id="new-event-btn">${t('timeline.newButton')}</button>
    </div>
    <div id="timeline-list"><div class="empty-state small">${t('timeline.loading')}</div></div>
  `

  container.querySelector('#new-event-btn').addEventListener('click', () => {
    openEventModal(projectUuid, null, () => refresh(container, projectUuid))
  })

  await refresh(container, projectUuid)
}

async function refresh(container, projectUuid) {
  const list = container.querySelector('#timeline-list')
  try {
    const events = await api.listTimeline(projectUuid)
    if (!events || events.length === 0) {
      list.innerHTML = `<div class="empty-state small">${t('timeline.empty')}</div>`
      return
    }

    list.innerHTML = `
      <div class="timeline-list">
        ${events
          .map(
            (e) => `
          <div class="timeline-event">
            <div class="timeline-marker"></div>
            <div class="timeline-content">
              <div class="timeline-when">${escapeHtml(e.when_text || t('timeline.noTime'))}</div>
              <h3 class="timeline-title">${escapeHtml(e.title)}</h3>
              ${e.description ? `<p class="timeline-desc">${escapeHtml(e.description)}</p>` : ''}
              <div class="timeline-actions">
                <button type="button" class="btn btn-ghost btn-sm" data-edit="${e.id}">${t('timeline.edit')}</button>
                <button type="button" class="btn btn-ghost btn-sm" data-delete="${e.id}" style="color:var(--danger);">${t('timeline.delete')}</button>
              </div>
            </div>
          </div>
        `,
          )
          .join('')}
      </div>
    `

    list.querySelectorAll('[data-edit]').forEach((b) => {
      b.addEventListener('click', () => {
        const ev = events.find((x) => x.id === b.dataset.edit)
        if (ev) openEventModal(projectUuid, ev, () => refresh(container, projectUuid))
      })
    })
    list.querySelectorAll('[data-delete]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (!window.confirm(t('timeline.deleteConfirm'))) return
        try {
          await api.deleteTimelineEvent(projectUuid, b.dataset.delete)
          await refresh(container, projectUuid)
        } catch (err) {
          window.alert(t('timeline.deleteError', { detail: errorMessage(err) }))
        }
      })
    })
  } catch (err) {
    list.innerHTML = `<div class="empty-state small">${t('timeline.error', { detail: escapeHtml(String(err)) })}</div>`
  }
}

function openEventModal(projectUuid, event, onSaved) {
  const isEdit = !!event
  const body = `
    <div class="form-field">
      <label>${t('timeline.field.title')}</label>
      <input type="text" id="ev-title" class="settings-input" value="${isEdit ? escapeAttr(event.title) : ''}" autofocus>
    </div>
    <div class="form-field">
      <label>${t('timeline.field.when')}</label>
      <input type="text" id="ev-when" class="settings-input" value="${isEdit ? escapeAttr(event.when_text || '') : ''}" placeholder="${t('timeline.field.whenPlaceholder')}">
    </div>
    <div class="form-field">
      <label>${t('timeline.field.order')}</label>
      <input type="number" id="ev-order" class="settings-input" value="${isEdit ? event.order_index : 0}">
    </div>
    <div class="form-field">
      <label>${t('timeline.field.description')}</label>
      <textarea id="ev-desc" class="settings-input" rows="4">${isEdit ? escapeHtml(event.description || '') : ''}</textarea>
    </div>
  `

  const modal = openModal({
    title: isEdit ? t('timeline.modal.editTitle') : t('timeline.modal.newTitle'),
    body,
    width: 640,
    actions: [
      { label: t('common.cancel'), primary: false, onClick: ({ close }) => close() },
      {
        label: isEdit ? t('common.save') : t('common.create'),
        primary: true,
        onClick: async ({ close }) => {
          const title = modal.element.querySelector('#ev-title').value.trim()
          if (!title) {
            window.alert(t('timeline.titleRequired'))
            return
          }
          const payload = {
            title,
            when_text: modal.element.querySelector('#ev-when').value || null,
            description: modal.element.querySelector('#ev-desc').value,
            order_index: Number(modal.element.querySelector('#ev-order').value) || 0,
          }
          try {
            if (isEdit) {
              await api.updateTimelineEvent(projectUuid, event.id, payload)
            } else {
              await api.createTimelineEvent(projectUuid, payload)
            }
            close()
            onSaved()
          } catch (err) {
            window.alert(t('timeline.saveError', { detail: errorMessage(err) }))
          }
        },
      },
    ],
  })

  modal.element.querySelector('#ev-title').focus()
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