/**
 * Generate a PDF from an HTML string using html2pdf.js (jsPDF + html2canvas).
 * html2pdf is imported lazily to avoid loading ~200KB on app startup.
 */

export async function generatePdfBlob(htmlContent, title) {
  const { default: html2pdf } = await import('html2pdf.js')

  // Render the HTML in a hidden container so html2canvas can measure it.
  const container = document.createElement('div')
  container.style.position = 'fixed'
  container.style.left = '-99999px'
  container.style.top = '0'
  container.style.width = '800px'
  container.style.background = '#ffffff'
  container.style.color = '#292722'
  container.style.fontFamily = "Georgia, 'Times New Roman', serif"
  container.style.fontSize = '16px'
  container.style.lineHeight = '1.6'
  container.style.padding = '40px'
  container.innerHTML = `<h1 style="text-align:center;font-size:22px;">${escapeHtml(title || 'Document')}</h1>${htmlContent}`

  document.body.appendChild(container)
  try {
    const blob = await html2pdf()
      .set({
        margin: [15, 15, 15, 15],
        filename: `${title || 'document'}.pdf`,
        image: { type: 'jpeg', quality: 0.95 },
        html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      })
      .from(container)
      .outputPdf('blob')
    return blob
  } finally {
    document.body.removeChild(container)
  }
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}