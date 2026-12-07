import { Editor } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { Markdown } from '@tiptap/markdown'

/**
 * Create a Tiptap editor instance from Markdown content.
 * Editable by default (Etapa 2.4+). Caller owns the instance and must destroy it.
 */
export function createEditor(element, markdown, { editable = true, onUpdate } = {}) {
  const editor = new Editor({
    element,
    extensions: [StarterKit, Markdown],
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
    editor.commands.setContent(markdown, { contentType: 'markdown' })
  }

  return editor
}

/**
 * Replace the editor's content from Markdown, reusing the instance.
 * Preserves the cursor position where possible.
 */
export function setEditorMarkdown(editor, markdown) {
  editor.commands.setContent(markdown || '', { contentType: 'markdown' })
}

/**
 * Serialize the current editor content back to canonical Markdown.
 * The spike (Etapa 0) confirmed @tiptap/markdown emits canonical form.
 */
export function getEditorMarkdown(editor) {
  if (editor.storage?.markdown?.getMarkdown) {
    return editor.storage.markdown.getMarkdown()
  }
  if (editor.getMarkdown) {
    return editor.getMarkdown()
  }
  return ''
}