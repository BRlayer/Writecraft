import { Editor } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { Markdown } from '@tiptap/markdown'
import { createTwoFilesPatch, diffWordsWithSpace } from 'diff'

// Lista de fixtures. Se cargan dinámicamente vía fetch desde /fixtures/*.md
const FIXTURE_NAMES = [
  '01-bold',
  '02-italic',
  '03-strikethrough',
  '04-headings',
  '05-bullet-list',
  '06-ordered-list',
  '07-blockquote',
  '08-horizontal-rule',
  '09-link',
  '10-inline-code',
  '11-code-block',
  '12-nested',
  '13-mixed',
  '14-emphasis-variants',
  '15-escapes',
]

async function loadFixture(name) {
  const res = await fetch(`/fixtures/${name}.md`)
  if (!res.ok) throw new Error(`No se pudo cargar fixtures/${name}.md (${res.status})`)
  return await res.text()
}

// Normalización mínima: colapsar espacios finales por línea y unificar saltos
function normalize(md) {
  return md
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim() + '\n'
}

function diffHtmlFor(input, output) {
  const parts = diffWordsWithSpace(input, output)
  return parts
    .map(p => p.added ? `<ins>${escapeHtml(p.value)}</ins>` : p.removed ? `<del>${escapeHtml(p.value)}</del>` : escapeHtml(p.value))
    .join('')
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

async function roundTrip(md) {
  // Editor headless: no DOM interaction needed
  const editor = new Editor({
    extensions: [
      StarterKit,
      Markdown.configure({
        // Dejar defaults, pero documentar aquí si hay que tocar algo
      }),
    ],
    content: '',
  })

  try {
    // 1. Markdown → ProseMirror JSON
    // @tiptap/markdown expone editor.commands.setContent con contentType 'markdown'
    // o editor.storage.markdown.getMarkdown() para salida. API puede variar según versión.
    editor.commands.setContent(md, { contentType: 'markdown' })
    const pmJson = editor.getJSON()

    // 2. ProseMirror JSON → Markdown
    // Probamos las dos APIs que puede exponer la extensión según versión.
    let output
    if (editor.storage?.markdown?.getMarkdown) {
      output = editor.storage.markdown.getMarkdown()
    } else if (editor.getMarkdown) {
      output = editor.getMarkdown()
    } else {
      throw new Error('No se encontró API de serialización Markdown en @tiptap/markdown')
    }

    return { pmJson, output }
  } finally {
    editor.destroy()
  }
}

export async function runAllFixtures() {
  const results = []

  for (const name of FIXTURE_NAMES) {
    const input = await loadFixture(name)
    const normalizedInput = normalize(input)

    let output = ''
    let status = 'fail'
    let diffHtml = ''

    try {
      const { output: out } = await roundTrip(input)
      output = out
      const normalizedOutput = normalize(out)

      if (normalizedInput === normalizedOutput) {
        status = 'pass'
      } else if (normalizedOutput.trim().length === 0) {
        status = 'fail'
        diffHtml = diffHtmlFor(normalizedInput, '(empty)')
      } else {
        status = 'partial'
        diffHtml = diffHtmlFor(normalizedInput, normalizedOutput)
      }
    } catch (err) {
      output = `<error: ${String(err.message || err)}>`
      status = 'fail'
      diffHtml = escapeHtml(String(err.stack || err))
    }

    results.push({ name, input: normalizedInput, output, status, diffHtml })
  }

  return results
}