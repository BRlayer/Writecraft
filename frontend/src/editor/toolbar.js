import { t } from '../i18n/index.js'

const ICONS = {
  paragraph: `<svg class="icon" viewBox="0 0 24 24"><path d="M13 4v16M17 4v16M9 4H4v4a4 4 0 0 0 4 4h1"/></svg>`,
  bold: `<svg class="icon" viewBox="0 0 24 24"><path d="M6 4h8a4 4 0 0 1 0 8H6zM6 12h9a4 4 0 0 1 0 8H6z"/></svg>`,
  italic: `<svg class="icon" viewBox="0 0 24 24"><line x1="19" y1="4" x2="10" y2="4"/><line x1="14" y1="20" x2="5" y2="20"/><line x1="15" y1="4" x2="9" y2="20"/></svg>`,
  strike: `<svg class="icon" viewBox="0 0 24 24"><path d="M16 4H9a3 3 0 0 0-2.83 4M14 20H6M4 12h16"/></svg>`,
  h1: `<svg class="icon" viewBox="0 0 24 24"><path d="M4 6v12M14 6v12M4 12h10M17 18l3-12v12"/></svg>`,
  h2: `<svg class="icon" viewBox="0 0 24 24"><path d="M4 6v12M12 6v12M4 12h8M15 18h4a2 2 0 1 0 0-4l-4-3v7"/></svg>`,
  h3: `<svg class="icon" viewBox="0 0 24 24"><path d="M4 6v12M12 6v12M4 12h8M15 9a2 2 0 1 1 4 0c0 1.5-1 2-2 3a2 2 0 1 1 4 0"/></svg>`,
  alignLeft: `<svg class="icon" viewBox="0 0 24 24"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="10" x2="14" y2="10"/><line x1="4" y1="14" x2="20" y2="14"/><line x1="4" y1="18" x2="14" y2="18"/></svg>`,
  alignCenter: `<svg class="icon" viewBox="0 0 24 24"><line x1="4" y1="6" x2="20" y2="6"/><line x1="7" y1="10" x2="17" y2="10"/><line x1="4" y1="14" x2="20" y2="14"/><line x1="7" y1="18" x2="17" y2="18"/></svg>`,
  alignRight: `<svg class="icon" viewBox="0 0 24 24"><line x1="4" y1="6" x2="20" y2="6"/><line x1="10" y1="10" x2="20" y2="10"/><line x1="4" y1="14" x2="20" y2="14"/><line x1="10" y1="18" x2="20" y2="18"/></svg>`,
  alignJustify: `<svg class="icon" viewBox="0 0 24 24"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="10" x2="20" y2="10"/><line x1="4" y1="14" x2="20" y2="14"/><line x1="4" y1="18" x2="20" y2="18"/></svg>`,
  bulletList: `<svg class="icon" viewBox="0 0 24 24"><circle cx="6" cy="6" r="1"/><circle cx="6" cy="12" r="1"/><circle cx="6" cy="18" r="1"/><line x1="10" y1="6" x2="20" y2="6"/><line x1="10" y1="12" x2="20" y2="12"/><line x1="10" y1="18" x2="20" y2="18"/></svg>`,
  orderedList: `<svg class="icon" viewBox="0 0 24 24"><path d="M4 4h2v4M4 8h4M4 12h3l-2 2h2M4 16h3l-2 2h2M10 6h10M10 12h10M10 18h10"/></svg>`,
  blockquote: `<svg class="icon" viewBox="0 0 24 24"><path d="M6 6h4v4c0 2-1 3-3 3M14 6h4v4c0 2-1 3-3 3"/></svg>`,
  hr: `<svg class="icon" viewBox="0 0 24 24"><line x1="4" y1="12" x2="20" y2="12"/></svg>`,
  link: `<svg class="icon" viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
  code: `<svg class="icon" viewBox="0 0 24 24"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
  codeBlock: `<svg class="icon" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 9l-2 3 2 3M15 9l2 3-2 3"/></svg>`,
}

const BUTTONS = [
  { key: 'paragraph', label: () => t('toolbar.paragraph'), icon: ICONS.paragraph,
    command: (e) => e.chain().focus().setParagraph().run(),
    isActive: (e) => e.isActive('paragraph') },
  { key: 'h1', label: () => t('toolbar.h1'), icon: ICONS.h1,
    command: (e) => e.chain().focus().toggleHeading({ level: 1 }).run(),
    isActive: (e) => e.isActive('heading', { level: 1 }) },
  { key: 'h2', label: () => t('toolbar.h2'), icon: ICONS.h2,
    command: (e) => e.chain().focus().toggleHeading({ level: 2 }).run(),
    isActive: (e) => e.isActive('heading', { level: 2 }) },
  { key: 'h3', label: () => t('toolbar.h3'), icon: ICONS.h3,
    command: (e) => e.chain().focus().toggleHeading({ level: 3 }).run(),
    isActive: (e) => e.isActive('heading', { level: 3 }) },
  { divider: true },
  { key: 'bold', label: () => t('toolbar.bold'), shortcut: 'Ctrl+B', icon: ICONS.bold,
    command: (e) => e.chain().focus().toggleBold().run(),
    isActive: (e) => e.isActive('bold') },
  { key: 'italic', label: () => t('toolbar.italic'), shortcut: 'Ctrl+I', icon: ICONS.italic,
    command: (e) => e.chain().focus().toggleItalic().run(),
    isActive: (e) => e.isActive('italic') },
  { key: 'strike', label: () => t('toolbar.strike'), shortcut: 'Ctrl+Shift+S', icon: ICONS.strike,
    command: (e) => e.chain().focus().toggleStrike().run(),
    isActive: (e) => e.isActive('strike') },
  { divider: true },
  { key: 'alignLeft', label: () => t('toolbar.alignLeft'), icon: ICONS.alignLeft,
    command: (e) => e.chain().focus().setTextAlign('left').run(),
    isActive: (e) => e.isActive({ textAlign: 'left' }) },
  { key: 'alignCenter', label: () => t('toolbar.alignCenter'), icon: ICONS.alignCenter,
    command: (e) => e.chain().focus().setTextAlign('center').run(),
    isActive: (e) => e.isActive({ textAlign: 'center' }) },
  { key: 'alignRight', label: () => t('toolbar.alignRight'), icon: ICONS.alignRight,
    command: (e) => e.chain().focus().setTextAlign('right').run(),
    isActive: (e) => e.isActive({ textAlign: 'right' }) },
  { key: 'alignJustify', label: () => t('toolbar.alignJustify'), icon: ICONS.alignJustify,
    command: (e) => e.chain().focus().setTextAlign('justify').run(),
    isActive: (e) => e.isActive({ textAlign: 'justify' }) },
  { divider: true },
  { key: 'bulletList', label: () => t('toolbar.bulletList'), icon: ICONS.bulletList,
    command: (e) => e.chain().focus().toggleBulletList().run(),
    isActive: (e) => e.isActive('bulletList') },
  { key: 'orderedList', label: () => t('toolbar.orderedList'), icon: ICONS.orderedList,
    command: (e) => e.chain().focus().toggleOrderedList().run(),
    isActive: (e) => e.isActive('orderedList') },
  { key: 'blockquote', label: () => t('toolbar.blockquote'), icon: ICONS.blockquote,
    command: (e) => e.chain().focus().toggleBlockquote().run(),
    isActive: (e) => e.isActive('blockquote') },
  { divider: true },
  { key: 'link', label: () => t('toolbar.link'), shortcut: 'Ctrl+K', icon: ICONS.link,
    command: (e) => {
      const previousUrl = e.getAttributes('link').href || ''
      const url = window.prompt(t('toolbar.linkPrompt'), previousUrl)
      if (url === null) return
      if (url === '') {
        e.chain().focus().extendMarkRange('link').unsetLink().run()
        return
      }
      e.chain().focus().extendMarkRange('link').setLink({ href: url }).run()
    },
    isActive: (e) => e.isActive('link') },
  { key: 'code', label: () => t('toolbar.code'), icon: ICONS.code,
    command: (e) => e.chain().focus().toggleCode().run(),
    isActive: (e) => e.isActive('code') },
  { key: 'codeBlock', label: () => t('toolbar.codeBlock'), icon: ICONS.codeBlock,
    command: (e) => e.chain().focus().toggleCodeBlock().run(),
    isActive: (e) => e.isActive('codeBlock') },
  { key: 'hr', label: () => t('toolbar.hr'), icon: ICONS.hr,
    command: (e) => e.chain().focus().setHorizontalRule().run(),
    isActive: () => false },
]

const DEFAULT_PT = 12
const MIN_PT = 6
const MAX_PT = 72

export function renderToolbar(container, getEditor) {
  container.innerHTML = `
    <div class="toolbar" role="toolbar" aria-label="${t('toolbar.ariaLabel')}">
      <button type="button" class="toolbar-btn" data-key="paragraph"
              title="${t('toolbar.paragraph')}" aria-label="${t('toolbar.paragraph')}">${ICONS.paragraph}</button>
      <button type="button" class="toolbar-btn" data-key="h1"
              title="${t('toolbar.h1')}" aria-label="${t('toolbar.h1')}">${ICONS.h1}</button>
      <button type="button" class="toolbar-btn" data-key="h2"
              title="${t('toolbar.h2')}" aria-label="${t('toolbar.h2')}">${ICONS.h2}</button>
      <button type="button" class="toolbar-btn" data-key="h3"
              title="${t('toolbar.h3')}" aria-label="${t('toolbar.h3')}">${ICONS.h3}</button>
      <div class="toolbar-size-group">
        <input
          type="number"
          class="toolbar-size-input"
          id="toolbar-size-input"
          list="toolbar-size-presets"
          min="${MIN_PT}"
          max="${MAX_PT}"
          step="1"
          value="${DEFAULT_PT}"
          title="${t('toolbar.textSize')}"
          aria-label="${t('toolbar.textSizeAria')}"
        >
        <span class="toolbar-size-unit">pt</span>
        <datalist id="toolbar-size-presets">
          <option value="9"></option>
          <option value="10"></option>
          <option value="11"></option>
          <option value="12"></option>
          <option value="14"></option>
          <option value="18"></option>
          <option value="24"></option>
          <option value="36"></option>
        </datalist>
      </div>
      <div class="toolbar-divider"></div>
      ${BUTTONS.slice(4).map((b) => {
        if (b.divider) return `<div class="toolbar-divider"></div>`
        const label = b.label()
        return `
          <button type="button" class="toolbar-btn" data-key="${b.key}"
                  title="${label}${b.shortcut ? ` (${b.shortcut})` : ''}"
                  aria-label="${label}">
            ${b.icon}
          </button>
        `
      }).join('')}
    </div>
  `

  const buttons = container.querySelectorAll('.toolbar-btn')
  buttons.forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.preventDefault()
      const editor = getEditor()
      if (!editor) return
      const def = BUTTONS.find((b) => b.key === btn.dataset.key)
      if (def?.command) def.command(editor)
    })
  })

  const sizeInput = container.querySelector('#toolbar-size-input')

  function applySize() {
    const editor = getEditor()
    if (!editor || !sizeInput) return
    const n = Number(sizeInput.value)
    if (!Number.isFinite(n) || n < MIN_PT || n > MAX_PT) {
      syncSizeInput()
      return
    }
    const rounded = Math.round(n)
    sizeInput.value = String(rounded)
    if (rounded === DEFAULT_PT) {
      editor.chain().focus().unsetFontSize().run()
    } else {
      editor.chain().focus().setFontSize(`${rounded}pt`).run()
    }
  }

  sizeInput?.addEventListener('change', applySize)
  sizeInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      applySize()
      sizeInput.blur()
    }
  })

  function syncSizeInput() {
    const editor = getEditor()
    if (!editor || !sizeInput) return
    const size = editor.getAttributes('fontSize').size
    if (size) {
      const m = String(size).match(/^(\d+)pt$/)
      if (m) {
        sizeInput.value = m[1]
        return
      }
    }
    sizeInput.value = String(DEFAULT_PT)
  }

  function updateStates() {
    const editor = getEditor()
    if (!editor) return
    buttons.forEach((btn) => {
      const def = BUTTONS.find((b) => b.key === btn.dataset.key)
      if (!def?.isActive) return
      btn.classList.toggle('active', def.isActive(editor))
    })
    syncSizeInput()
  }

  return { updateStates }
}