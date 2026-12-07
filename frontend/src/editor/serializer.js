/**
 * Custom Markdown serializer for Writecraft.
 *
 * Why custom: @tiptap/markdown@3.35.1 doesn't expose a stable hook to override
 * per-node serialization, and Markdown has no native syntax for text alignment.
 * We serialize aligned paragraphs/headings as inline HTML (<p align="...">)
 * so alignment survives the round-trip. Everything else uses standard Markdown.
 *
 * Input:  ProseMirror JSON (editor.getJSON()).
 * Output: canonical Markdown with LF line endings.
 */

const ALIGN_ATTR = 'textAlign'

export function serializeToMarkdown(pmJson) {
  if (!pmJson || pmJson.type !== 'doc') return ''
  const blocks = (pmJson.content || []).map(serializeBlock).filter(Boolean)
  return normalizeOutput(blocks.join('\n\n'))
}

// ---------- Blocks ----------

function serializeBlock(node) {
  switch (node.type) {
    case 'paragraph':
      return serializeParagraph(node)
    case 'heading':
      return serializeHeading(node)
    case 'bulletList':
      return serializeList(node, 'bullet')
    case 'orderedList':
      return serializeList(node, 'ordered')
    case 'blockquote':
      return serializeBlockquote(node)
    case 'codeBlock':
      return serializeCodeBlock(node)
    case 'horizontalRule':
      return '---'
    case 'hardBreak':
      return '  \n'
    default:
      // Fallback: try to render children inline.
      return serializeInline(node.content || [])
  }
}

function serializeParagraph(node) {
  const inner = serializeInline(node.content || [])
  const align = alignOf(node)
  if (align && align !== 'left') {
    return `<p align="${align}">${escapeHtmlInline(inner)}</p>`
  }
  return inner || ''
}

function serializeHeading(node) {
  const level = node.attrs?.level || 1
  const hashes = '#'.repeat(level)
  const inner = serializeInline(node.content || [])
  const align = alignOf(node)
  if (align && align !== 'left') {
    return `<h${level} align="${align}">${escapeHtmlInline(inner)}</h${level}>`
  }
  return `${hashes} ${inner}`
}

function serializeList(node, kind) {
  const items = node.content || []
  let counter = 1
  return items
    .map((item) => {
      const prefix = kind === 'ordered' ? `${counter++}. ` : '- '
      // A listItem has content: paragraph(s) and possibly nested lists.
      const parts = []
      for (const child of item.content || []) {
        if (child.type === 'paragraph') {
          const text = serializeInline(child.content || [])
          parts.push(prefix + text)
        } else {
          // Nested list or block; indent.
          const nested = serializeBlock(child)
          const indented = nested
            .split('\n')
            .map((line) => '  ' + line)
            .join('\n')
          parts.push(indented)
        }
      }
      return parts.join('\n')
    })
    .join('\n')
}

function serializeBlockquote(node) {
  const inner = (node.content || [])
    .map(serializeBlock)
    .filter(Boolean)
    .join('\n\n')
  return inner
    .split('\n')
    .map((line) => (line ? `> ${line}` : '>'))
    .join('\n')
}

function serializeCodeBlock(node) {
  const lang = node.attrs?.language || ''
  const text = (node.content || [])
    .map((n) => (n.type === 'text' ? n.text || '' : ''))
    .join('')
  return `\`\`\`${lang}\n${text}\n\`\`\``
}

// ---------- Inline ----------

function serializeInline(nodes) {
  return nodes.map(serializeInlineNode).join('')
}

function serializeInlineNode(node) {
  if (node.type === 'text') {
    return applyMarks(node.text || '', node.marks || [])
  }
  if (node.type === 'hardBreak') {
    return '  \n'
  }
  if (node.type === 'code') {
    return applyMarks(node.text || '', node.marks || [])
  }
  // Unknown inline node: render text if present.
  return node.text || ''
}

function applyMarks(text, marks) {
  if (!text) return ''
  let result = text
  // Apply marks in a stable order so nested marks nest consistently.
  const marksByName = Object.fromEntries(marks.map((m) => [m.type, m]))
  if (marksByName.bold) result = `**${result}**`
  if (marksByName.italic) result = `*${result}*`
  if (marksByName.strike) result = `~~${result}~~`
  if (marksByName.code) result = `\`${result}\``
  if (marksByName.link) {
    const href = marksByName.link.attrs?.href || ''
    result = `[${result}](${href})`
  }
  if (marksByName.fontSize?.attrs?.size) {
    const size = marksByName.fontSize.attrs.size
    result = `<span style="font-size: ${size}">${result}</span>`
  }
  return result
}

// ---------- Helpers ----------

function alignOf(node) {
  return node.attrs ? node.attrs[ALIGN_ATTR] : undefined
}

function escapeHtmlInline(text) {
  // Only escape characters that would break the HTML wrapper.
  // The inner text is already Markdown; we don't want to double-escape.
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function normalizeOutput(md) {
  return (
    md
      .replace(/\r\n/g, '\n')
      .replace(/[ \t]+$/gm, '') // trim trailing whitespace per line
      .replace(/\n{3,}/g, '\n\n') // collapse extra blank lines
      .trim() + '\n'
  )
}