import { api } from '../../api/client.js'

export function renderDangerZoneTab(container) {
  container.innerHTML = `
    <h2>Danger Zone</h2>
    <p class="settings-hint">
      These operations are irreversible. Read carefully.
    </p>

    <div class="danger-block">
      <h3>Reset gamification progress</h3>
      <p>
        Clears Ink Points, unlocked achievements, active and completed challenges,
        notifications, and resets goals to defaults.
        <strong>Keeps your projects, documents and writing sessions.</strong>
      </p>
      <button type="button" class="btn btn-secondary" id="reset-gamification-btn">
        Reset gamification
      </button>
    </div>

    <div class="danger-block danger-block-critical">
      <h3>Factory reset</h3>
      <p>
        <strong>Deletes everything:</strong> all projects, documents, sessions, stats,
        gamification progress and backups. The app returns to a fresh state.
        <strong>This cannot be undone.</strong>
      </p>
      <button type="button" class="btn btn-primary" id="factory-reset-btn" style="background:#a8443a;">
        Delete everything
      </button>
    </div>
  `

  container.querySelector('#reset-gamification-btn').addEventListener('click', async () => {
    const confirm = window.prompt(
      'Type "RESET GAMIFICATION" (uppercase) to confirm.\nYour projects and documents will NOT be touched.',
    )
    if (confirm === null) return
    if (confirm !== 'RESET GAMIFICATION') {
      window.alert('Confirmation mismatch. Nothing was reset.')
      return
    }
    try {
      await api.resetGamification(confirm)
      window.alert('Gamification reset complete.')
    } catch (err) {
      window.alert('Reset failed: ' + (err.message || String(err)))
    }
  })

  container.querySelector('#factory-reset-btn').addEventListener('click', async () => {
    const confirm = window.prompt(
      'Type "DELETE EVERYTHING" (uppercase) to confirm.\nALL your projects and documents will be permanently deleted.',
    )
    if (confirm === null) return
    if (confirm !== 'DELETE EVERYTHING') {
      window.alert('Confirmation mismatch. Nothing was deleted.')
      return
    }
    try {
      await api.factoryReset(confirm)
      window.alert('Factory reset complete. Reload the page.')
      window.location.hash = '#/'
      window.location.reload()
    } catch (err) {
      window.alert('Factory reset failed: ' + (err.message || String(err)))
    }
  })
}