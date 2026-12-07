/**
 * Inspector panel: metadata for the current document.
 * No editing here; just information in Etapa 2.3.
 */
export function renderInspector(container, { document: doc }) {
  if (!doc) {
    container.innerHTML = `
      <div class="panel-header"><span>Inspector</span></div>
      <div class="panel-body">
        <div class="empty-state small">No document open.</div>
      </div>
    `
    return
  }

  container.innerHTML = `
    <div class="panel-header"><span>Inspector</span></div>
    <div class="panel-body">
      <dl class="inspector-list">
        <dt>Title</dt><dd>${escapeHtml(doc.title)}</dd>
        <dt>Path</dt><dd><code>${escapeHtml(doc.path)}</code></dd>
        <dt>Words</dt><dd>${doc.word_count}</dd>
        <dt>Format</dt><dd>${escapeHtml(doc.format)}</dd>
        <dt>Updated</dt><dd>${escapeHtml(doc.updated_at)}</dd>
        <dt>UUID</dt><dd><code>${escapeHtml(doc.uuid)}</code></dd>
      </dl>
    </div>
  `
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}