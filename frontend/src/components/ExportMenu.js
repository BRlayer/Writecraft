/**
 * Export dropdown rendered as a portal on document.body.
 *
 * Why a portal: the editor shell creates stacking contexts (overflow, transforms)
 * that trap an absolutely-positioned dropdown. Rendering it on document.body with
 * position: fixed and coordinates from getBoundingClientRect() sidesteps all of it.
 */

let openDropdown = null

export function renderExportMenu(container, { getEditor, getTitle }) {
  container.innerHTML = `
    <div class="export-menu">
      <button type="button" class="btn btn-secondary btn-sm" id="export-btn" aria-haspopup="true" aria-expanded="false">
        Export ▾
      </button>
    </div>
  `

  const btn = container.querySelector('#export-btn')

  btn.addEventListener('click', (e) => {
    e.stopPropagation()
    if (openDropdown) {
      closeDropdown()
      return
    }
    openDropdown = buildDropdown(btn, { getEditor, getTitle })
  })

  // Close on outside click.
  document.addEventListener('click', () => closeDropdown())
  // Close on scroll/resize (the fixed position becomes stale).
  window.addEventListener('scroll', () => closeDropdown(), true)
  window.addEventListener('resize', () => closeDropdown())
}

function buildDropdown(anchor, { getEditor, getTitle }) {
  const dropdown = document.createElement('div')
  dropdown.className = 'export-dropdown'
  dropdown.innerHTML = `
    <button type="button" class="export-option" data-fmt="md">
      <span class="export-label">Markdown (.md)</span>
      <span class="export-hint">Plain text, editable anywhere</span>
    </button>
    <button type="button" class="export-option" data-fmt="html">
      <span class="export-label">HTML (.html)</span>
      <span class="export-hint">Styled, ready for Google Docs</span>
    </button>
    <button type="button" class="export-option" data-fmt="docx">
      <span class="export-label">Word (.docx)</span>
      <span class="export-hint">Real Word document</span>
    </button>
    <button type="button" class="export-option" data-fmt="pdf">
      <span class="export-label">PDF (.pdf)</span>
      <span class="export-hint">For printing or sharing</span>
    </button>
    <button type="button" class="export-option" data-fmt="zip">
      <span class="export-label">Pack (.zip)</span>
      <span class="export-hint">.md + .html + .pdf inside</span>
    </button>
  `

  // Position: fixed at the bottom-right of the anchor button.
  const rect = anchor.getBoundingClientRect()
  dropdown.style.position = 'fixed'
  dropdown.style.top = `${rect.bottom + 4}px`
  dropdown.style.right = `${window.innerWidth - rect.right}px`
  dropdown.style.zIndex = '9999'

  document.body.appendChild(dropdown)
  anchor.setAttribute('aria-expanded', 'true')

  dropdown.querySelectorAll('.export-option').forEach((opt) => {
    opt.addEventListener('click', async (e) => {
      e.stopPropagation()
      closeDropdown()
      const editor = getEditor()
      if (!editor) return
      try {
        await exportAs(opt.dataset.fmt, editor, getTitle?.() || 'Document')
      } catch (err) {
        console.error('Export failed:', err)
        window.alert('Export failed: ' + (err.message || String(err)))
      }
    })
  })

  return dropdown
}

function closeDropdown() {
  if (!openDropdown) return
  openDropdown.remove()
  openDropdown = null
  const btn = document.querySelector('#export-btn')
  if (btn) btn.setAttribute('aria-expanded', 'false')
}

async function exportAs(fmt, editor, title) {
  const {
    safeFilename,
    toMarkdownBlob,
    toHtmlBlob,
    toDocxBlob,
    downloadBlob,
  } = await import('../export/formats.js')
  const { generatePdfBlob } = await import('../export/pdf.js')
  const { getEditorMarkdown } = await import('../editor/createEditor.js')

  const md = getEditorMarkdown(editor)
  const html = editor.getHTML()

  if (fmt === 'md') {
    downloadBlob(toMarkdownBlob(md), safeFilename(title, 'md'))
    return
  }

  if (fmt === 'html') {
    downloadBlob(toHtmlBlob(html, title), safeFilename(title, 'html'))
    return
  }

  if (fmt === 'docx') {
    const blob = await toDocxBlob(editor.getJSON(), title)
    downloadBlob(blob, safeFilename(title, 'docx'))
    return
  }

  if (fmt === 'pdf') {
    const { generatePdfBlob } = await import('../export/pdf.js')
    const { getEditorMarkdown } = await import('../editor/createEditor.js')
    const html = editor.getHTML()
    const blob = await generatePdfBlob(html, title || 'Document')
    downloadBlob(blob, safeFilename(title || 'document', 'pdf'))
    return
  }

  if (fmt === 'zip') {
    const JSZip = (await import('jszip')).default
    const zip = new JSZip()
    const baseName = safeFilename(title, '')
    const baseNoExt = baseName.endsWith('.') ? baseName.slice(0, -1) : baseName

    zip.file(`${baseNoExt}.md`, md)
    zip.file(`${baseNoExt}.html`, await toHtmlBlob(html, title).text())

    const pdfBlob = await generatePdfBlob(html, title)
    zip.file(`${baseNoExt}.pdf`, pdfBlob, { binary: true })

    const zipBlob = await zip.generateAsync({ type: 'blob' })
    downloadBlob(zipBlob, safeFilename(title, 'zip'))
  }
}