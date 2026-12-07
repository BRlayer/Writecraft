/**
 * Toolbar for the Tiptap editor. Buttons map to Tiptap commands.
 * Each button shows an active state based on the current selection.
 */

const ICONS = {
  bold: `<svg class="icon" viewBox="0 0 24 24"><path d="M6 4h8a4 4 0 0 1 0 8H6zM6 12h9a4 4 0 0 1 0 8H6z"/></svg>`,
  italic: `<svg class="icon" viewBox="0 0 24 24"><line x1="19" y1="4" x2="10" y2="4"/><line x1="14" y1="20" x2="5" y2="20"/><line x1="15" y1="4" x2="9" y2="20"/></svg>`,
  strike: `<svg class="icon" viewBox="0 0 24 24"><path d="M16 4H9a3 3 0 0 0-2.83 4M14 20H6M4 12h16"/></svg>`,
  h1: `<svg class="icon" viewBox="0 0 24 24"><path d="M4 6v12M14 6v12M4 12h10M17 18l3-12v12"/></svg>`,
  h2: `<svg class="icon" viewBox="0 0 24 24"><path d="M4 6v12M12 6v12M4 12h8M15 18h4a2 2 0 1 0 0-4l-4-3v7"/></svg>`,
  h3: `<svg class="icon" viewBox="0 0 24 24"><path d="M4 6v12M12 6v12M4 12h8M15 9a2 2 0 1 1 4 0c0 1.5-1 2-2 3a2 2 0 1 1 4 0"/></svg>`,
  bulletList: `<svg class="icon" viewBox="0 0 24 24"><circle cx="6" cy="6" r="1"/><circle cx="6" cy="12" r="1"/><circle cx="6" cy="18" r="1"/><line x1="10" y1="6" x2="20" y2="6"/><line x1="10" y1="12" x2="20" y2="12"/><line x1="10" y1="18" x2="20" y2="18"/></svg>`,
  orderedList: `<svg class="icon" viewBox="0 0 24 24"><path d="M4 4h2v4M4 8h4M4 12h3l-2 2h2M4 16h3l-2 2h2M10 6h10M10 12h10M10 18h10"/></svg>`,
  blockquote: `<svg class="icon" viewBox="0 0 24 24"><path d="M6 6h4v4c0 2-1 3-3 3M14 6h4v4c0 2-1 3-3 3"/></svg>`,
  hr: `<svg class="icon" viewBox="0 0 24 24"><line x1="4" y1="12" x2="20" y2="12"/></svg>`,
  link: `<svg class="icon" viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
  code: `<svg class="icon" viewBox="0 0 24 24"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
  codeBlock: `<svg class="icon" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 9l-2 3 2 3M15 9l2 3-2 3"/></svg>`,
  alignLeft: `<svg class="icon" viewBox="0 0 24 24"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="10" x2="14" y2="10"/><line x1="4" y1="14" x2="20" y2="14"/><line x1="4" y1="18" x2="14" y2="18"/></svg>`,
  alignCenter: `<svg class="icon" viewBox="0 0 24 24"><line x1="4" y1="6" x2="20" y2="6"/><line x1="7" y1="10" x2="17" y2="10"/><line x1="4" y1="14" x2="20" y2="14"/><line x1="7" y1="18" x2="17" y2="18"/></svg>`,
  alignRight: `<svg class="icon" viewBox="0 0 24 24"><line x1="4" y1="6" x2="20" y2="6"/><line x1="10" y1="10" x2="20" y2="10"/><line x1="4" y1="14" x2="20" y2="14"/><line x1="10" y1="18" x2="20" y2="18"/></svg>`,
  alignJustify: `<svg class="icon" viewBox="0 0 24 24"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="10" x2="20" y2="10"/><line x1="4" y1="14" x2="20" y2="14"/><line x1="4" y1="18" x2="20" y2="18"/></svg>`,
}

const BUTTONS = [
  { key: 'bold', label: 'Bold', shortcut: 'Ctrl+B', icon: ICONS.bold,
    command: (e) => e.chain().focus().toggleBold().run(),
    isActive: (e) => e.isActive('bold') },
  { key: 'italic', label: 'Italic', shortcut: 'Ctrl+I', icon: ICONS.italic,
    command: (e) => e.chain().focus().toggleItalic().run(),
    isActive: (e) => e.isActive('italic') },
  { key: 'strike', label: 'Strikethrough', shortcut: 'Ctrl+Shift+S', icon: ICONS.strike,
    command: (e) => e.chain().focus().toggleStrike().run(),
    isActive: (e) => e.isActive('strike') },
  { divider: true },
  { key: 'h1', label: 'Heading 1', icon: ICONS.h1,
    command: (e) => e.chain().focus().toggleHeading({ level: 1 }).run(),
    isActive: (e) => e.isActive('heading', { level: 1 }) },
  { key: 'h2', label: 'Heading 2', icon: ICONS.h2,
    command: (e) => e.chain().focus().toggleHeading({ level: 2 }).run(),
    isActive: (e) => e.isActive('heading', { level: 2 }) },
  { key: 'h3', label: 'Heading 3', icon: ICONS.h3,
    command: (e) => e.chain().focus().toggleHeading({ level: 3 }).run(),
    isActive: (e) => e.isActive('heading', { level: 3 }) },
  { divider: true },
  { key: 'bulletList', label: 'Bullet list', icon: ICONS.bulletList,
    command: (e) => e.chain().focus().toggleBulletList().run(),
    isActive: (e) => e.isActive('bulletList') },
  { key: 'orderedList', label: 'Ordered list', icon: ICONS.orderedList,
    command: (e) => e.chain().focus().toggleOrderedList().run(),
    isActive: (e) => e.isActive('orderedList') },
  { key: 'blockquote', label: 'Quote', icon: ICONS.blockquote,
    command: (e) => e.chain().focus().toggleBlockquote().run(),
    isActive: (e) => e.isActive('blockquote') },
  { divider: true },
  { key: 'link', label: 'Link', shortcut: 'Ctrl+K', icon: ICONS.link,
    command: (e) => {
      const previousUrl = e.getAttributes('link').href || ''
      const url = window.prompt('Link URL', previousUrl)
      if (url === null) return
      if (url === '') {
        e.chain().focus().extendMarkRange('link').unsetLink().run()
        return
      }
      e.chain().focus().extendMarkRange('link').setLink({ href: url }).run()
    },
    isActive: (e) => e.isActive('link') },
  { key: 'code', label: 'Inline code', icon: ICONS.code,
    command: (e) => e.chain().focus().toggleCode().run(),
    isActive: (e) => e.isActive('code') },
  { key: 'codeBlock', label: 'Code block', icon: ICONS.codeBlock,
    command: (e) => e.chain().focus().toggleCodeBlock().run(),
    isActive: (e) => e.isActive('codeBlock') },
  { key: 'hr', label: 'Horizontal rule', icon: ICONS.hr,
    command: (e) => e.chain().focus().setHorizontalRule().run(),
    isActive: () => false },
  { divider: true },
  { key: 'alignLeft', label: 'Align left', shortcut: 'Ctrl+Shift+L', icon: ICONS.alignLeft,
    command: (e) => e.chain().focus().setTextAlign('left').run(),
    isActive: (e) => e.isActive({ textAlign: 'left' }) },
  { key: 'alignCenter', label: 'Align center', shortcut: 'Ctrl+Shift+E', icon: ICONS.alignCenter,
    command: (e) => e.chain().focus().setTextAlign('center').run(),
    isActive: (e) => e.isActive({ textAlign: 'center' }) },
  { key: 'alignRight', label: 'Align right', shortcut: 'Ctrl+Shift+R', icon: ICONS.alignRight,
    command: (e) => e.chain().focus().setTextAlign('right').run(),
    isActive: (e) => e.isActive({ textAlign: 'right' }) },
  { key: 'alignJustify', label: 'Justify', shortcut: 'Ctrl+Shift+J', icon: ICONS.alignJustify,
    command: (e) => e.chain().focus().setTextAlign('justify').run(),
    isActive: (e) => e.isActive({ textAlign: 'justify' }) },
  { divider: true },
    
]

/**
 * Mount the toolbar into `container`. `getEditor` returns the current editor
 * (or null). Buttons update their active state after every selection change.
 */
export function renderToolbar(container, getEditor) {
  container.innerHTML = `
    <div class="toolbar" role="toolbar" aria-label="Formatting">
      ${BUTTONS.map((b, i) => {
        if (b.divider) return `<div class="toolbar-divider"></div>`
        return `
          <button type="button" class="toolbar-btn" data-key="${b.key}"
                  title="${b.label}${b.shortcut ? ` (${b.shortcut})` : ''}"
                  aria-label="${b.label}">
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

  // Update active states.
  function updateStates() {
    const editor = getEditor()
    if (!editor) return
    buttons.forEach((btn) => {
      const def = BUTTONS.find((b) => b.key === btn.dataset.key)
      if (!def?.isActive) return
      btn.classList.toggle('active', def.isActive(editor))
    })
  }

  return { updateStates }
}