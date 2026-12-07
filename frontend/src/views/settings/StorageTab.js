export function renderStorageTab(container) {
  container.innerHTML = `
    <h2>Storage</h2>

    <div class="settings-field">
      <label class="settings-label">Projects root</label>
      <input type="text" class="settings-input" value="data/projects/" disabled>
      <p class="settings-hint">
        In this beta, projects live inside the repository at <code>data/projects/</code>.
        Changing the location from Settings arrives in a future version.
      </p>
    </div>

    <div class="settings-field">
      <label class="settings-label">Backups</label>
      <p class="settings-hint">
        Automatic backups are not implemented yet. Back up <code>data/</code> manually
        before upgrading. See <code>docs/decisions/ADR-001-backup-and-recovery.md</code>.
      </p>
    </div>

    <div class="settings-field">
      <label class="settings-label">Database</label>
      <p class="settings-hint">
        The SQLite file is an index, not the source of truth.
        If you delete it, Writecraft rebuilds it from your Markdown files on next start.
      </p>
    </div>
  `
}