import { Editor } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { Markdown } from '@tiptap/markdown'

/**
 * Create a Tiptap editor instance in read-only mode from Markdown content.
 * The caller owns the instance and must call editor.destroy() on teardown.
 *
 * In Etapa 2.4 this becomes editable; the API of this factory stays the same.
 */
export function createReadOnlyEditor(element, markdown, options = {}) {
  const editor = new Editor({
    element,
    extensions: [StarterKit, Markdown],
    content: '',
    editable: false,
    editorProps: {
      attributes: {
        class: 'tiptap-editor',
        spellcheck: options.spellcheck ? 'true' : 'false',
      },
    },
  })

  if (markdown) {
    editor.commands.setContent(markdown, { contentType: 'markdown' })
  }

  return editor
}

/**
 * Replace the editor's content from Markdown, reusing the instance.
 */
export function setEditorMarkdown(editor, markdown) {
  editor.commands.setContent(markdown || '', { contentType: 'markdown' })
}