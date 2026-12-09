import { Extension } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'

const ADVERB_REGEX = /[\p{L}]+mente\b/giu

export const AdverbHighlight = Extension.create({
  name: 'adverbHighlight',

  addOptions() {
    return {
      enabled: false,
    }
  },

  addProseMirrorPlugins() {
    const extension = this

    return [
      new Plugin({
        key: new PluginKey('adverbHighlight'),
        props: {
          decorations(state) {
            if (!extension.options.enabled) {
              return DecorationSet.empty
            }
            return buildDecorations(state.doc)
          },
        },
      }),
    ]
  },
})

function buildDecorations(doc) {
  const decorations = []
  doc.descendants((node, pos) => {
    if (!node.isText) return
    const text = node.text || ''
    let match
    ADVERB_REGEX.lastIndex = 0
    while ((match = ADVERB_REGEX.exec(text)) !== null) {
      const from = pos + match.index
      const to = from + match[0].length
      decorations.push(
        Decoration.inline(from, to, { class: 'adverb-highlight' }),
      )
    }
  })
  return DecorationSet.create(doc, decorations)
}