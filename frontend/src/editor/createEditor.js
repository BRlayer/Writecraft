import { Editor } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { Markdown } from '@tiptap/markdown'
import TextAlign from '@tiptap/extension-text-align'
import { serializeToMarkdown } from './serializer.js'
import { loadMarkdownIntoEditor } from './loader.js'
import { FontSize } from './fontSizeMark.js'

export function createEditor(element, markdown, { editable = true, onUpdate } = {}) {
  const editor = new Editor({
    element,
    extensions: [
      StarterKit,
      Markdown,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      FontSize,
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

export function getEditorMarkdown(editor) {
  return serializeToMarkdown(editor.getJSON())
}