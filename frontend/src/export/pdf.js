/**
 * PDF generation with html2pdf.js (jsPDF + html2canvas).
 *
 * TODO(v1.1): PDF export is currently broken (blank pages). Revisit with:
 *   - window.print() + a standalone HTML in a new tab, or
 *   - a backend endpoint using weasyprint / reportlab.
 * The .zip export no longer includes a PDF for this reason.
 */

export async function generatePdfBlob(htmlContent, title) {
  // ... keep the code for future reference ...
}

export async function generatePdfBlob(htmlContent, title) {
  const { default: html2pdf } = await import('html2pdf.js')

  const container = document.createElement('div')
  container.style.position = 'fixed'
  container.style.top = '0'
  container.style.left = '0'
  container.style.width = '800px'
  container.style.background = '#ffffff'
  container.style.color = '#292722'
  container.style.fontFamily = "Georgia, 'Times New Roman', serif"
  container.style.fontSize = '16px'
  container.style.lineHeight = '1.6'
  container.style.padding = '40px'
  container.style.opacity = '1'   // casi invisible, pero html2canvas lo captura
  container.style.pointerEvents = 'none'
  container.style.zIndex = '99999'   // por encima de todo, pero invisible al ojo

  container.innerHTML = `<h1 style="text-align:center;font-size:22px;">${escapeHtml(title || 'Document')}</h1>${htmlContent}`
  document.body.appendChild(container)

  try {
    // Wait for fonts and a frame so the content is painted.
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready
    }
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))

    const blob = await html2pdf()
      .set({
        margin: [15, 15, 15, 15],
        filename: `${title || 'document'}.pdf`,
        image: { type: 'jpeg', quality: 0.95 },
        html2canvas: {
          scale: 1,                // 1 en lugar de 2 (menos memoria, mismo resultado)
          useCORS: true,
          backgroundColor: '#ffffff',
          logging: false,
          scrollX: 0,
          scrollY: 0,
          windowWidth: 800,
        },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: { mode: ['avoid-all', 'css', 'legacy'] },
      })
      .from(container)
      .outputPdf('blob')

    return blob
  } finally {
    document.body.removeChild(container)
  }
}

/**
 * Generate a PDF for a whole project: all documents concatenated with page breaks.
 */
export async function generateProjectPdf(projectName, documents) {
  // documents: [{ title, content }]
  const sections = documents
    .map((doc, idx) => {
      const html = markdownToHtml(doc.content || '')
      const pageBreak = idx < documents.length - 1 ? '<div style="page-break-after: always;"></div>' : ''
      return `<h2 style="font-size:20px;margin-top:0;">${escapeHtml(doc.title || 'Untitled')}</h2>${html}${pageBreak}`
    })
    .join('')

  return generatePdfBlob(sections, projectName || 'Project')
}

/**
 * Minimal Markdown → HTML for the 10 formats of §5.2 + inline HTML.
 * Not a full Markdown parser; good enough for project export.
 */
function markdownToHtml(md) {
  if (!md) return ''
  let html = md
    // Code blocks first (fenced).
    .replace(/```(\w*)\n([\s\S]*?)```/g, (_m, _lang, code) =>
      `<pre><code>${escapeHtml(code)}</code></pre>`,
    )
    // Headings.
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    // Horizontal rule.
    .replace(/^---$/gm, '<hr>')
    // Blockquotes.
    .replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>')
    // Inline code.
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    // Bold, italic, strike.
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/~~([^~]+)~~/g, '<del>$1</del>')
    // Links.
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    // Lists (simple).
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/^\d+\. (.+)$/gm, '<li>$1</li>')
    // Paragraphs: split on blank lines, wrap non-block lines in <p>.
    .split(/\n{2,}/)
    .map((block) => {
      const trimmed = block.trim()
      if (!trimmed) return ''
      if (/^<(h[1-6]|pre|blockquote|hr|ul|ol)/.test(trimmed)) return trimmed
      if (/^<li>/.test(trimmed)) return `<ul>${trimmed}</ul>`
      return `<p>${trimmed.replace(/\n/g, '<br>')}</p>`
    })
    .join('\n')

  return html
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}