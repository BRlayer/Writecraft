import { Editor } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { Markdown } from '@tiptap/markdown'
import TextAlign from '@tiptap/extension-text-align'
import { serializeToMarkdown } from './serializer.js'
import { loadMarkdownIntoEditor } from './loader.js'
import { FontSize } from './fontSizeMark.js'
import { AdverbHighlight } from './adverbHighlight.js'

export function createEditor(element, markdown, { editable = true, onUpdate } = {}) {
  const spellcheck = localStorage.getItem('writecraft-spellcheck') !== '0'

  const editor = new Editor({
    element,
    extensions: [
      StarterKit,
      Markdown,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      FontSize,
      AdverbHighlight.configure({
        enabled: localStorage.getItem('writecraft-toolkit-highlight-adverbs') === '1',
      }),
    ],
    content: '',
    editable,
    editorProps: {
      attributes: {
        class: 'tiptap-editor',
        spellcheck: spellcheck ? 'true' : 'false',
        lang: 'es',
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

export function setSpellcheck(editor, enabled) {
  if (!editor) return
  const dom = editor.view.dom
  if (!dom) return
  dom.setAttribute('spellcheck', enabled ? 'true' : 'false')
  dom.setAttribute('lang', 'es')
  localStorage.setItem('writecraft-spellcheck', enabled ? '1' : '0')
}