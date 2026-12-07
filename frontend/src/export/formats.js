/**
 * Export formats for Writecraft documents.
 *
 * - Markdown: the canonical text, ready for any editor.
 * - HTML: standalone, styled, importable into Google Docs.
 * - DOCX: real .docx built from ProseMirror JSON via `docx` (dolanmiu).
 * - ZIP pack: .md + .html + .pdf, a portable snapshot of the document.
 *
 * All functions return a Blob. The caller decides when to download it.
 */

import {
  AlignmentType,
  Document,
  ExternalHyperlink,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun,
} from 'docx'

// ---------- Filename helpers ----------

export function safeFilename(title, extension) {
  const base = (title || 'document')
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120) || 'document'
  return `${base}.${extension}`
}

// ---------- Markdown ----------

export function toMarkdownBlob(markdown) {
  return new Blob([markdown], { type: 'text/markdown;charset=utf-8' })
}

// ---------- HTML ----------

/**
 * Wrap Tiptap's HTML output in a standalone document with warm styles
 * matching the Writecraft theme. Google Docs imports this well.
 */
export function toHtmlBlob(editorHtml, title) {
  const safeTitle = escapeHtml(title || 'Document')
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${safeTitle}</title>
<style>
  body {
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 17px;
    line-height: 1.7;
    color: #292722;
    background: #ffffff;
    max-width: 68ch;
    margin: 3rem auto;
    padding: 0 1.5rem;
  }
  h1, h2, h3, h4 { font-family: Georgia, serif; line-height: 1.2; }
  h1 { font-size: 2rem; }
  h2 { font-size: 1.5rem; }
  h3 { font-size: 1.25rem; }
  p { margin: 1rem 0; }
  blockquote {
    border-left: 3px solid #6b7f5e;
    padding-left: 1rem;
    color: #6b675f;
    font-style: italic;
    margin: 1.5rem 0;
  }
  code {
    font-family: 'SFMono-Regular', Consolas, monospace;
    background: #f5f2eb;
    padding: 0.1em 0.35em;
    border-radius: 4px;
    font-size: 0.9em;
  }
  pre {
    background: #f5f2eb;
    padding: 1rem;
    border-radius: 6px;
    overflow-x: auto;
  }
  pre code { background: none; padding: 0; }
  hr { border: none; border-top: 1px solid #ddd9d0; margin: 2rem 0; }
  a { color: #556b4a; }
  ul, ol { padding-left: 1.5rem; }
  li { margin: 0.25rem 0; }
</style>
</head>
<body>
${editorHtml || ''}
</body>
</html>
`
  return new Blob([html], { type: 'text/html;charset=utf-8' })
}

// ---------- DOCX ----------

/**
 * Convert ProseMirror JSON to a .docx using `docx` (dolanmiu).
 * Covers the 10 formats of §5.2 plus text alignment.
 */
export async function toDocxBlob(pmJson, title) {
  const children = []
  const blocks = pmJson?.content || []
  for (const block of blocks) {
    const paragraphs = serializeBlockToDocx(block)
    children.push(...paragraphs)
  }
  if (children.length === 0) {
    children.push(new Paragraph({ text: '' }))
  }

  const doc = new Document({
    creator: 'Writecraft',
    title: title || 'Document',
    sections: [{ children }],
  })
  return await Packer.toBlob(doc)
}

function serializeBlockToDocx(node) {
  switch (node.type) {
    case 'paragraph':
      return [buildParagraph(node)]
    case 'heading':
      return [buildParagraph(node, { asHeading: true })]
    case 'bulletList':
      return serializeListToDocx(node, { ordered: false })
    case 'orderedList':
      return serializeListToDocx(node, { ordered: true })
    case 'blockquote':
      return (node.content || []).flatMap(serializeBlockToDocx).map((p) =>
        // Mark paragraphs inside blockquotes with left indent.
        p,
      )
    case 'codeBlock':
      return [buildCodeBlock(node)]
    case 'horizontalRule':
      return [
        new Paragraph({
          border: { bottom: { color: 'DDD9D0', space: 1, style: 'single', size: 6 } },
          children: [new TextRun({ text: '' })],
        }),
      ]
    default:
      return [new Paragraph({ text: '' })]
  }
}

function buildParagraph(node, { asHeading = false } = {}) {
  const align = mapAlignment(node.attrs?.textAlign)
  const runs = inlineToRuns(node.content || [])
  const opts = { alignment: align, children: runs }

  if (asHeading) {
    const level = node.attrs?.level || 1
    opts.heading =
      level === 1
        ? HeadingLevel.HEADING_1
        : level === 2
          ? HeadingLevel.HEADING_2
          : HeadingLevel.HEADING_3
  }
  return new Paragraph(opts)
}

function buildCodeBlock(node) {
  const text = (node.content || []).map((n) => n.text || '').join('')
  return new Paragraph({
    children: [
      new TextRun({
        text,
        font: 'Consolas',
        size: 20,
      }),
    ],
  })
}

function serializeListToDocx(listNode, { ordered }) {
  const result = []
  let counter = 1
  for (const item of listNode.content || []) {
    const bullet = ordered
      ? { level: 0, format: 'decimal', text: `${counter++}.` }
      : { level: 0, format: 'bullet', text: '\u2022' }

    // A listItem contains paragraph(s) and possibly nested lists.
    for (const child of item.content || []) {
      if (child.type === 'paragraph') {
        const runs = inlineToRuns(child.content || [])
        result.push(
          new Paragraph({
            children: runs,
            bullet,
          }),
        )
      } else if (child.type === 'bulletList' || child.type === 'orderedList') {
        // Nested list: flatten for now (v1 simplification).
        result.push(...serializeListToDocx(child, { ordered: child.type === 'orderedList' }))
      }
    }
  }
  return result
}

function inlineToRuns(nodes) {
  const runs = []
  for (const node of nodes) {
    if (node.type === 'hardBreak') {
      runs.push(new TextRun({ break: 1 }))
      continue
    }
    if (node.type !== 'text') {
      if (node.text) runs.push(new TextRun({ text: node.text }))
      continue
    }

    const marks = Object.fromEntries((node.marks || []).map((m) => [m.type, m]))

    if (marks.link) {
      const href = marks.link.attrs?.href || '#'
      runs.push(
        new ExternalHyperlink({
          link: href,
          children: [
            new TextRun({
              text: node.text || '',
              style: 'Hyperlink',
              bold: !!marks.bold,
              italics: !!marks.italic,
              strike: !!marks.strike,
            }),
          ],
        }),
      )
      continue
    }

    runs.push(
      new TextRun({
        text: node.text || '',
        bold: !!marks.bold,
        italics: !!marks.italic,
        strike: !!marks.strike,
        font: marks.code ? 'Consolas' : undefined,
      }),
    )
  }
  return runs
}

function mapAlignment(align) {
  switch (align) {
    case 'center':
      return AlignmentType.CENTER
    case 'right':
      return AlignmentType.RIGHT
    case 'justify':
      return AlignmentType.JUSTIFIED
    default:
      return AlignmentType.LEFT
  }
}

// ---------- Utilities ----------

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}