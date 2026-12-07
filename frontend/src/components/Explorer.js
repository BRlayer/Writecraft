/**
 * Explorer panel: lists documents of the current project grouped by folder.
 * Clicking a document navigates to its hash route.
 */
export function renderExplorer(container, { projectUuid, documents, activeDocUuid }) {
  const grouped = groupByFolder(documents)

  container.innerHTML = `
    <div class="panel-header">
      <span>Explorer</span>
    </div>
    <div class="panel-body">
      ${
        documents.length === 0
          ? `<div class="empty-state small">No documents yet.</div>`
          : Object.entries(grouped)
              .map(
                ([folder, docs]) => `
            <div class="explorer-group">
              <div class="explorer-folder">${escapeHtml(folder)}</div>
              <ul class="explorer-list">
                ${docs
                  .map(
                    (d) => `
                  <li>
                    <a href="#/projects/${projectUuid}/documents/${d.uuid}"
                       class="explorer-item ${d.uuid === activeDocUuid ? 'active' : ''}">
                      ${escapeHtml(d.title)}
                    </a>
                  </li>
                `,
                  )
                  .join('')}
              </ul>
            </div>
          `,
              )
              .join('')
      }
    </div>
  `
}

function groupByFolder(documents) {
  const groups = {}
  for (const d of documents) {
    const parts = d.path.split('/')
    const folder = parts.length > 1 ? parts[0] : '(root)'
    if (!groups[folder]) groups[folder] = []
    groups[folder].push(d)
  }
  return groups
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}