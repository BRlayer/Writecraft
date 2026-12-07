import { Editor } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { Markdown } from '@tiptap/markdown'
import TextAlign from '@tiptap/extension-text-align'
import { serializeToMarkdown } from './serializer.js'
import { loadMarkdownIntoEditor } from './loader.js'

export function createEditor(element, markdown, { editable = true, onUpdate } = {}) {
  const editor = new Editor({
    element,
    extensions: [
      StarterKit,
      Markdown,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
    ],
    content: '',
    editable,
    editorProps: {
      attributes: {
        class: 'tiptap-editor',
        spellcheck: 'true',
      },
    },
    onUpdate: () => {
      if (onUpdate) onUpdate()
    },
  })

  if (markdown) {
    loadMarkdownIntoEditor(editor, markdown)
  }

  return editor
}

export function setEditorMarkdown(editor, markdown) {
  loadMarkdownIntoEditor(editor, markdown || '')
}

/**
 * Serialize editor content to canonical Markdown using our custom serializer.
 * This preserves text alignment (as inline HTML) which @tiptap/markdown drops.
 */
export function getEditorMarkdown(editor) {
  return serializeToMarkdown(editor.getJSON())
}