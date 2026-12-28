import { api } from '../../api/client.js'
import { openModal } from '../../components/Modal.js'
import { t } from '../../i18n/index.js'

const KINDS = [
  { value: 'family', label: () => t('relationships.kind.family'), color: '#5e6b7f' },
  { value: 'friend', label: () => t('relationships.kind.friend'), color: '#4f7a4a' },
  { value: 'enemy', label: () => t('relationships.kind.enemy'), color: '#a8443a' },
  { value: 'romantic', label: () => t('relationships.kind.romantic'), color: '#7f5e7a' },
  { value: 'mentor', label: () => t('relationships.kind.mentor'), color: '#9a6b2f' },
  { value: 'rival', label: () => t('relationships.kind.rival'), color: '#b5654a' },
  { value: 'other', label: () => t('relationships.kind.other'), color: '#77736b' },
]

const KIND_LABELS = {
  family: () => t('relationships.kind.family'),
  friend: () => t('relationships.kind.friend'),
  enemy: () => t('relationships.kind.enemy'),
  romantic: () => t('relationships.kind.romantic'),
  mentor: () => t('relationships.kind.mentor'),
  rival: () => t('relationships.kind.rival'),
  other: () => t('relationships.kind.other'),
}
const KIND_COLORS = Object.fromEntries(KINDS.map((k) => [k.value, k.color]))

export async function renderRelationshipsTab(container, { projectUuid }) {
  if (!projectUuid) {
    container.innerHTML = `<div class="empty-state small">${t('relationships.selectProject')}</div>`
    return
  }

  container.innerHTML = `
    <div class="toolkit-tab-header">
      <button type="button" class="btn btn-primary" id="new-relationship-btn">${t('relationships.newButton')}</button>
      <button type="button" class="btn btn-secondary" id="expand-map-btn" title="${t('relationships.expandMap')}">⛶ ${t('relationships.expandMap')}</button>
    </div>
    <div class="relationships-layout">
      <div class="relationships-list" id="relationships-list"><div class="empty-state small">${t('relationships.loading')}</div></div>
      <div class="relationships-map" id="relationships-map"></div>
    </div>
  `

  container.querySelector('#new-relationship-btn').addEventListener('click', async () => {
    const [characters, relationships] = await Promise.all([
      api.listCharacters(projectUuid),
      api.listRelationships(projectUuid),
    ])
    if (characters.length < 2) {
      window.alert(t('relationships.noCharactersAlert'))
      return
    }
    openRelationshipModal(projectUuid, characters, null, () => refresh(container, projectUuid))
  })

  container.querySelector('#expand-map-btn').addEventListener('click', async () => {
    const [characters, relationships] = await Promise.all([
        api.listCharacters(projectUuid),
        api.listRelationships(projectUuid),
    ])
    openExpandedMapModal(characters, relationships)
    })

  await refresh(container, projectUuid)
}

async function refresh(container, projectUuid) {
  const list = container.querySelector('#relationships-list')
  const map = container.querySelector('#relationships-map')

  try {
    const [characters, relationships] = await Promise.all([
      api.listCharacters(projectUuid),
      api.listRelationships(projectUuid),
    ])
    const charsById = Object.fromEntries(characters.map((c) => [c.id, c]))

    if (relationships.length === 0) {
      list.innerHTML = `<div class="empty-state small">${t('relationships.empty')}</div>`
      map.innerHTML = `<div class="empty-state small">${t('relationships.mapEmpty')}</div>`
      return
    }

    list.innerHTML = relationships
      .map((r) => {
        const from = charsById[r.from_character_id]?.name || '?'
        const to = charsById[r.to_character_id]?.name || '?'
        const arrow = r.bidirectional ? '↔' : '→'
        return `
        <div class="relationship-row">
          <div class="relationship-names">
            <strong>${escapeHtml(from)}</strong>
            <span class="relationship-arrow">${arrow}</span>
            <strong>${escapeHtml(to)}</strong>
          </div>
          <span class="relationship-kind" style="color:${KIND_COLORS[r.kind] || '#77736b'}">${KIND_LABELS[r.kind]?.() || r.kind}</span>
          ${r.description ? `<div class="relationship-desc">${escapeHtml(r.description)}</div>` : ''}
          <div class="relationship-actions">
            <button type="button" class="btn btn-ghost btn-sm" data-delete="${r.id}" style="color:var(--danger);">${t('relationships.delete')}</button>
          </div>
        </div>
      `
      })
      .join('')

    list.querySelectorAll('[data-delete]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!window.confirm(t('relationships.deleteConfirm'))) return
        try {
          await api.deleteRelationship(projectUuid, btn.dataset.delete)
          await refresh(container, projectUuid)
        } catch (err) {
          window.alert(t('relationships.deleteError', { detail: errorMessage(err) }))
        }
      })
    })

    map.innerHTML = renderMapSvg(characters, relationships)
  } catch (err) {
    list.innerHTML = `<div class="empty-state small">${t('relationships.error', { detail: escapeHtml(String(err)) })}</div>`
    map.innerHTML = ''
  }
}

function renderMapSvg(characters, relationships) {
  if (characters.length === 0) {
    return `<div class="empty-state small">No characters to map.</div>`
  }

  const width = 600
  const height = 500
  const cx = width / 2
  const cy = height / 2
  const radius = Math.min(width, height) / 2 - 60
  const nodeRadius = 26

  const positions = {}
  characters.forEach((c, i) => {
    const angle = (2 * Math.PI * i) / characters.length - Math.PI / 2
    positions[c.id] = {
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle),
    }
  })

  // Arrow markers, one per relationship color.
  const colors = [...new Set(relationships.map((r) => KIND_COLORS[r.kind] || '#77736b'))]
  const markers = colors
    .map((color, i) => {
      const id = `arrow-${i}`
      return `
        <marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5"
                markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="${color}"/>
        </marker>
      `
    })
    .join('')

  // Build a color -> marker id map.
  const markerByColor = Object.fromEntries(
    colors.map((c, i) => [c, `arrow-${i}`]),
  )

  const edges = relationships
    .map((r) => {
      const from = positions[r.from_character_id]
      const to = positions[r.to_character_id]
      if (!from || !to) return ''

      const color = KIND_COLORS[r.kind] || '#77736b'
      const dx = to.x - from.x
      const dy = to.y - from.y
      const len = Math.sqrt(dx * dx + dy * dy) || 1

      // Shorten both ends so the line goes from the edge of one circle to the
      // edge of the other.
      const x1 = from.x + (dx / len) * nodeRadius
      const y1 = from.y + (dy / len) * nodeRadius
      const x2 = to.x - (dx / len) * nodeRadius
      const y2 = to.y - (dy / len) * nodeRadius

      const isBidirectional = r.bidirectional === 1
      const dash = isBidirectional ? '' : 'stroke-dasharray="0"'
      const markerEnd = isBidirectional ? '' : `marker-end="url(#${markerByColor[color]})"`

      // Label at the midpoint of the shortened line.
      const labelX = (x1 + x2) / 2
      const labelY = (y1 + y2) / 2 - 4

      return `
        <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"
              stroke="${color}" stroke-width="2" ${dash} ${markerEnd} opacity="0.85"/>
        <text x="${labelX}" y="${labelY}"
              font-size="10" fill="${color}" text-anchor="middle"
              paint-order="stroke" stroke="var(--surface)" stroke-width="3">
          ${KIND_LABELS[r.kind]?.() || r.kind}
        </text>
      `
    })
    .join('')

  const nodes = characters
    .map((c) => {
      const p = positions[c.id]
      return `
        <circle cx="${p.x}" cy="${p.y}" r="${nodeRadius}" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>
        <text x="${p.x}" y="${p.y + 4}" font-size="11" fill="var(--text)" text-anchor="middle">
          ${escapeHtml(truncate(c.name, 10))}
        </text>
      `
    })
    .join('')

  return `
    <svg viewBox="0 0 ${width} ${height}" class="relationships-svg" id="relationships-svg">
      <defs>${markers}</defs>
      ${edges}
      ${nodes}
    </svg>
  `
}

function openRelationshipModal(projectUuid, characters, relationship, onSaved) {
  const charOptions = characters
    .map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`)
    .join('')

  const body = `
    <div class="form-field">
      <label>${t('relationships.field.from')}</label>
      <select id="rel-from" class="settings-select">${charOptions}</select>
    </div>
    <div class="form-field">
      <label>${t('relationships.field.to')}</label>
      <select id="rel-to" class="settings-select">${charOptions}</select>
    </div>
    <div class="form-field">
      <label>${t('relationships.field.kind')}</label>
      <select id="rel-kind" class="settings-select">
        ${KINDS.map((k) => `<option value="${k.value}">${k.label()}</option>`).join('')}
      </select>
    </div>
    <div class="form-field">
      <label>${t('relationships.field.description')}</label>
      <textarea id="rel-desc" class="settings-input" rows="2"></textarea>
    </div>
    <div class="form-field">
      <label class="settings-toggle">
        <input type="checkbox" id="rel-bidir">
        <span>${t('relationships.field.bidirectional')}</span>
      </label>
    </div>
  `

  const modal = openModal({
    title: t('relationships.modal.newTitle'),
    body,
    actions: [
      { label: t('common.cancel'), primary: false, onClick: ({ close }) => close() },
      {
        label: t('common.create'),
        primary: true,
        onClick: async ({ close }) => {
          const from = modal.element.querySelector('#rel-from').value
          const to = modal.element.querySelector('#rel-to').value
          const kind = modal.element.querySelector('#rel-kind').value
          const description = modal.element.querySelector('#rel-desc').value
          const bidirectional = modal.element.querySelector('#rel-bidir').checked

          if (from === to) {
            window.alert(t('relationships.sameCharacter'))
            return
          }
          try {
            await api.createRelationship(projectUuid, {
              from_character_id: from,
              to_character_id: to,
              kind,
              description,
              bidirectional,
            })
            close()
            onSaved()
          } catch (err) {
            window.alert(t('relationships.createError', { detail: errorMessage(err) }))
          }
        },
      },
    ],
  })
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

function openExpandedMapModal(characters, relationships) {
  const overlay = document.createElement('div')
  overlay.className = 'modal-overlay'

  const svgHtml = renderMapSvg(characters, relationships)

  overlay.innerHTML = `
    <div class="expanded-map-modal" role="dialog" aria-modal="true">
      <div class="expanded-map-header">
        <h2>${t('relationships.map.title')}</h2>
        <button type="button" class="btn btn-ghost btn-sm" id="close-expanded-map">✕ ${t('relationships.map.close')}</button>
      </div>
      <div class="expanded-map-body">
        ${svgHtml}
      </div>
    </div>
  `

  document.body.appendChild(overlay)

  function close() {
    overlay.remove()
    document.removeEventListener('keydown', onKey)
  }
  function onKey(e) {
    if (e.key === 'Escape') close()
  }
  document.addEventListener('keydown', onKey)

  overlay.querySelector('#close-expanded-map').addEventListener('click', close)
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close()
  })
}