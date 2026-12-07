import { Mark, mergeAttributes } from '@tiptap/core'

export const DEFAULT_PT = 12
export const MIN_PT = 6
export const MAX_PT = 72

const DEFAULT_SIZE = `${DEFAULT_PT}pt`

function clampPt(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return null
  if (n < MIN_PT || n > MAX_PT) return null
  return Math.round(n)
}

export const FontSize = Mark.create({
  name: 'fontSize',

  addAttributes() {
    return {
      size: {
        default: null,
        parseHTML: (el) => {
          const raw = el.style.fontSize
          if (!raw) return null
          // Accept both "Xpt" and "Xpx" (convert px to pt approximately for safety).
          const ptMatch = raw.match(/^(\d+(?:\.\d+)?)pt$/)
          const pxMatch = raw.match(/^(\d+(?:\.\d+)?)px$/)
          if (ptMatch) {
            const n = clampPt(ptMatch[1])
            return n !== null ? `${n}pt` : null
          }
          if (pxMatch) {
            const px = Number(pxMatch[1])
            const pt = Math.round(px * 0.75)
            const n = clampPt(pt)
            return n !== null ? `${n}pt` : null
          }
          return null
        },
        renderHTML: (attrs) => {
          if (!attrs.size) return {}
          return { style: `font-size: ${attrs.size}` }
        },
      },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'span',
        getAttrs: (el) => {
          const raw = el.style.fontSize
          if (!raw) return false
          return { size: el.style.fontSize }
        },
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes), 0]
  },

  addCommands() {
    return {
      setFontSize:
        (size) =>
        ({ commands }) => {
          if (!size || size === DEFAULT_SIZE) {
            return commands.unsetMark(this.name)
          }
          return commands.setMark(this.name, { size })
        },
      unsetFontSize: () => ({ commands }) => commands.unsetMark(this.name),
    }
  },
})