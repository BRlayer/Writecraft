/**
 * Load Markdown into a Tiptap editor, restoring text alignment that
 * @tiptap/markdown drops on parse.
 *
 * Our serializer writes aligned paragraphs/headings as inline HTML
 * (<p align="center">…</p>, <h1 align="right">…</h1>). The Markdown parser in
 * @tiptap/markdown ignores the align attribute, so on load we:
 *
 *   1. Replace each <p align> / <hN align> block with a private-use Unicode
 *      placeholder embedded in the paragraph text.
 *   2. Parse the Markdown normally (placeholders end up inside the right node).
 *   3. Walk the JSON, strip placeholders, and apply attrs.textAlign.
 *
 * This keeps the .md portable (inline HTML is valid Markdown) and the editor
 * state accurate.
 */

const PLACEHOLDER_RE = /\uE000WCALIGN:([^:]+):([^\uE000]+)\uE000/g

const ALIGN_MAP = {
  center: 'center',
  right: 'right',
  justify: 'justify',
  left: 'left',
}

// Matches <p align="X">…</p> or <hN align="X">…</hN> (non-greedy, no nesting).
const ALIGNED_BLOCK_RE =
  /<(p|h[1-6])\s+align="(center|right|justify|left)"\s*>([\s\S]*?)<\/\1>/g

export function loadMarkdownIntoEditor(editor, markdown) {
  if (!markdown) {
    editor.commands.setContent('', { contentType: 'markdown' })
    return
  }

  const blocks = [] // [{ align, innerMarkdown }]

  const preprocessed = markdown.replace(
    ALIGNED_BLOCK_RE,
    (_full, _tag, align, inner) => {
      const idx = blocks.length
      blocks.push({ align, inner: inner.trim() })
      // Embed placeholder inline; it will live inside the parsed paragraph.
      return `\uE000WCALIGN:${align}:${idx}\uE000${inner.trim()}`
    },
  )

  editor.commands.setContent(preprocessed, { contentType: 'markdown' })

  if (blocks.length === 0) return

  // Walk the JSON and apply alignment where placeholders appear.
  const json = editor.getJSON()
  const modified = applyAlignments(json, blocks)
  editor.commands.setContent(modified, { contentType: 'json' })
}

/**
 * Recursively walk PM JSON, remove placeholders from text nodes, and set
 * attrs.textAlign on the containing paragraph/heading.
 */
function applyAlignments(node, blocks) {
  if (!node) return node

  // Check if this node (a paragraph or heading) contains any placeholder.
  if (
    (node.type === 'paragraph' || node.type === 'heading') &&
    Array.isArray(node.content)
  ) {
    let foundAlign = null
    const newContent = []

    for (const child of node.content) {
      if (child.type === 'text' && child.text) {
        let text = child.text
        let match
        // Reset regex lastIndex for global regex use.
        PLACEHOLDER_RE.lastIndex = 0
        while ((match = PLACEHOLDER_RE.exec(text)) !== null) {
          const align = match[1]
          if (ALIGN_MAP[align]) foundAlign = ALIGN_MAP[align]
        }
        // Strip all placeholders from the text.
        text = text.replace(PLACEHOLDER_RE, '')
        if (text.length > 0) {
          newContent.push({ ...child, text })
        }
      } else {
        newContent.push(applyAlignments(child, blocks))
      }
    }

    const result = { ...node, content: newContent }
    if (foundAlign) {
      result.attrs = { ...(node.attrs || {}), textAlign: foundAlign }
    }
    return result
  }

  // Recurse into content and marks.
  if (Array.isArray(node.content)) {
    return { ...node, content: node.content.map((c) => applyAlignments(c, blocks)) }
  }
  return node
}